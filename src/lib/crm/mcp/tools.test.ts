import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { outboxMessages, properties, rentalReviews, searchIndex } from "../schema";
import { createTestDb, type TestDB } from "../test-db";
import { registerCrmTools } from "./index";
import { addNote, draftMessage, setFollowUp } from "./tools-write";
import { companies, notes, owners } from "../schema";

let db: TestDB;
let cleanup: () => void;

beforeEach(async () => {
  ({ db, cleanup } = await createTestDb("crm-mcptools"));
});

afterEach(() => cleanup());

const READ_TOOLS = [
  "crm_search",
  "crm_get_company",
  "crm_get_owner",
  "crm_get_property",
  "crm_get_request",
  "crm_get_contact",
  "crm_overview",
  "crm_today",
  "crm_queue_counts",
  "crm_queue_items",
  "crm_property_intake_followups",
  "crm_rental_reviews_due",
  "crm_inbox",
  "crm_open_requests",
  "crm_emails_waiting",
  "crm_request_matches",
  "crm_owner_search_leads",
  "qasa_search_for_request",
  "crm_email_history",
];
const WRITE_TOOLS = ["crm_add_note", "crm_add_property_note", "crm_set_follow_up", "crm_update_request_status", "crm_draft_message", "crm_send_email", "crm_create_owner", "crm_messenger_log", "crm_messenger_link",
  "crm_create_company", "crm_update_company", "crm_create_contact", "crm_update_contact", "crm_update_owner",
  "crm_create_request", "crm_update_request", "crm_create_property", "crm_update_property", "crm_create_match", "crm_update_match"];

type ToolRegistry = Record<string, { handler: (args: unknown, extra: unknown) => Promise<{ content: { text: string }[]; isError?: boolean }> }>;

function makeServer(opts?: Parameters<typeof registerCrmTools>[1]) {
  const server = new McpServer({ name: "test", version: "0.0.0" });
  registerCrmTools(server, opts);
  const tools = (server as unknown as { _registeredTools: ToolRegistry })._registeredTools;
  return { server, tools };
}

describe("registerCrmTools", () => {
  it("registrerar alla läsverktyg men INGA skrivverktyg utan includeWrites", () => {
    const { tools } = makeServer({ db });
    for (const name of READ_TOOLS) expect(tools[name], name).toBeDefined();
    for (const name of WRITE_TOOLS) expect(tools[name], name).toBeUndefined();
  });

  it("registrerar skrivverktygen med includeWrites", () => {
    const { tools } = makeServer({ db, includeWrites: true });
    for (const name of [...READ_TOOLS, ...WRITE_TOOLS]) expect(tools[name], name).toBeDefined();
  });

  it("provides combined conversation history only for the agent connection", async () => {
    const { tools: general } = makeServer({ db, includeWrites: true });
    const { tools: agent } = makeServer({ db, includeWrites: true, includeConversationContext: true });
    expect(general.crm_conversation_context).toBeUndefined();
    const out = await agent.crm_conversation_context.handler({ kind: "owner", id: "missing" }, {});
    expect(out.isError).toBe(true);
  });

  it("list the due rental checks separately, without including available homes", async () => {
    await db.insert(properties).values([
      { id: "rented", address: "Uthyrd", status: "rented" },
      { id: "available", address: "Ledig", status: "available" },
    ]);
    await db.insert(rentalReviews).values([
      { propertyId: "rented", rentedSince: "2000-01-01", checkOn: "2000-03-01", source: "two_months" },
      { propertyId: "available", rentedSince: "2000-01-01", checkOn: "2000-03-01", source: "two_months" },
    ]);
    const { tools } = makeServer({ db });
    const result = await tools.crm_rental_reviews_due.handler({}, {});
    expect(JSON.parse(result.content[0].text)).toEqual([expect.objectContaining({ propertyId: "rented", status: "rented_check" })]);
  });

  it("crm_search clampar limit server-side oavsett input", async () => {
    await db.insert(searchIndex).values(
      Array.from({ length: 60 }, (_, i) => ({
        id: `company:c${i}`,
        entityType: "company",
        entityId: `c${i}`,
        companyId: `c${i}`,
        title: `Acme ${i}`,
        subtitle: null,
        keywords: `acme bolag${i}`,
        route: `/crm/company/c${i}`,
      })),
    );
    const { tools } = makeServer({ db });
    const result = await tools.crm_search.handler({ q: "acme", limit: 500 }, {});
    const hits = JSON.parse(result.content[0].text) as unknown[];
    expect(hits.length).toBeLessThanOrEqual(50);
  });

  it("crm_get_company svarar med isError för okänt id", async () => {
    const { tools } = makeServer({ db });
    const result = await tools.crm_get_company.handler({ id: "finns-ej" }, {});
    expect(result.isError).toBe(true);
  });

  it("crm_draft_message skapar UTKAST (status draft, source mcp) — aldrig queued", async () => {
    const { tools } = makeServer({ db, includeWrites: true });
    const result = await tools.crm_draft_message.handler(
      { toPhone: "070-123 45 67", body: "Hej! Är huset ledigt i september?" },
      {},
    );
    expect(result.isError).toBeUndefined();
    const [row] = await db.select().from(outboxMessages);
    expect(row.status).toBe("draft");
    expect(row.source).toBe("mcp");
    expect(row.toPhone).toBe("+46701234567"); // E.164-normaliserat
  });
});

describe("skrivhandlers (direkta, med stubbar)", () => {
  it("sparar datum, tid och anledning på en uthyrare", async () => {
    await db.insert(owners).values({ id: "o1", name: "Uthyrare" });
    const result = await setFollowUp(
      { entity: "owner", id: "o1", date: "2026-11-03", time: "16:30", reason: "Väntar på bilder" },
      { db, indexOwner: async () => undefined },
    );
    expect(result.ok).toBe(true);
    const [owner] = await db.select().from(owners).where(eq(owners.id, "o1"));
    expect(owner).toMatchObject({ followUpDate: "2026-11-03", followUpTime: "16:30", followUpReason: "Väntar på bilder" });
  });

  it("addNote märker raden source=mcp och indexerar", async () => {
    await db.insert(companies).values([{ id: "c1", name: "Acme Bygg" }]);
    let indexed: string | null = null;
    const r = await addNote(
      { companyId: "c1", channel: "samtal", content: "Ringde om Boden-projektet" },
      { db, indexNote: async (id) => (indexed = id) },
    );
    expect(r.ok).toBe(true);
    const [row] = await db.select().from(notes);
    expect(row.source).toBe("mcp");
    expect(row.authorId).toBeNull();
    expect(indexed).toBe(row.id);
  });

  it("addNote nekar okänt företag (FK är av i libSQL — existenskoll krävs)", async () => {
    const r = await addNote({ companyId: "finns-ej", channel: "samtal", content: "x" }, { db });
    expect(r.ok).toBe(false);
    expect(await db.select().from(notes)).toHaveLength(0);
  });

  it("draftMessage nekar ogiltigt nummer och tom text", async () => {
    expect((await draftMessage({ toPhone: "banan", body: "Hej" }, { db })).ok).toBe(false);
    expect((await draftMessage({ toPhone: "+46701234567", body: "   " }, { db })).ok).toBe(false);
    expect(await db.select().from(outboxMessages)).toHaveLength(0);
  });
});

describe("redigeringsverktygen", () => {
  it("ändrar bara de fält som skickas, och crm_update_request byter aldrig status", async () => {
    await db.insert(companies).values({ id: "c1", name: "Bygg AB", city: "Gävle" });
    const { requests } = await import("../schema");
    await db.insert(requests).values({ id: "r1", companyId: "c1", requestNumber: 7, status: "matching", persons: 2 });
    const { tools } = makeServer({ db, includeWrites: true });

    const bolag = await tools.crm_update_company.handler({ id: "c1", orgNr: "556677-8899" }, {});
    expect(bolag.isError).toBeFalsy();
    const [c] = await db.select().from(companies).where(eq(companies.id, "c1"));
    expect(c).toMatchObject({ name: "Bygg AB", city: "Gävle", orgNr: "556677-8899" });

    const fraga = await tools.crm_update_request.handler({ id: "r1", persons: 5, status: "won" }, {});
    expect(fraga.isError).toBeFalsy();
    const [r] = await db.select().from(requests).where(eq(requests.id, "r1"));
    expect(r).toMatchObject({ persons: 5, status: "matching" });

    const saknas = await tools.crm_update_owner.handler({ id: "saknas", name: "X" }, {});
    expect(saknas.isError).toBe(true);
    expect(saknas.content[0].text).toContain("404");
  });

  it("sätter inte kundpris på ett oskickat förslag (det skulle visas som tillbakadraget)", async () => {
    const { owners, properties, requests, matches } = await import("../schema");
    await db.insert(companies).values({ id: "c1", name: "Bygg AB" });
    await db.insert(requests).values({ id: "r1", companyId: "c1", requestNumber: 7 });
    await db.insert(owners).values({ id: "o1", name: "Anna" });
    await db.insert(properties).values({ id: "p1", ownerId: "o1", address: "Gatan 1", city: "Gävle", postalCode: "80250" });
    await db.insert(matches).values({ id: "m1", requestId: "r1", propertyId: "p1", status: "suggested" });
    const { tools } = makeServer({ db, includeWrites: true });

    const pris = await tools.crm_update_match.handler({ id: "m1", offerRentOut: 12000 }, {});
    expect(pris.isError).toBe(true);
    const anteckning = await tools.crm_update_match.handler({ id: "m1", notes: "Tänkt pris 12 000" }, {});
    expect(anteckning.isError).toBeFalsy();
    const [m] = await db.select().from(matches).where(eq(matches.id, "m1"));
    expect(m).toMatchObject({ offerRentOut: null, notes: "Tänkt pris 12 000", status: "suggested" });
  });
});

