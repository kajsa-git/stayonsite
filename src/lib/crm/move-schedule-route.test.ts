import type { Client } from "@libsql/client";
import { expect, it, vi } from "vitest";
import { GET } from "../../../app/api/crm/move-schedule/route";
import { moveOutSmsSource } from "./move-out-sms";
import { companies, contacts, moveInReviews, outboxMessages, owners, properties, requests } from "./schema";
import { createTestDb, type TestDB } from "./test-db";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("./db", () => ({ get db() { return state.db; } }));
vi.mock("./auth", () => ({ requireApprovedSession: async () => ({ user: { id: "test" } }) }));

it("hämtar flyttar med checklistor och sms-status inom Cloudflares kolumngräns", async () => {
  const { db, cleanup } = await createTestDb("move-schedule");
  state.db = db;
  try {
    await db.insert(companies).values({ id: "c", name: "Testbolaget" });
    await db.insert(contacts).values({ id: "k", companyId: "c", name: "Kontakt", isPrimary: true });
    await db.insert(owners).values({ id: "o", name: "Uthyrare" });
    await db.insert(properties).values({ id: "p", ownerId: "o", address: "Gatan 1", city: "Boden" });
    await db.insert(requests).values([
      { id: "r", companyId: "c", contactId: "k", requestNumber: 7, wonPropertyId: "p", status: "won",
        startDate: "2026-12-01", endDate: "2026-12-31", moveInChecklist: ["avtal"], moveOutChecklist: ["nycklar"] },
      { id: "ongoing", companyId: "c", status: "invoiced", street: "Gatan 2", city: "Luleå",
        startDate: "2026-11-01", endDate: "2026-12-20", endDateOngoing: true },
    ]);
    await db.insert(outboxMessages).values({
      id: "sms", source: moveOutSmsSource("r", "tenant"), toPhone: "+46700000000", body: "Test", status: "sent",
    });
    await db.insert(outboxMessages).values({
      id: "review", source: "move_in_review:ongoing", toPhone: "+46700000000", body: "Recension", status: "queued",
    });
    await db.insert(moveInReviews).values({
      requestId: "ongoing", channel: "sms", messageId: "review", createdAt: new Date().toISOString(),
    });

    // Lokal SQLite accepterar bredare resultat än Cloudflare. Kontrollera de
    // faktiska kolumnerna även om fler fält läggs till i tabellerna senare.
    const execute = vi.spyOn((db as TestDB & { $client: Client }).$client, "execute");
    const response = await GET();
    expect(response.status).toBe(200);
    expect(execute).toHaveBeenCalled();
    for (const result of execute.mock.results) {
      expect((await result.value).columns.length).toBeLessThanOrEqual(100);
    }
    const { moveIns, moveOuts } = await response.json();
    expect(moveIns).toMatchObject([
      { requestId: "ongoing", propertyId: null, address: "Gatan 2", city: "Luleå", review: { channel: "sms", status: "queued" } },
      { requestId: "r", date: "2026-12-01", checklist: ["avtal"], address: "Gatan 1", city: "Boden", review: null },
    ]);
    expect(moveOuts).toMatchObject([{
      requestId: "r", requestNumber: 7, companyName: "Testbolaget", date: "2026-12-31", checklist: ["nycklar"],
      smsAddress: "Gatan 1", owner: { id: "o", name: "Uthyrare" }, requestContactId: "k",
      contacts: [{ id: "k", name: "Kontakt", isPrimary: true }],
      messages: { tenant: { hasSent: true, latest: { id: "sms" } }, landlord: null },
    }]);
  } finally {
    cleanup();
  }
});
