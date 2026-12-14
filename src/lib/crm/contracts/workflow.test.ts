import { readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companies, contacts, owners } from "../schema";
import { createTestDb, type TestDB } from "../test-db";
import { access, contracts, ddl, files, signatures } from "./schema";
import { day, digest } from "./store";
import { acceptanceText, type Contract, type SigningView } from "./types";
import { terms } from "./terms";

const state = vi.hoisted(() => ({
  db: null as unknown as TestDB,
  user: "kajsa",
  send: vi.fn(),
}));
vi.mock("../db", () => ({ get db() { return state.db; } }));
vi.mock("../auth", () => ({ requireApprovedSession: async () => state.user ?
  { user: { id: state.user, email: state.user + "@stayonsite.se" } } : null }));
vi.mock("resend", () => ({ Resend: class { emails = { send: state.send }; } }));

import { GET, POST, PUT, PATCH } from "../../../../app/api/crm/contracts/route";
import { POST as publicPost } from "../../../../app/api/signera/route";

const url = "https://www.stayonsite.se";
const path = url + "/api/crm/contracts";
const people = [{ name: "Åsa Andersson", email: "asa@example.org" }, { name: "Bo Lind", email: "bo@example.org" }];
let cleanup: () => void;

beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("contracts"));
  state.user = "kajsa";
  state.send.mockReset().mockResolvedValue({ data: { id: "fake" } });
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("RESEND_FROM", "qa@example.org");
  vi.stubEnv("RESEND_API_KEY", "fake");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  cleanup();
});
function get(query = "") { return GET(new Request(path + query)); }
function edit(doc?: Contract, fields: Record<string, string> = {}) {
  const values = {
    signers: JSON.stringify(people), title: "Testavtal", days: "7", language: "sv",
    content: "Fiktivt testavtal\nAndra raden.", subject: "Ditt avtal", body: "Hej [förnamn]!",
    ...(doc ? { id: doc.id, revision: String(doc.revision) } : {}), ...fields,
  };
  const form = new FormData();
  for (const [k,v] of Object.entries(values)) form.set(k, v);
  const request = new Request(path, { method: doc ? "PUT" : "POST", headers: { "content-type": "multipart/form-data", origin: url } });
  request.formData = async () => form;
  return doc ? PUT(request) : POST(request);
}
function change(doc: Contract, action: string, signerId?: string) {
  return PATCH(new Request(path, {
    method: "PATCH", headers: { "content-type": "application/json", origin: url },
    body: JSON.stringify({ id: doc.id, revision: doc.revision, action, signerId }),
  }));
}
function post(payload: Record<string, unknown>, origin = url) {
  return publicPost(new Request(url + "/api/signera", {
    method: "POST", headers: { "content-type": "application/json", origin },
    body: JSON.stringify(payload),
  }));
}
async function create() {
  const r = await edit();
  expect(r.status).toBe(201);
  return (await r.json()).contract as Contract;
}
async function sent() {
  const draft = await create();
  const r = await change(draft, "send");
  expect(r.status).toBe(200);
  return (await r.json()).contract as Contract;
}
function token(i: number) {
  return state.send.mock.calls.at(i)![0].text.match(/#([\w-]{43})/)[1];
}
async function request(t: string) {
  expect((await post({ action: "request", token: t })).status).toBe(200);
  return state.send.mock.calls.at(-1)![0].text.match(/\b\d{6}\b/)[0];
}
async function verify(t: string) {
  const code = await request(t);
  const r = await post({ action: "verify", token: t, code });
  expect(r.status).toBe(200);
  expect((await post({ action: "verify", token: t, code })).status).toBe(400);
  return await r.json() as SigningView;
}
const file = (view: SigningView, kind = "original") => post({ action: "file", file: kind, session: view.session });
const sign = (view: SigningView, overrides = {}) => post({
  action: "sign", name: view.name, sha256: view.sha256, accepted: true, session: view.session, ...overrides,
});
const latest = async () => (await (await get()).json()).contracts[0] as Contract;
const advance = (by: number) => vi.spyOn(Date, "now").mockReturnValue(Date.now() + by);

describe("Avtal i CRM", () => {
  it("uses the same additive schema on fresh and existing databases", () => {
    expect(ddl).toBe(readFileSync("drizzle/0058_contracts.sql", "utf8").trim());
  });
  it("isolates drafts and original files per approved creator and blocks cross-origin posts", async () => {
    const doc = await create();
    expect(state.send).not.toHaveBeenCalled();
    const query = "?id=" + doc.id + "&file=original";
    const original = await get(query);
    expect(original.headers.get("cache-control")).toContain("no-store");
    expect(digest(new Uint8Array(await original.arrayBuffer()))).toBe(doc.sha256);
    expect((await get(query.replace("original", "signed"))).status).toBe(409);
    expect((await get(query.replace("original", "archive"))).status).toBe(409);
    expect((await post({}, "https://elsewhere.example.org")).status).toBe(403);
    state.user = "another";
    expect(await (await get()).json()).toEqual({ contracts: [] });
    expect((await get(query)).status).toBe(404);
    expect((await edit(doc)).status).toBe(404);
    expect((await change(doc, "send")).status).toBe(404);
    state.user = "";
    expect((await get()).status).toBe(401);
    expect((await edit()).status).toBe(401);
  });
  it("prefills just the person for a landlord or a customer without exposing pricing, notes or creating drafts", async () => {
    await state.db.insert(owners).values({ id: "o", name: "Firma", contactPerson: "Anna", notes: "private", email: "test@example.org" });
    await state.db.insert(companies).values({ id: "c", name: "Test AB" });
    await state.db.insert(contacts).values({ id: "a", companyId: "c", ...people[0] });
    expect(await (await get("?ownerId=o")).json()).toEqual({ person: { name: "Anna", email: "test@example.org" } });
    expect(await (await get("?contactId=a")).json()).toEqual({ person: people[0] });
    expect((await get("?ownerId=o&contactId=a")).status).toBe(400);
    expect(await state.db.select().from(contracts)).toHaveLength(0);
  });
  it("does not mail an outdated review and discards only drafts", async () => {
    const doc = await create();
    const updated = (await (await edit(doc, { content: "Ny text", language: "en" })).json()).contract;
    expect(updated.sha256).not.toBe(doc.sha256);
    expect((await change(doc, "send")).status).toBe(409);
    expect((await change(updated, "discard")).status).toBe(200);
    expect(await state.db.select().from(files)).toHaveLength(0);
    expect(await state.db.select().from(contracts)).toHaveLength(0);
    expect(state.send).not.toHaveBeenCalled();
  });
  it.each(["sv", "en"] as const)("saves optional %s clauses but never sends unfinished placeholders", async language => {
    const content = terms.map(term => term[language]).join("\n\n");
    const result = await edit(undefined, { content, language, party: "tenant" });
    expect(result.status).toBe(201);
    const draft = (await result.json()).contract;
    expect(draft.party).toBe("tenant");
    expect((await change(draft, "send")).status).toBe(409);
    expect(state.send).not.toHaveBeenCalled();
    expect((await latest()).status).toBe("draft");
  });
  it("rejects duplicated, invalid or missing recipients and missing mail service", async () => {
    for (const signers of [[], [people[0], people[0]], [{ ...people[0], email: "a@example.org,b@example.org" }]]) {
      expect((await edit(undefined, { signers: JSON.stringify(signers) })).status).toBe(400);
    }
    vi.stubEnv("RESEND_API_KEY", "");
    expect((await change(await create(), "send")).status).toBe(503);
    expect((await latest()).status).toBe("draft");
    expect(state.send).not.toHaveBeenCalled();
  });
  it("limits attempts and code requests, and neither stores nor returns plaintext credentials", async () => {
    await sent();
    const t = token(0);
    const code = await request(t);
    expect((await post({ action: "request", token: t })).status).toBe(429);
    const stored = await state.db.select().from(access);
    expect(JSON.stringify(stored)).not.toContain(t);
    expect(stored.find(s => s.linkHash === digest(t))?.codeHash).toHaveLength(64);
    expect(JSON.stringify(await latest())).not.toContain(t);
    const wrong = code === "999999" ? "999998" : "999999";
    for (let i = 0; i < 5; i++) expect((await post({ action: "verify", token: t, code: wrong })).status).toBe(400);
    expect((await post({ action: "verify", token: t, code })).status).toBe(400);
    advance(61_000);
    const next = await request(t);
    advance(600_001);
    expect((await post({ action: "verify", token: t, code: next })).status).toBe(400);
  });
  it("locks recipients, accepts only the opened PDF in the verified session and preserves two signatures and both files", async () => {
    const doc = await sent();
    expect((await change(doc, "discard")).status).toBe(409);
    expect((await edit(doc)).status).toBe(409);
    expect((await change(doc, "send")).status).toBe(409);
    expect(state.send).toHaveBeenCalledTimes(2);
    expect(state.send.mock.calls[0][0].text).toContain("Hej Åsa!");
    const first = token(0), second = token(1);
    expect(first).not.toBe(second);
    const a = await verify(first);
    expect(JSON.stringify(a)).not.toContain("Bo Lind");
    expect((await sign(a)).status).toBe(409);
    expect((await file(a)).status).toBe(200);
    expect((await file(a, "signed")).status).toBe(409);
    expect((await sign(a, { name: "Bo Lind" })).status).toBe(400);
    expect((await sign(a, { accepted: false })).status).toBe(400);
    expect((await sign(a, { sha256: "0".repeat(64) })).status).toBe(409);
    expect((await (await sign(a)).json()).completed).toBe(false);
    expect((await sign(a)).status).toBe(409);
    expect((await change(await latest(), "remind", doc.signers[0].id)).status).toBe(409);
    const b = await verify(second);
    await file(b);
    expect((await (await sign(b)).json()).completed).toBe(true);
    expect((await latest()).status).toBe("completed");
    expect((await change(await latest(), "revoke")).status).toBe(409);
    expect(await state.db.select().from(signatures)).toHaveLength(2);
    const signed = new Uint8Array(await (await file(a, "signed")).arrayBuffer());
    expect((await PDFDocument.load(signed)).getPageCount()).toBe(2);
    expect(state.send.mock.calls.at(-1)![0].text).toContain(digest(signed));
    const completion = state.send.mock.calls.findIndex(([mail]) => mail.to === people[0].email && mail.text.includes(digest(signed)));
    expect(completion).toBeGreaterThan(1);
    const finalToken = token(completion);
    expect(finalToken).not.toBe(first);
    expect(state.send.mock.calls[completion][0].text).toContain(doc.id);
    expect(state.send.mock.calls[0][0].text).toContain(doc.id);
    expect((await post({ action: "request", token: finalToken })).status).toBe(429);
    advance(61_000);
    const copy = await verify(finalToken);
    expect(copy).toMatchObject({ signedHash: digest(signed), name: people[0].name, signed: true, completed: true });
    expect((await sign(copy)).status).toBe(409);
    expect(digest(new Uint8Array(await (await file(copy, "signed")).arrayBuffer()))).toBe(digest(signed));
    const archiveQuery = "?id=" + doc.id + "&file=archive";
    const pack = await get(archiveQuery);
    expect(pack.status).toBe(200);
    const bytes = new Uint8Array(await pack.arrayBuffer());
    expect(pack.headers.get("X-Contract-Id")).toBe(doc.id);
    expect(pack.headers.get("X-Archive-SHA256")).toBe(digest(bytes));
    expect(pack.headers.get("Content-Disposition")).toBe(`attachment; filename="StayOnSite-${doc.id}.zip"`);
    const zip = unzipSync(bytes);
    expect(Object.keys(zip)).toEqual(["original.pdf", "signerat.pdf", "signeringshistorik.txt"]);
    expect(digest(zip["original.pdf"])).toBe(doc.sha256);
    expect(digest(zip["signerat.pdf"])).toBe(digest(signed));
    const proof = strFromU8(zip["signeringshistorik.txt"]);
    expect(proof).toContain(acceptanceText("sv"));
    expect(proof).not.toContain(first);
    expect(proof).not.toContain(a.session);
    advance(8 * day);
    const repeat = await get(archiveQuery);
    expect(repeat.status).toBe(200);
    expect(repeat.headers.get("X-Contract-Id")).toBe(doc.id);
    expect(repeat.headers.get("X-Archive-SHA256")).toBe(digest(bytes));
    expect(new Uint8Array(await repeat.arrayBuffer())).toEqual(bytes);
    state.user = "another";
    const denied = await get(archiveQuery);
    expect(denied.status).toBe(404);
    expect(denied.headers.has("X-Contract-Id")).toBe(false);
    expect(denied.headers.has("X-Archive-SHA256")).toBe(false);
    state.user = "kajsa";
    expect((await file(a)).status).toBe(401);
    const again = await verify(first);
    expect(again.completed).toBe(true);
    expect((await file(again, "signed")).status).toBe(200);
    advance(23 * day);
    expect((await post({ action: "request", token: finalToken })).status).toBe(410);
    expect((await post({ action: "request", token: first })).status).toBe(410);
  });
  it("limits retry to the affected party, invalidates the old session and closes all links on withdrawal", async () => {
    state.send.mockResolvedValueOnce({ error: "unavailable" });
    const doc = await sent();
    expect(doc.signers.map(s => s.failed)).toEqual([true, false]);
    const old = token(0), other = token(1);
    const a = await verify(old);
    await file(a);
    const r = await change(await latest(), "remind", doc.signers[0].id);
    expect(r.status).toBe(200);
    const fresh = token(-1);
    expect(fresh).not.toBe(old);
    expect((await file(a)).status).toBe(401);
    expect((await post({ action: "request", token: old })).status).toBe(410);
    const b = await verify(other);
    expect((await change(await latest(), "revoke")).status).toBe(200);
    expect((await file(b)).status).toBe(401);
    expect((await post({ action: "request", token: fresh })).status).toBe(410);
  });
  it("retries a still valid invitation and code without changing credentials or duplicating other invitations", async () => {
    state.send.mockResolvedValueOnce({ error: { statusCode: 429 } });
    const doc = await sent();
    expect(doc.signers.every(s => s.sentAt && !s.failed)).toBe(true);
    const invites = state.send.mock.calls.filter(([mail]) => mail.to === people[0].email);
    expect(invites).toHaveLength(2);
    expect(invites[0][1].idempotencyKey).toBeTruthy();
    expect(invites[1]).toEqual(invites[0]);
    expect(state.send.mock.calls.filter(([mail]) => mail.to === people[1].email)).toHaveLength(1);
    const link = token(0);
    state.send.mockClear().mockResolvedValueOnce({ error: { statusCode: 500 } });
    const view = await verify(link);
    expect(state.send).toHaveBeenCalledTimes(2);
    expect(state.send.mock.calls[1]).toEqual(state.send.mock.calls[0]);
    expect((await file(view)).status).toBe(200);
    expect((await sign(view)).status).toBe(200);
  }, 15_000);
  it.each(["invitation", "reminder", "code"] as const)("cancels a stale %s retry without another email or revision", async kind => {
    const doc = kind === "invitation" ? await create() : await sent();
    const person = doc.signers[0];
    const originalLink = kind === "code" ? token(0) : undefined;
    state.send.mockClear();
    let newer: Contract | undefined;
    // A second tab replaces the reminder or withdraws the agreement before the retry.
    state.send.mockImplementationOnce(async () => {
      const current = await latest();
      const result = kind === "reminder" ? await change(current, "remind", person.id) : await change(current, "revoke");
      newer = (await result.json()).contract;
      return { error: { statusCode: kind === "reminder" ? 500 : 429 } };
    });
    const response = kind === "code" ? await post({ action: "request", token: originalLink })
      : kind === "reminder" ? await change(doc, "remind", person.id) : await change(doc, "send");
    expect(newer?.status).toBe(kind === "reminder" ? "pending" : "revoked");
    expect([409, 410]).toContain(response.status);
    expect((await latest()).revision).toBe(newer?.revision);
    expect(state.send.mock.calls.filter(([mail]) => mail.to === person.email)).toHaveLength(kind === "reminder" ? 2 : 1);
    expect((await post({ action: "request", token: originalLink ?? token(0) })).status).toBe(410);
    if (kind === "reminder") expect((await verify(token(1))).name).toBe(person.name);
  });
  it("refuses expired access and refuses to sign a changed file", async () => {
    const doc = await sent();
    const a = await verify(token(0));
    await file(a);
    await state.db.update(files).set({ content: "YWJj" }).where(eq(files.contractId, doc.id));
    expect((await sign(a)).status).toBe(409);
    expect(await state.db.select().from(signatures)).toHaveLength(0);
    advance(8 * day);
    expect((await latest()).status).toBe("expired");
    expect((await post({ action: "request", token: token(1) })).status).toBe(410);
    expect((await change(await latest(), "remind", doc.signers[1].id)).status).toBe(409);
  });
  it("stops a declined signing for both recipients and reports failed notifications", async () => {
    await sent();
    const a = await verify(token(0)), b = await verify(token(1));
    state.send.mockRejectedValueOnce(new Error("delivery"));
    expect((await post({ action: "decline", session: a.session })).status).toBe(200);
    expect((await latest()).status).toBe("declined");
    expect((await latest()).events.at(-1)?.description).toContain("kunde inte skickas");
    expect((await file(b)).status).toBe(401);
  });
});
