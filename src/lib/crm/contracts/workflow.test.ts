import { readFileSync } from "node:fs";
import { strFromU8, unzipSync } from "fflate";
import { eq } from "drizzle-orm";
import { PDFDocument } from "pdf-lib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companies, contacts, owners } from "../schema";
import { createTestDb, type TestDB } from "../test-db";
import { access, contracts, ddl, files, links, linksDdl, signatures } from "./schema";
import { remindAutomatically } from "./admin";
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
function change(doc: Contract, action: string, signerId?: string, autoRemind?: boolean) {
  return PATCH(new Request(path, {
    method: "PATCH", headers: { "content-type": "application/json", origin: url },
    body: JSON.stringify({ id: doc.id, revision: doc.revision, action, signerId, autoRemind }),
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
const automatic = (token: string) => post({ action: "request", token, automatic: true });
const lastCode = () => state.send.mock.calls.at(-1)![0].text.match(/\b\d{6}\b/)[0];
async function request(t: string) {
  expect((await post({ action: "request", token: t })).status).toBe(200);
  return lastCode();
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
  it("only sends matching web text to a verified signer and never sends internal contract data", async () => {
    const doc = await sent();
    const first = token(0), second = token(1);
    const reserved = await automatic(first);
    expect(await reserved.json()).not.toHaveProperty("readingText");
    const verified = await (await post({ action: "verify", token: first, code: lastCode() })).json();
    expect(verified.readingText).toBe(doc.content);
    for (const key of ["events", "signers", "party", "body", "message"]) expect(verified).not.toHaveProperty(key);
    expect((await sign(verified)).status).toBe(409);
    await state.db.update(contracts).set({ document: { ...doc, content: "Annan text" } }).where(eq(contracts.id, doc.id));
    const fallback = await verify(second);
    expect(fallback).not.toHaveProperty("readingText");
    expect(digest(new Uint8Array(await (await file(fallback)).arrayBuffer()))).toBe(doc.sha256);
  });

  it("binds normalized rich text to the PDF and only gives verified signers the matching spans", async () => {
    const content = "Inledning\nMin rubrik\n• Första raden.";
    const format = [
      { from: 10, to: 20, kind: "heading" }, { from: 23, to: 29, kind: "bold" },
      { from: 26, to: 34, kind: "italic" },
    ];
    const saved = await edit(undefined, { content: content.replace(/\n/g, "\r\n"), format: JSON.stringify(format) });
    expect(saved.status).toBe(201);
    const draft = (await saved.json()).contract;
    expect(draft).toMatchObject({ content, format });
    const doc = (await (await change(draft, "send")).json()).contract;
    const first = token(0), second = token(1);
    expect(await (await automatic(first)).json()).not.toHaveProperty("format");
    const verified = await (await post({ action: "verify", token: first, code: lastCode() })).json();
    expect(verified).toMatchObject({ readingText: content, format, sha256: doc.sha256 });
    for (const [mail] of state.send.mock.calls) {
      expect(mail.html).toContain("<!doctype html>");
      expect(mail.html).not.toContain("Första raden");
      expect(mail).not.toHaveProperty("attachments");
      expect(mail.text).not.toContain("Första raden");
    }
    expect((await sign(verified)).status).toBe(409);
    expect(digest(new Uint8Array(await (await file(verified)).arrayBuffer()))).toBe(doc.sha256);
    // A duplicated span renders identically, but must break the web-view binding.
    await state.db.update(contracts).set({ document: { ...doc, format: [...format, format[1]] } }).where(eq(contracts.id, doc.id));
    const fallback = await verify(second);
    expect(fallback).not.toHaveProperty("format");
    expect(fallback).not.toHaveProperty("readingText");
    expect(digest(new Uint8Array(await (await file(fallback)).arrayBuffer()))).toBe(doc.sha256);
  });

  it("preserves explicit empty formatting after edits and signs the actual reviewed PDF", async () => {
    const r = await edit(undefined, { content: "Före\r\nEfter", format: '[{"from":0,"to":4,"kind":"bold"}]' });
    const draft = (await r.json()).contract;
    const updated = (await (await edit(draft, { content: "Före\r\nEfter", format: "[]" })).json()).contract;
    expect(updated).toMatchObject({ content: "Före\nEfter", format: [] });
    expect(updated.sha256).not.toBe(draft.sha256);
    expect((await change(updated, "send")).status).toBe(200);
    const a = await verify(token(0)), b = await verify(token(1));
    expect(a).toMatchObject({ readingText: updated.content, format: [] });
    for (const view of [a, b]) {
      expect((await file(view)).status).toBe(200);
      const response = await sign(view);
      expect(response.status).toBe(200);
      expect(await response.json()).not.toHaveProperty("format");
    }
    expect((await file(b, "signed")).status).toBe(200);
    advance(61_000);
    const completed = await verify(token(0));
    expect(completed).not.toHaveProperty("readingText");
    expect(completed).not.toHaveProperty("format");
  });

  it("rejects malformed, oversized or non-text formatting before storing a draft", async () => {
    const span = { from: 0, to: 1, kind: "italic" };
    for (const format of [
      "null", "{", "{}", JSON.stringify([null]), JSON.stringify([{ ...span, url: "https://example.org" }]),
      JSON.stringify([{ ...span, kind: "html" }]), JSON.stringify([{ ...span, from: -1 }]),
      JSON.stringify([{ ...span, to: 0 }]), JSON.stringify([{ ...span, to: 1.5 }]),
      JSON.stringify([{ ...span, to: 41 }]), JSON.stringify([{ ...span, from: "0" }]),
      JSON.stringify([{ ...span, kind: "heading" }]), JSON.stringify(Array(1001).fill(span)),
      " ".repeat(65_536) + "[]",
    ]) {
      expect((await edit(undefined, { format })).status).toBe(400);
    }
    expect(await state.db.select().from(contracts)).toHaveLength(0);
    expect(state.send).not.toHaveBeenCalled();
  });

  it("uses the same additive schema on fresh and existing databases", () => {
    expect(ddl).toBe(readFileSync("drizzle/0058_contracts.sql", "utf8").trim());
    expect(linksDdl).toBe(readFileSync("drizzle/0061_contract_links.sql", "utf8").trim());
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
  it("reuses one code across simultaneous openings without sending another email", async () => {
    await sent();
    const t = token(0);
    advance(0);
    const responses = await Promise.all([automatic(t), automatic(t)]);
    expect(await Promise.all(responses.map(r => r.json()))).toEqual(expect.arrayContaining([
      { ok: true, reused: false, retryAfter: 60 }, { ok: true, reused: true, retryAfter: 60 },
    ]));
    expect(state.send).toHaveBeenCalledTimes(3);
    expect((await post({ action: "verify", token: t, code: lastCode() })).status).toBe(200);
  });
  it("keeps the original ten-minute expiry and attempts on reopen, even after the resend cooldown", async () => {
    await sent();
    const t = token(0);
    advance(0);
    const code = await request(t);
    const wrong = code === "999999" ? "999998" : "999999";
    expect((await post({ action: "verify", token: t, code: wrong })).status).toBe(400);
    const before = await state.db.select().from(access);
    advance(30_001);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: true, retryAfter: 30 });
    expect((await post({ action: "request", token: t, automatic: false })).status).toBe(429);
    advance(30_000);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: true, retryAfter: 0 });
    advance(539_998);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: true, retryAfter: 0 });
    expect(await state.db.select().from(access)).toEqual(before);
    expect(state.send).toHaveBeenCalledTimes(3);
    advance(1);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: false, retryAfter: 60 });
    expect(state.send).toHaveBeenCalledTimes(4);
    expect((await post({ action: "verify", token: t, code: lastCode() })).status).toBe(200);
  });
  it.each(["used", "locked", "undelivered"] as const)("respects the cooldown instead of reusing a code marked %s", async kind => {
    const doc = await sent();
    const t = token(0);
    advance(0);
    if (kind === "undelivered") state.send.mockResolvedValueOnce({ error: { statusCode: 422 } });
    expect((await automatic(t)).status).toBe(kind === "undelivered" ? 503 : 200);
    const code = lastCode();
    if (kind === "used") expect((await post({ action: "verify", token: t, code })).status).toBe(200);
    if (kind === "locked") {
      const wrong = code === "999999" ? "999998" : "999999";
      for (let i = 0; i < 5; i++) expect((await post({ action: "verify", token: t, code: wrong })).status).toBe(400);
    }
    advance(18_001);
    const limited = await automatic(t);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("42");
    expect(await limited.json()).toMatchObject({ retryAfter: 42, needsNewCode: true });
    expect(state.send).toHaveBeenCalledTimes(3);
    advance(61_000);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: false, retryAfter: 60 });
    expect((await change(doc, "revoke")).status).toBe(200);
    expect((await automatic(t)).status).toBe(410);
    expect(state.send).toHaveBeenCalledTimes(4);
  });
  it("shares one code across invitations and reminders and stops both at the exact deadline", async () => {
    const doc = await sent();
    const original = token(0);
    await request(original);
    expect((await change(doc, "remind", doc.signers[0].id)).status).toBe(200);
    const fresh = token(-1);
    expect(await (await automatic(original)).json()).toMatchObject({ reused: true });
    expect(await (await automatic(fresh)).json()).toMatchObject({ reused: true });
    vi.spyOn(Date, "now").mockReturnValue(Date.parse(doc.expiresAt!) - 1);
    expect((await automatic(fresh)).status).toBe(200);
    const before = await state.db.select().from(access);
    advance(1);
    expect((await automatic(fresh)).status).toBe(410);
    expect((await automatic(original)).status).toBe(410);
    expect((await post({ action: "verify", token: fresh, code: lastCode() })).status).toBe(410);
    expect(await state.db.select().from(access)).toEqual(before);
    expect(state.send).toHaveBeenCalledTimes(5);
  });
  it("allows explicit resends and enforces the hourly budget without blocking reuse", async () => {
    await sent();
    const t = token(0);
    advance(0);
    expect((await post({ action: "request", token: t, automatic: "true" })).status).toBe(400);
    await automatic(t);
    for (let i = 1; i < 6; i++) {
      advance(60_000);
      expect(await (await post({ action: "request", token: t, automatic: false })).json()).toEqual({ ok: true });
    }
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: true, retryAfter: 3300 });
    advance(600_000);
    const limited = await automatic(t);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toMatchObject({ retryAfter: 2700, needsNewCode: true });
    expect(state.send).toHaveBeenCalledTimes(8);
    advance(2_700_000);
    expect(await (await automatic(t)).json()).toEqual({ ok: true, reused: false, retryAfter: 60 });
  });
  it.each(["sv", "en"] as const)("explains automatic delivery in %s and shares one code between invitation and final link", async language => {
    const draft = (await (await edit(undefined, { language, signers: JSON.stringify([people[0]]) })).json()).contract;
    expect((await change(draft, "send")).status).toBe(200);
    const original = token(0);
    const view = await verify(original);
    await file(view);
    expect((await sign(view)).status).toBe(200);
    const final = token(2);
    for (const i of [0, 2]) {
      const mail = state.send.mock.calls[i][0].text;
      expect(mail).toContain(language === "sv" ? "separat mejl" : "separate email");
      expect(mail).toContain(language === "sv" ? "senaste koden" : "latest code");
    }
    advance(61_000);
    expect((await automatic(final)).status).toBe(200);
    expect((await (await automatic(original)).json()).reused).toBe(true);
    const verified = await post({ action: "verify", token: original, code: lastCode() });
    expect((await verified.json()).completed).toBe(true);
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
    expect(a.participants).toEqual([{ name: "Bo Lind", signed: false }]);
    expect(JSON.stringify(a)).not.toContain(people[1].email);
    expect((await sign(a)).status).toBe(409);
    expect((await file(a)).status).toBe(200);
    expect((await file(a, "signed")).status).toBe(409);
    expect((await sign(a, { name: "Bo Lind" })).status).toBe(400);
    expect((await sign(a, { accepted: false })).status).toBe(400);
    expect((await sign(a, { sha256: "0".repeat(64) })).status).toBe(409);
    expect((await (await sign(a)).json()).completed).toBe(false);
    expect(state.send.mock.calls.at(-1)![0]).toMatchObject({
      to: "kajsa@stayonsite.se", subject: expect.stringContaining("Åsa Andersson har signerat"),
      text: expect.stringContaining("Väntar på Bo Lind"),
    });
    expect((await sign(a)).status).toBe(409);
    expect((await change(await latest(), "remind", doc.signers[0].id)).status).toBe(409);
    const b = await verify(second);
    expect(b.participants).toEqual([{ name: "Åsa Andersson", signed: true }]);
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
    const delivered = state.send.mock.calls.length;
    expect((await post({ action: "request", token: finalToken })).status).toBe(429);
    const openedEarly = await automatic(finalToken);
    expect(openedEarly.status).toBe(429);
    expect(await openedEarly.json()).toMatchObject({ needsNewCode: true, retryAfter: expect.any(Number) });
    expect(state.send).toHaveBeenCalledTimes(delivered);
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
  it("keeps the first opening across reminders while tracking the latest verified opening", async () => {
    const doc = await sent();
    const id = doc.signers[0].id;
    expect((await file(await verify(token(0)))).status).toBe(200);
    const opened = await latest();
    const firstOpenedAt = opened.signers[0].openedAt;
    expect(firstOpenedAt).toEqual(expect.any(String));
    expect((await change(opened, "remind", id)).status).toBe(200);
    expect((await latest()).signers[0]).toMatchObject({ firstOpenedAt, openedAt: firstOpenedAt });

    advance(61_000);
    const fresh = await verify(token(-1));
    expect((await sign(fresh)).status).toBe(409);
    expect((await file(fresh)).status).toBe(200);
    const reopened = await latest();
    expect(reopened.signers[0]).toMatchObject({ firstOpenedAt, openedAt: expect.any(String) });
    expect(reopened.events.filter(e => e.description.includes("öppnade avtalet"))).toHaveLength(2);
    expect((await change(reopened, "remind", id)).status).toBe(200);
    expect((await latest()).signers[0]).toMatchObject({ firstOpenedAt, openedAt: reopened.signers[0].openedAt });
  });
  it("limits retry to the affected party, preserves their session and closes all links on withdrawal", async () => {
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
    expect((await file(a)).status).toBe(200);
    expect((await automatic(old)).status).toBe(429);
    const b = await verify(other);
    expect((await change(await latest(), "revoke")).status).toBe(200);
    expect((await file(b)).status).toBe(401);
    expect((await automatic(old)).status).toBe(410);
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
    if (kind === "reminder") {
      expect((await verify(token(1))).name).toBe(person.name);
      expect((await automatic(token(0))).status).toBe(429);
    } else expect((await automatic(originalLink ?? token(0))).status).toBe(410);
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
  it("opens the creator's own part through the same email verification as the original link", async () => {
    const self = { name: "Test User", email: "kajsa@stayonsite.se" };
    const draft = (await (await edit(undefined, { signers: JSON.stringify([self, people[0]]) })).json()).contract;
    const doc = (await (await change(draft, "send")).json()).contract;
    expect((await change(doc, "open_self", doc.signers[1].id)).status).toBe(409);
    const result = await (await change(doc, "open_self", doc.signers[0].id)).json();
    expect(state.send).toHaveBeenCalledTimes(2);
    expect(result.contract.signers[0].openedAt).toBeNull();
    const view = await verify(new URL(result.signingUrl).hash.slice(1));
    expect(view.name).toBe(self.name);
    expect(state.send.mock.calls.at(-1)![0].to).toBe(self.email);
    expect((await sign(view)).status).toBe(409);
  });
  it("creates an SMS link only for the chosen pending signer and never stores or mails the secret", async () => {
    const doc = await sent();
    const id = doc.signers[0].id;
    state.user = "other";
    expect((await change(doc, "copy_link", id)).status).toBe(404);
    state.user = "kajsa";
    expect((await change(doc, "copy_link", "someone")).status).toBe(409);
    const result = await (await change(doc, "copy_link", id)).json();
    expect(state.send).toHaveBeenCalledTimes(2);
    const secret = new URL(result.signingUrl).hash.slice(1);
    expect(secret).toHaveLength(43);
    expect(JSON.stringify(result.contract)).not.toContain(secret);
    expect(await state.db.select().from(links)).toEqual([{ signerId: id, linkHash: digest(secret) }]);
    const code = await request(token(0));
    expect(await (await automatic(secret)).json()).toMatchObject({ reused: true });
    const view = await (await post({ action: "verify", token: secret, code })).json();
    expect(view.name).toBe(people[0].name);
    expect((await file(view)).status).toBe(200);
    expect((await sign(view)).status).toBe(200);
    expect((await change(await latest(), "copy_link", id)).status).toBe(409);
    expect((await change(await latest(), "revoke")).status).toBe(200);
    expect((await automatic(secret)).status).toBe(410);
  });
  it.each(["expired", "revoked"])("reissues %s agreements as separate drafts with no credentials, signatures or delivery", async status => {
    const doc = await sent();
    const a = await verify(token(0));
    await file(a);
    await sign(a);
    expect((await change(await latest(), "renew")).status).toBe(409);
    if (status === "revoked") await change(await latest(), "revoke");
    else advance(8 * day);
    const prior = await latest();
    state.send.mockClear();
    const copy = (await (await change(prior, "renew")).json()).contract as Contract;
    expect(copy).toMatchObject({ status: "draft", expiresAt: null, revision: 1, content: doc.content, sha256: doc.sha256,
      signers: people.map(p => ({ ...p, sentAt: null, signedAt: null, openedAt: null, failed: false })) });
    expect(copy.id).not.toBe(doc.id);
    expect(copy.signers[0].id).not.toBe(doc.signers[0].id);
    const pdf = await get("?file=original&id=" + copy.id);
    expect(digest(new Uint8Array(await pdf.arrayBuffer()))).toBe(doc.sha256);
    expect((await change(prior, "renew")).status).toBe(409);
    expect(state.send).not.toHaveBeenCalled();
    const saved = (await (await get()).json()).contracts.find((c: Contract) => c.id === doc.id);
    expect(saved.status).toBe(status);
    expect(saved.signers[0].signedAt).toBeTruthy();
  });
  it.each([undefined, false, true])("checks eligibility on each fresh signer before automatic reminders (opt-in %s)", async opted => {
    const doc = (await (await change(await create(), "send", undefined, opted)).json()).contract as Contract;
    const old = token(0);
    state.send.mockClear();
    advance(4 * day);
    for (const { id } of doc.signers) {
      await remindAutomatically(state.user, doc, id);
      await remindAutomatically(state.user, doc, id);
    }
    expect(state.send).toHaveBeenCalledTimes(opted ? 2 : 0);
    expect((await verify(old)).name).toBe(people[0].name);
  });
  it("sends a named decline and private optional message to the creator only", async () => {
    await sent();
    const a = await verify(token(0));
    state.send.mockClear();
    const decline = (reason: string) => post({ action: "decline", session: a.session, reason });
    expect((await decline("x".repeat(501))).status).toBe(400);
    expect((await decline("  Fel <datum>  ")).status).toBe(200);
    expect(state.send).toHaveBeenCalledOnce();
    expect(state.send.mock.calls[0][0]).toMatchObject({ to: "kajsa@stayonsite.se",
      subject: expect.stringContaining(people[0].name), text: expect.stringContaining("Fel <datum>"),
      html: expect.stringContaining("Fel &lt;datum&gt;") });
    expect((await latest()).events.at(-1)?.description).toContain("Fel <datum>");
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
