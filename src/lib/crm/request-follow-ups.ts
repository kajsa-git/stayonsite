import { and, eq, exists, gt, isNull, ne, or, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { nanoid } from "nanoid";
import { z } from "zod";
import type * as schema from "./schema";
import { requests, requestDayDismissals as dismissals, requestFollowUps as reminders } from "./schema";

type DB = LibSQLDatabase<typeof schema>;
type Writer = Pick<DB, "run" | "select" | "update" | "insert" | "delete">;
export type RequestFollowUp = typeof reminders.$inferSelect;

// Cloudflare versions deploy code independently of the SQLite journal. This
// additive DDL also supports an existing generation and old local snapshots.
// Do not cache readiness across transactions or Durable Object generations.
export async function ensureRequestFollowUps(db: Pick<DB, "run">) {
  await db.run(sql.raw(`CREATE TABLE IF NOT EXISTS crm_request_follow_ups (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
  follow_up_date TEXT NOT NULL,
  follow_up_time TEXT,
  follow_up_reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  revision TEXT NOT NULL
)`));
  await db.run(sql.raw(`CREATE TABLE IF NOT EXISTS crm_request_day_dismissals (
  request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  status_changed_at TEXT,
  revision TEXT NOT NULL
)`));
}

// Join after reminders. SQLite IS also matches two missing timestamps on
// older requests. A reopened project must not inherit its earlier dismissal.
export function activeDayDismissal() {
  return and(eq(dismissals.requestId, requests.id), eq(dismissals.status, requests.status),
    sql`${dismissals.statusChangedAt} IS ${requests.statusChangedAt}`, isNull(reminders.requestId));
}

export const dayDismissalInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("dismiss"), status: z.enum(["incoming", "matching"]) }).strict(),
  z.object({ action: z.literal("restore"), revision: z.string().min(1) }).strict(),
]);

export async function changeDayDismissal(db: DB, id: string, action: z.infer<typeof dayDismissalInput>) {
  await ensureRequestFollowUps(db);
  return db.transaction(async tx => {
    const [request] = await tx.select({
      companyId: requests.companyId, status: requests.status, statusChangedAt: requests.statusChangedAt,
      reminderId: reminders.requestId,
    }).from(requests).leftJoin(reminders, eq(reminders.requestId, requests.id)).where(eq(requests.id, id));
    if (!request) return { error: "Förfrågan saknas.", status: 404 } as const;
    const conflict = { error: "Uppgiften har ändrats. Ladda om och kontrollera förfrågan.", status: 409 } as const;
    const { companyId, status, statusChangedAt } = request;
    if (request.reminderId !== null || (status !== "incoming" && status !== "matching")) return conflict;

    if (action.action === "restore") {
      const [removed] = await tx.delete(dismissals).where(and(
        eq(dismissals.requestId, id), eq(dismissals.revision, action.revision),
        eq(dismissals.status, status), sql`${dismissals.statusChangedAt} IS ${statusChangedAt}`,
      )).returning();
      return removed ? { status: 200, companyId, dismissalRevision: null } as const : conflict;
    }

    if (action.status !== status) return conflict;
    const row = { requestId: id, status: action.status, statusChangedAt, revision: nanoid() };
    const [saved] = await tx.insert(dismissals).values(row).onConflictDoUpdate({
      target: dismissals.requestId,
      set: row,
      setWhere: or(ne(dismissals.status, status), sql`${dismissals.statusChangedAt} IS NOT ${statusChangedAt}`),
    }).returning();
    return saved ? { status: 200, companyId, dismissalRevision: saved.revision } as const : conflict;
  });
}

export const reminderInput = z.object({
  date: z.string().date(),
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullish(),
  reason: z.string().trim().min(1).max(500),
}).strict();
type Input = z.infer<typeof reminderInput>;

export async function getRequestFollowUp(db: Writer, requestId: string) {
  await ensureRequestFollowUps(db);
  const [row] = await db.select().from(reminders).where(eq(reminders.requestId, requestId));
  return row ?? null;
}

function record(requestId: string, input: Input, source: RequestFollowUp["source"] = "manual"): RequestFollowUp {
  return { requestId, followUpDate: input.date, followUpTime: input.time ?? null,
    followUpReason: input.reason, source, revision: nanoid() };
}

// Intake and qualification prompts are superseded by a sent proposal.
// A manually chosen time always wins, including a later one. Sending a
// second proposal never postpones an outstanding offer follow-up.
export async function remindRequest(db: Writer, requestId: string, input: Input,
  source: Exclude<RequestFollowUp["source"], "manual"> = "intake") {
  await ensureRequestFollowUps(db);
  const row = record(requestId, reminderInput.parse(input), source);
  const result = await db.insert(reminders).values(row).onConflictDoUpdate({
    target: reminders.requestId,
    set: row,
    setWhere: and(ne(reminders.source, "manual"), or(
      eq(reminders.source, "intake"),
      source === "offer" ? eq(reminders.source, "qualification") : undefined,
      gt(reminders.followUpDate, input.date),
    )),
  });
  // Some callers run outside a transaction. Never erase a later dismissal
  // if someone already removed this booking and dismissed the reopened task.
  await db.delete(dismissals).where(and(eq(dismissals.requestId, requestId),
    exists(db.select({ id: reminders.requestId }).from(reminders).where(eq(reminders.requestId, requestId)))));
  return result;
}

// Compare-and-swap is also used for undo, so another tab's edit always wins.
export async function changeRequestFollowUp(db: DB, id: string, next: Input | null, revision: string | null) {
  await ensureRequestFollowUps(db);
  return db.transaction(async tx => {
    const [request] = await tx.select({ companyId: requests.companyId, status: requests.status })
      .from(requests).where(eq(requests.id, id));
    if (!request) return { error: "Förfrågan saknas.", status: 404 } as const;
    if (next && ["lost", "archived"].includes(request.status)) {
      return { error: "Förfrågan är avslutad.", status: 409 } as const;
    }
    const match = and(eq(reminders.requestId, id), eq(reminders.revision, revision ?? ""));
    const row = next && record(id, reminderInput.parse(next));
    const [changed] = !row ? await tx.delete(reminders).where(match).returning()
      : revision ? await tx.update(reminders).set(row).where(match).returning()
      : await tx.insert(reminders).values(row).onConflictDoNothing().returning();
    if (!changed) return { error: "Återkomsten har ändrats. Kontrollera den nya tiden.", status: 409 } as const;
    await tx.delete(dismissals).where(eq(dismissals.requestId, id));
    return { reminder: row || null, companyId: request.companyId, status: 200 } as const;
  });
}
