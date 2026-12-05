import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDB } from "./test-db";
import { inboxMessages, landlordSmsReceipts, outboxMessages, owners, properties, propertyImages, propertyNotes } from "./schema";
import { approveSmsUpdate, previewSmsUpdate } from "./sms-property-update";
import { smsPublication } from "./sms-publication";
import { propertyContentHash } from "./property-content-policy";
import type { SourceFact } from "./sms-property-facts";

let db: TestDB, cleanup: () => void;
const scope = { ownerId: "owner", propertyId: "house", phone: "+46700000001", messageIds: ["sms"] };
const reply = "Det finns fyra sovrum och sex sängar. Ni får publicera huset.";
const facts: SourceFact[] = [
  { field: "beds", value: "6", quote: "sex sängar", messageId: "sms" },
  { field: "bedrooms", value: "4", quote: "fyra sovrum", messageId: "sms" },
  { field: "parkingSpaces", value: "7", quote: "sju parkeringsplatser", messageId: "sms" },
];
const extract = vi.fn(async () => ({ facts, objection: null, consent: null }));
const deps = () => ({ db, indexOwner: vi.fn(async () => {}), indexProperty: vi.fn(async () => {}), scheduleReview: vi.fn() });
const property = async () => (await db.select().from(properties).where(eq(properties.id, "house")))[0];
beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("sms-property-review"));
  vi.stubEnv("AUTH_SECRET", "test-secret");
  await db.insert(owners).values({ id: "owner", name: "Test", phone: scope.phone });
  await db.insert(properties).values({ id: "house", ownerId: "owner", bedrooms: 2, beds: 3, city: "Boden", slug: "testbostad",
    publicDescription: "Bostad för ett arbetslag i Boden. Bostaden har eget kök och badrum och gott om plats för att parkera." });
  await db.insert(inboxMessages).values({ id: "sms", guid: "guid", ownerId: "owner", fromPhone: scope.phone,
    service: "SMS", sentAt: "2026-12-05T11:00:00Z", body: reply });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllEnvs(); });

describe("bostadskort från väntande sms", () => {
  it("only writes reviewed fields and keeps the message in the queue", async () => {
    const preview = await previewSmsUpdate(scope, db, extract);
    expect(preview.changes.map((c) => c.field)).toEqual(["beds", "bedrooms"]);
    expect(await property()).toMatchObject({ beds: 3, bedrooms: 2, published: false });
    const approved = { ...scope, selected: ["beds" as const], changes: preview.changes, signature: preview.signature };
    await approveSmsUpdate(approved, deps());
    expect(await property()).toMatchObject({ beds: 6, bedrooms: 2, published: false, autoPublishEnabled: false });
    expect((await db.select().from(inboxMessages))[0].isRead).toBe(false);
    await expect(approveSmsUpdate(approved, deps())).rejects.toMatchObject({ status: 409 });
    expect(await db.select().from(outboxMessages)).toEqual([]);
  });

  it("rejects amended proposals, old messages and a different owner's property", async () => {
    const preview = await previewSmsUpdate(scope, db, extract);
    const approved = { ...scope, changes: preview.changes, selected: ["beds" as const], signature: preview.signature };
    await expect(approveSmsUpdate({ ...approved, changes: [{ ...preview.changes[0], after: 17 }] }, deps())).rejects.toMatchObject({ status: 409 });
    await db.insert(inboxMessages).values({ id: "correction", guid: "other", ownerId: "owner", fromPhone: scope.phone,
      sentAt: "2026-12-05T11:01:00Z", body: "Jag räknade fel." });
    await expect(approveSmsUpdate(approved, deps())).rejects.toMatchObject({ status: 409 });
    await db.update(properties).set({ ownerId: null });
    await expect(previewSmsUpdate({ ...scope, messageIds: ["sms", "correction"] }, db, extract)).rejects.toMatchObject({ status: 404 });
    expect((await property()).beds).toBe(3);
  });

  it("uses the chosen property, the preceding direct phone SMS, and excludes group messages", async () => {
    await db.insert(properties).values({ id: "second", ownerId: "owner", address: "Gatan 2", slug: "gatan-2" });
    await db.insert(inboxMessages).values({ id: "question", guid: "q", direction: "out", ownerId: "owner", fromPhone: scope.phone,
      sentAt: "2026-12-05T10:00:00Z", body: "Hur många sovrum finns på Gatan 2?" });
    await previewSmsUpdate({ ...scope, propertyId: "second" }, db, extract);
    expect(extract).toHaveBeenCalledWith(expect.objectContaining({ id: "second" }), [expect.objectContaining({ question: "Hur många sovrum finns på Gatan 2?" })], expect.any(Array));
    await db.insert(landlordSmsReceipts).values({ guid: "guid", conversationKind: "group" });
    await expect(previewSmsUpdate(scope, db, extract)).rejects.toMatchObject({ status: 409 });
  });

  it("requires human consent, current approved images and text, and a separate publication action", async () => {
    const preview = await previewSmsUpdate(scope, db, extract);
    const check = () => smsPublication({ ...scope, action: "check" }, "user", deps());
    const blocked = await check();
    const proof = preview.publicationProof;
    expect(blocked.blockers).toContain("Lägg till bilder av bostaden.");
    await expect(smsPublication({ ...scope, proof, action: "publish", version: blocked.version }, "user", deps())).rejects.toMatchObject({ status: 422 });
    const consent = await smsPublication({ ...scope, proof, action: "consent", version: blocked.consentVersion, messageId: "sms" }, "user", deps());
    expect(consent).toMatchObject({ consent: true, live: false });
    expect((await db.select().from(propertyNotes))[0].content).toContain(reply);
    const image = { id: "image", propertyId: "house", key: "image.jpg" };
    await db.insert(propertyImages).values(image);
    const p = await property();
    await db.update(properties).set({ contentReviewStatus: "approved", contentReviewHash: propertyContentHash(p, [image]) });
    const ready = await check();
    expect(ready.blockers).toEqual([]);
    await expect(smsPublication({ ...scope, proof, action: "publish", version: consent.version }, "user", deps())).rejects.toMatchObject({ status: 409 });
    expect(await smsPublication({ ...scope, proof, version: ready.version, action: "publish" }, "user", { ...deps(), validateSeo: async () => null })).toMatchObject({ live: true });
    expect((await property()).published).toBe(true);
  });

  it("withholds the publication action when the landlord objects", async () => {
    await db.update(inboxMessages).set({ body: "Ni måste avvakta med publicering." });
    const result = await previewSmsUpdate(scope, db, async () => ({ facts: [], consent: null, objection: { messageId: "sms", quote: "avvakta med publicering" } }));
    expect(result.publicationProof).toBeUndefined();
    const state = await smsPublication({ ...scope, action: "check" }, "user", deps());
    await expect(smsPublication({ ...scope, action: "publish", version: state.version, proof: "0".repeat(64) }, "user", deps())).rejects.toMatchObject({ status: 409 });
  });
});
