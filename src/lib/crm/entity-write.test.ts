import { getRequestFollowUp } from "./request-follow-ups";
import { plusDaysStockholm } from "./date";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCompany, createContact, createMatch, createRequest, updateCompany, updateContact, updateOwner } from "./entity-write";
import { hasManualLandlordReminder } from "./landlord-day-queue";
import { applyMatchUpdate } from "./match-update";
import { applyPropertyUpdate, createProperty, type PropertyWriteDeps } from "./property-write";
import { companies, contacts, matches, matchEvents, owners, properties, requests } from "./schema";
import type { AgreementAcceptance } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

let db: TestDB;
let cleanup: () => void;
const noIndex = async () => {};

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("crm-entity-write"));
  await db.insert(companies).values([{ id: "c1", name: "Bygg AB" }, { id: "c2", name: "Annan AB" }]);
  await db.insert(contacts).values([
    { id: "k1", companyId: "c1", name: "Pia", isPrimary: true },
    { id: "k2", companyId: "c2", name: "Olle" },
  ]);
  await db.insert(owners).values({ id: "o1", name: "Anna Hyr" });
  await db.insert(properties).values({ id: "p1", ownerId: "o1", address: "Storgatan 1", city: "Gävle", postalCode: "802 50" });
  await db.insert(requests).values({ id: "r1", companyId: "c1", requestNumber: 41, city: "Gävle" });
});
afterEach(() => cleanup());

describe("kunder och kontakter", () => {
  it("skapar och uppdaterar en kund utan att släppa igenom server-ägda fält", async () => {
    const created = await createCompany({ name: "  Nytt AB ", id: "hack", createdAt: "1999-01-01" }, { db, indexCompany: noIndex });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.row.id).not.toBe("hack");
    expect(created.row.name).toBe("Nytt AB");
    expect(created.row.createdAt).not.toBe("1999-01-01");

    const updated = await updateCompany(created.row.id, { city: "Boden", id: "x" }, { db, indexCompany: noIndex });
    expect(updated).toMatchObject({ ok: true, row: { id: created.row.id, city: "Boden", name: "Nytt AB" } });
    expect(await updateCompany(created.row.id, { name: "" }, { db, indexCompany: noIndex })).toMatchObject({ ok: false, status: 400 });
    expect(await updateCompany("saknas", { city: "X" }, { db, indexCompany: noIndex })).toMatchObject({ ok: false, status: 404 });
  });

  it("kräver en befintlig kund för en kontakt och flyttar huvudkontakten", async () => {
    expect(await createContact({ companyId: "saknas", name: "X" }, { db, indexContact: noIndex })).toMatchObject({ ok: false, status: 404 });
    const ny = await createContact({ companyId: "c1", name: "Lars", phone: "070-123 45 67", isPrimary: true }, { db, indexContact: noIndex });
    expect(ny).toMatchObject({ ok: true, row: { phone: "+46701234567", isPrimary: true } });
    const [pia] = await db.select().from(contacts).where(eq(contacts.id, "k1"));
    expect(pia.isPrimary).toBe(false);

    // En kontakt kan aldrig flyttas till en annan kund.
    const flytt = await updateContact("k1", { companyId: "c2", name: "Pia P" }, { db, indexContact: noIndex });
    expect(flytt).toMatchObject({ ok: true, row: { companyId: "c1", name: "Pia P" } });
  });
});

describe("uthyrare", () => {
  it("validerar klockslag, tömmer aldrig namnet och normaliserar telefon", async () => {
    const deps = { db, indexOwner: noIndex, reindexProperties: false };
    expect(await updateOwner("o1", { followUpTime: "25:00" }, deps)).toMatchObject({ ok: false, status: 400 });
    const res = await updateOwner("o1", { name: "  ", phone: "070 111 22 33", followUpDate: "2026-12-10", followUpTime: "09:30" }, deps);
    expect(res).toMatchObject({ ok: true, row: { name: "Anna Hyr", phone: "+46701112233", followUpTime: "09:30" } });
    const utanDatum = await updateOwner("o1", { followUpDate: null }, deps);
    expect(utanDatum).toMatchObject({ ok: true, row: { followUpDate: null, followUpTime: null } });
  });

  it("lägger till en första anteckning utan inledande radbrytning", async () => {
    const deps = { db, indexOwner: noIndex, reindexProperties: false };
    const result = await updateOwner("o1", { appendNote: "  Ej svar.  " }, deps);
    expect(result).toMatchObject({ ok: true, row: { notes: "Ej svar." } });
    expect(await updateOwner("saknas", { appendNote: "Ej svar." }, deps)).toMatchObject({ ok: false, status: 404 });
  });

  it("bevarar tidigare text och bokad återkomst när två anteckningar tillkommer samtidigt", async () => {
    const deps = { db, indexOwner: noIndex, reindexProperties: false };
    const reminder = { followUpDate: "2026-12-15", followUpTime: "10:00", followUpReason: "Ring igen" };
    const existing = "Sökorter: Boden\nÄldre text  ";
    await updateOwner("o1", { notes: existing, ...reminder }, { ...deps, manualFollowUpActor: "user1" });
    const first = "Ej svar.";
    const second = "Ring i morgon.";
    await Promise.all([first, second].map((appendNote) => updateOwner("o1", { appendNote }, deps)));
    const [owner] = await db.select().from(owners).where(eq(owners.id, "o1"));
    expect([`${existing}\n${first}\n${second}`, `${existing}\n${second}\n${first}`]).toContain(owner.notes);
    expect(owner).toMatchObject(reminder);
    expect(await hasManualLandlordReminder(db, "owner", "o1", reminder.followUpDate)).toBe(true);
  });

  it("avvisar tomma anteckningar och försök att samtidigt ändra andra fält", async () => {
    const deps = { db, indexOwner: noIndex, reindexProperties: false };
    for (const body of [
      { appendNote: " \n " }, { appendNote: null }, { appendNote: 1 },
      { appendNote: "Ny", notes: "Ersätt" }, { appendNote: "Ny", followUpDate: "2026-12-15" },
    ]) {
      expect(await updateOwner("o1", body, deps)).toMatchObject({ ok: false, status: 400 });
    }
    const [owner] = await db.select().from(owners).where(eq(owners.id, "o1"));
    expect(owner).toMatchObject({ notes: null, followUpDate: null });
  });
});

describe("förfrågningar och matchningar", () => {
  it("ger nästa löpnummer och kräver att kontakten hör till kunden", async () => {
    const res = await createRequest({ companyId: "c1", city: "Boden", persons: 4, requestNumber: 1, status: "won" }, { db, indexRequest: noIndex });
    expect(res).toMatchObject({ ok: true, row: { requestNumber: 42, city: "Boden", persons: 4, billingProjectId: "42" } });
    // Status får sättas vid skapande men requestNumber aldrig.
    expect(await createRequest({ companyId: "c1", contactId: "k2" }, { db, indexRequest: noIndex })).toMatchObject({ ok: false, status: 404 });
    expect(await createRequest({ companyId: "saknas" }, { db, indexRequest: noIndex })).toMatchObject({ ok: false, status: 404 });
  });

  it("föreslår samma bostad bara en gång", async () => {
    expect(await createMatch({ requestId: "r1", propertyId: "p1" }, { db })).toMatchObject({ ok: true, row: { status: "suggested" } });
    expect(await createMatch({ requestId: "r1", propertyId: "p1" }, { db })).toMatchObject({ ok: false, status: 409 });
    expect(await createMatch({ requestId: "r1", propertyId: "saknas" }, { db })).toMatchObject({ ok: false, status: 404 });
  });

  it("skickar ett erbjudande bara med förmedlingsvillkoren och loggar villkor och tillbakadragning", async () => {
    const m = await createMatch({ requestId: "r1", propertyId: "p1" }, { db });
    if (!m.ok) throw new Error("match");
    const id = m.row.id;
    const nej = await applyMatchUpdate(id, { status: "sent" }, { db, loadMediationAcceptance: async () => null });
    expect(nej).toMatchObject({ ok: false, status: 409 });

    const ja = async () => ({ id: "a1" }) as AgreementAcceptance;
    const skickat = await applyMatchUpdate(id, { status: "sent", offerRentOut: 12000, requestId: "flytta" }, { db, loadMediationAcceptance: ja });
    expect(skickat).toMatchObject({ ok: true, row: { status: "sent", offerRentOut: 12000, requestId: "r1" } });
    if (!skickat.ok) return;
    expect(skickat.row.sentAt).toBeTruthy();
    const [kund] = await db.select().from(companies).where(eq(companies.id, "c1"));
    expect(kund.followUpReason).toBeNull();
    expect(await getRequestFollowUp(db, "r1")).toMatchObject({ followUpDate: plusDaysStockholm(1), followUpReason: "Väntar svar på erbjudande" });

    const tillbaka = await applyMatchUpdate(id, { status: "suggested" }, { db });
    expect(tillbaka).toMatchObject({ ok: true, row: { status: "suggested", sentAt: null } });
    const typer = (await db.select().from(matchEvents).where(eq(matchEvents.matchId, id))).map((e) => e.type).sort();
    expect(typer).toEqual(["offer_terms", "offer_withdrawn"]);
    expect((await db.select().from(matches)).length).toBe(1);
  });
});

describe("bostäder", () => {
  const deps = (): PropertyWriteDeps => ({
    db,
    normalize: async (body) => {
      const { forceDuplicate: _f, ...rest } = body as Record<string, unknown>;
      return rest;
    },
    indexProperty: noIndex,
    indexOwner: noIndex,
    scheduleReview: () => {},
    validateSeo: async () => null,
  });

  it("kräver postnummer och stoppar dubbletter på samma adress och ort", async () => {
    expect(await createProperty({ address: "Ny väg 2", city: "Gävle" }, deps())).toMatchObject({ ok: false, status: 400 });
    const dubblett = await createProperty({ address: " storgatan 1 ", city: "gävle", postalCode: "80250" }, deps());
    expect(dubblett).toMatchObject({ ok: false, status: 409, existing: { id: "p1" } });
    const ny = await createProperty({ address: "Storgatan 1", city: "Gävle", postalCode: "80250", forceDuplicate: true, ownerId: "o1", beds: 4 }, deps());
    expect(ny).toMatchObject({ ok: true, row: { beds: 4, ownerId: "o1" } });
  });

  it("publicerar inte utan uthyrarens medgivande och tömmer aldrig postnumret", async () => {
    expect(await applyPropertyUpdate("p1", { published: true }, deps())).toMatchObject({ ok: false, status: 422 });
    expect(await applyPropertyUpdate("p1", { postalCode: "" }, deps())).toMatchObject({ ok: false, status: 400 });
    const pris = await applyPropertyUpdate("p1", { rentIn: 9000, status: "reserved" }, deps());
    expect(pris).toMatchObject({ ok: true, row: { rentIn: 9000, status: "reserved", published: false } });
    expect(await applyPropertyUpdate("p1", { status: "borta" }, deps())).toMatchObject({ ok: false, status: 400 });
  });
});
