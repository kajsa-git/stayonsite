import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createTestDb, type TestDB } from "../test-db";
import { access, contracts, ensureContracts, links } from "./schema";
import { day, owned } from "./store";
import type { Contract, Signer } from "./types";
import { daysToDeadline, isReminderDue } from "./reminder-policy";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB, send: vi.fn() }));
vi.mock("../db", () => ({ get db() { return state.db; } }));
vi.mock("resend", () => ({ Resend: class { emails = { send: state.send }; } }));

import { runContractReminders } from "./reminders";
import { GET } from "../../../../app/api/cron/contract-reminders/route";

const creatorId = "author";
const creatorEmail = "author@example.test";
const sentAt = "2026-03-17T17:25:00.000Z";
const person: Signer = { id: "p1", name: "Anna A", email: "anna@example.test", sentAt, failed: false, openedAt: null, signedAt: null };
const doc: Contract = {
  id: "a1", title: "Testavtal <b>test</b>", language: "sv", days: 14, revision: 1, signers: [person], events: [],
  message: "", filename: "test.pdf", sha256: "", status: "pending", autoRemind: true,
  createdAt: sentAt, expiresAt: "2026-03-31T17:25:00.000Z", completedAt: null,
};
const start = Date.parse("2026-03-28T07:00:00Z");
let at = start;
let cleanup: () => void;

beforeEach(async () => {
  ({ db: state.db, cleanup } = await createTestDb("contract-reminders"));
  await ensureContracts(state.db);
  state.send.mockReset().mockResolvedValue({ data: { id: "mocked" } });
  vi.stubEnv("AUTH_SECRET", "test-secret");
  vi.stubEnv("RESEND_FROM", "qa@example.test");
  vi.stubEnv("RESEND_API_KEY", "fake");
  vi.stubEnv("CRON_SECRET", "cron-test");
  at = start;
  vi.spyOn(Date, "now").mockImplementation(() => at);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  cleanup();
});

async function insert(document: Contract) {
  await state.db.insert(contracts).values({
    id: document.id, creatorId, creatorEmail, document, revision: document.revision, createdAt: sentAt,
  });
  for (const signer of document.signers) {
    await state.db.insert(access).values({ contractId: document.id, signerId: signer.id, linkHash: "original-" + signer.id });
  }
}

it("sends once per eligible signer across revisions and keeps the original links", async () => {
  await insert({ ...doc, signers: [
    { ...person, openedAt: sentAt },
    { ...person, id: "p2", name: "Bo B", email: "bo@example.test" },
    { ...person, id: "p3", email: "signed@example.test", signedAt: sentAt },
    { ...person, id: "p4", email: "manual@example.test", sentAt: new Date(start - 60_000).toISOString() },
    { ...person, id: "p5", email: "undelivered@example.test", failed: true },
    { ...person, id: "p6", email: "unknown@example.test", sentAt: null },
  ] });
  expect(await runContractReminders()).toEqual({ reminders: 2, notices: 0, errors: 0 });
  expect(state.send.mock.calls.map(([mail]) => mail.to)).toEqual([person.email, "bo@example.test"]);
  expect(state.send.mock.calls[0][0].html).toContain("Avtalet väntar på din underskrift");
  expect((await owned(state.db, creatorId, doc.id)).document.signers[0]).toMatchObject({
    autoRemindedAt: expect.any(String), openedAt: sentAt,
  });
  expect(await state.db.select().from(access)).toContainEqual(expect.objectContaining({ linkHash: "original-p1" }));
  expect(await state.db.select().from(links)).toHaveLength(2);
  expect(await runContractReminders()).toEqual({ reminders: 0, notices: 0, errors: 0 });
  expect(state.send).toHaveBeenCalledTimes(2);
});

it("reports an unconfirmed dispatch and does not issue another link on the next run", async () => {
  await insert(doc);
  state.send.mockRejectedValueOnce(new Error("network"));
  expect(await runContractReminders()).toEqual({ reminders: 0, notices: 0, errors: 1 });
  at += day;
  expect((await runContractReminders()).reminders).toBe(0);
  expect(state.send).toHaveBeenCalledTimes(1);
  expect((await owned(state.db, creatorId, doc.id)).document.signers[0]).toMatchObject({
    failed: true, autoRemindedAt: expect.any(String),
  });
});

it("uses Swedish dates through DST and allows a second-day catch-up after 24 hours", async () => {
  expect(daysToDeadline(doc)).toBe(3);
  expect(daysToDeadline(doc, Date.parse("2026-03-29T22:30:00Z"))).toBe(1);
  expect(daysToDeadline(doc, Date.parse("2026-03-28T23:30:00Z"))).toBe(2);
  expect(daysToDeadline({ expiresAt: null })).toBeNull();
  const recent = { ...person, sentAt: "2026-03-27T17:25:00.000Z" };
  await insert({ ...doc, days: 4, signers: [recent] });
  expect((await runContractReminders()).reminders).toBe(0);
  at += day;
  expect((await runContractReminders()).reminders).toBe(1);
  expect((await runContractReminders()).reminders).toBe(0);
  expect(isReminderDue({ ...doc, days: 3 }, person)).toBe(false);
  expect(isReminderDue({ ...doc, days: 4 }, { ...person, autoRemindedAt: sentAt })).toBe(false);
  expect(state.send).toHaveBeenCalledTimes(1);
});

it("never processes legacy, opted-out, closed or fully signed contracts", async () => {
  const cases: Partial<Contract>[] = [
    { autoRemind: undefined }, { autoRemind: false }, { status: "draft" }, { status: "completed" },
    { status: "revoked" }, { status: "declined" }, { signers: [{ ...person, signedAt: sentAt }] },
  ];
  for (const [i, changes] of cases.entries()) {
    await insert({ ...doc, ...changes, id: "a" + i, signers: [{ ...(changes.signers?.[0] ?? person), id: "s" + i }] });
  }
  for (const offset of [0, 1, 2, 4]) {
    at = start + offset * day;
    expect(await runContractReminders()).toEqual({ reminders: 0, notices: 0, errors: 0 });
  }
  expect(state.send).not.toHaveBeenCalled();
});

it("notifies only the creator once before and once after expiry", async () => {
  await insert(doc);
  state.send.mockImplementationOnce(async () => {
    // A second worker enters after the reservation, before the provider replies.
    expect(await runContractReminders()).toEqual({ reminders: 0, notices: 0, errors: 0 });
    return { data: { id: "mocked" } };
  });
  for (const offset of [2, 4]) {
    at = start + offset * day;
    expect(await runContractReminders()).toEqual({ reminders: 0, notices: 1, errors: 0 });
    expect((await runContractReminders()).notices).toBe(0);
  }
  expect(state.send).toHaveBeenCalledTimes(2);
  expect(state.send.mock.calls[0][0].subject).toContain("i morgon");
  expect(state.send.mock.calls[1][0].subject).toContain("gått ut");
  for (const [mail] of state.send.mock.calls) {
    expect(mail.to).toBe(creatorEmail);
    expect(mail.html).toContain("&lt;b&gt;test&lt;/b&gt;");
    expect(mail.text).toContain("/crm/avtal?avtal=a1");
    expect(mail.text).not.toContain("/signera");
  }
  expect((await owned(state.db, creatorId, doc.id)).document).toMatchObject({
    expiryNoticeAt: expect.any(String), expiredNoticeAt: expect.any(String),
  });
});

it("skips a one-day warning on a one-day contract and retries failed expiry notices under the same key", async () => {
  await insert({ ...doc, days: 1, language: "en" });
  at += 2 * day;
  expect((await runContractReminders()).notices).toBe(0);
  at += 2 * day;
  state.send.mockRejectedValueOnce(new Error("network"));
  expect((await runContractReminders()).errors).toBe(1);
  expect((await runContractReminders()).notices).toBe(1);
  expect((await runContractReminders()).notices).toBe(0);
  expect(state.send.mock.calls[0][1].idempotencyKey).toBe(state.send.mock.calls[1][1].idempotencyKey);
  expect(state.send.mock.calls[1][0].subject).toContain("Signing deadline passed");
});

it("requires a configured scheduler secret and returns only aggregate counts", async () => {
  const request = (token: string) => new Request("https://example.test/api/cron/contract-reminders", {
    headers: { authorization: "Bearer " + token },
  });
  await insert(doc);
  expect((await GET(request("wrong"))).status).toBe(401);
  vi.stubEnv("CRON_SECRET", "");
  expect((await GET(request(""))).status).toBe(401);
  expect(state.send).not.toHaveBeenCalled();
  vi.stubEnv("CRON_SECRET", "cron-test");
  expect(await (await GET(request("cron-test"))).json()).toEqual({ reminders: 1, notices: 0, errors: 0 });
});
