import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getCompanyDetail } from "./company-detail";
import { dayHistory } from "./day-history";
import { formatNoteTime } from "./date";
import { companies, contacts, matches, notes, properties, propertyNotes, requests } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

let db: TestDB;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("crm-companydetail"));
  await db.insert(companies).values([{ id: "c1", name: "Acme Bygg" }, { id: "c2", name: "Annat AB" }]);
  await db.insert(contacts).values([{ id: "k1", companyId: "c1", name: "Kim", phone: "+46701234567" }]);
  await db.insert(properties).values([{ id: "p1", address: "Gatan 1", city: "Boden" }]);
  await db.insert(requests).values([
    { id: "r1", companyId: "c1", status: "matching" },
    { id: "r2", companyId: "c1", status: "incoming" },
    { id: "r-other", companyId: "c2", status: "incoming" },
  ]);
  await db.insert(matches).values([
    { id: "m1", requestId: "r1", propertyId: "p1", status: "suggested" },
    { id: "m2", requestId: "r1", propertyId: "p1", status: "sent" },
    { id: "m3", requestId: "r1", propertyId: "p1", status: "sent", sentAt: "2026-11-30T09:00:00Z" },
    { id: "m4", requestId: "r1", propertyId: "p1", status: "rejected", sentAt: "2026-11-30T09:00:00Z" },
  ]);
  await db.insert(notes).values([{ id: "n1", companyId: "c1", channel: "samtal", content: "Ringde" }]);
});

afterEach(() => cleanup());

describe("getCompanyDetail", () => {
  it("returnerar företaget med kontakter, förfrågningar (med förslagsräknare) och anteckningar", async () => {
    const d = await getCompanyDetail("c1", { db });
    expect(d).not.toBeNull();
    expect(d!.name).toBe("Acme Bygg");
    expect(d!.contacts).toHaveLength(1);
    expect(d!.notes).toHaveLength(1);
    const byId = Object.fromEntries(d!.requests.map(({ id, matchCount, sentMatchCount }) => [id, { matchCount, sentMatchCount }]));
    expect(byId).toEqual({
      r1: { matchCount: 4, sentMatchCount: 2 },
      r2: { matchCount: 0, sentMatchCount: 0 },
    });
  });

  it("returnerar null för okänt id", async () => {
    expect(await getCompanyDetail("finns-ej", { db })).toBeNull();
  });

  it("visar senaste anteckningen först även vid blandade tidsformat och flera under samma sekund", async () => {
    const times = [
      ...Array.from({ length: 5 }, (_, i) => `2026-12-14T08:0${i}:00.000Z`),
      "2026-12-14 08:15:00", "2026-12-14 08:15:00",
    ];
    const rows = times.map((createdAt, i) => ({ id: String(i), content: String(i), channel: "anteckning", createdAt }));
    await db.insert(notes).values(rows.map(row => ({ ...row, companyId: "c2" })));
    await db.insert(propertyNotes).values(rows.map(row => ({ ...row, propertyId: "p1" })));

    const company = await getCompanyDetail("c2", { db });
    expect(company!.notes.map(n => n.content)).toEqual(["6", "5", "4", "3", "2", "1", "0"]);
    for (const [kind, id] of [["company", "c2"], ["request", "r-other"], ["property", "p1"]] as const) {
      const history = await dayHistory(db, kind, id);
      expect(history.map(n => n.text)).toEqual(["6", "5", "4", "3", "2"]);
      expect(history[0].at).toBe("2026-12-14T08:15:00Z");
    }
    expect(formatNoteTime(times[5])).toContain("09:15");
    expect(formatNoteTime("2026-07-14T08:15:00Z")).toContain("10:15");
  });
});
