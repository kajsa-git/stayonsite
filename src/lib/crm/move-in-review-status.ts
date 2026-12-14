import { and, eq, inArray, sql } from "drizzle-orm";
import type { DB } from "./mcp/shape";
import { emails, moveInReviews, outboxMessages } from "./schema";

type Reader = Pick<DB, "run" | "select">;

// Cloudflare kan köra den nya koden mot en äldre SQLite-generation.
export async function ensureMoveInReviews(db: Pick<DB, "run">) {
  await db.run(sql`CREATE TABLE IF NOT EXISTS crm_move_in_reviews (
    request_id TEXT PRIMARY KEY NOT NULL REFERENCES crm_requests(id) ON DELETE CASCADE,
    channel TEXT NOT NULL,
    message_id TEXT NOT NULL,
    email_status TEXT,
    created_at TEXT NOT NULL
  )`);
}

export type ReviewStatus = {
  channel: "email" | "sms";
  status: "queued" | "sending" | "sent" | "failed" | "uncertain";
  to: string | null;
  retryOf?: string;
};

export async function reviewStatuses(db: Reader, requestIds: string[]) {
  const result = new Map<string, ReviewStatus>();
  if (!requestIds.length) return result;
  await ensureMoveInReviews(db);
  const rows = await db.select({
    review: moveInReviews, smsStatus: outboxMessages.status, phone: outboxMessages.toPhone, email: emails.toEmail,
  }).from(moveInReviews)
    .leftJoin(outboxMessages, and(eq(moveInReviews.channel, "sms"), eq(outboxMessages.id, moveInReviews.messageId)))
    .leftJoin(emails, and(eq(moveInReviews.channel, "email"), eq(emails.id, moveInReviews.messageId)))
    .where(inArray(moveInReviews.requestId, requestIds));
  for (const { review, smsStatus, phone, email } of rows) {
    if (review.channel === "sms") {
      const status = smsStatus === "sent" || smsStatus === "sending" || smsStatus === "queued" ? smsStatus : "failed";
      result.set(review.requestId, { channel: "sms", status, to: phone });
    } else {
      // Vid avbrott mellan Gmail och loggningen måste Skickat kontrolleras
      // innan man gör ett nytt försök. Ett upprepat POST får inte skicka igen.
      const stale = review.emailStatus === "sending" && Date.now() - Date.parse(review.createdAt) > 5 * 60_000;
      const status = stale ? "uncertain" : review.emailStatus ?? "uncertain";
      result.set(review.requestId, { channel: "email", status, to: email,
        ...(status === "uncertain" ? { retryOf: review.messageId } : {}) });
    }
  }
  return result;
}

export async function removeReviewRequests(db: Reader & Pick<DB, "delete" | "update">, ids: string[]) {
  await ensureMoveInReviews(db);
  const pending = db.select({ id: moveInReviews.messageId }).from(moveInReviews)
    .where(and(inArray(moveInReviews.requestId, ids), eq(moveInReviews.channel, "sms")));
  await db.update(outboxMessages).set({ status: "cancelled" })
    .where(and(eq(outboxMessages.status, "queued"), inArray(outboxMessages.id, pending)));
  await db.delete(moveInReviews).where(inArray(moveInReviews.requestId, ids));
}
