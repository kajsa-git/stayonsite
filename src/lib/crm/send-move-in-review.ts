import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { GmailAuthError, GmailSendRejectedError, gmailSend } from "./gmail";
import type { DB } from "./mcp/shape";
import { MOVE_IN_REVIEW_KEY } from "./move-checklists";
import { hasReviewLink } from "./move-in-review";
import { reviewEmails } from "./move-in-review-contacts";
import { reviewStatuses } from "./move-in-review-status";
import { normalizePhoneE164 } from "./phone-links";
import { contacts, emails, moveInReviews, outboxMessages, requests } from "./schema";

const inputSchema = z.object({
  contactId: z.string().min(1),
  requestContactId: z.string().nullable(),
  channel: z.enum(["email", "sms"]),
  to: z.string().min(1),
  body: z.string().trim().min(1).max(1600).refine(hasReviewLink),
  subject: z.string().trim().max(150).regex(/^[^\r\n]*$/).optional(),
  retryOf: z.string().min(1).optional(),
}).strict().refine((value) => value.channel !== "email" || !!value.subject);

function failure(status: number, error: string) {
  return { ok: false, status, error } as const;
}

export async function sendMoveInReview(db: DB, requestId: string, userId: string, input: unknown, send = gmailSend) {
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return failure(400, "Kontrollera mottagare, meddelande, Google-länk och eventuellt mejlämne.");
  const { channel, contactId, requestContactId, to, body, subject, retryOf } = parsed.data;
  const messageId = nanoid();

  // Samma reservation för båda kanalerna. Håll aldrig en DB-transaktion
  // öppen under Gmail-anropet och låt aldrig en andra flik köa ett extra sms.
  const reservation = await db.transaction(async (tx) => {
    const previous = (await reviewStatuses(tx, [requestId])).get(requestId);
    if (previous && previous.status !== "failed" && !(previous.status === "uncertain" && previous.retryOf === retryOf)) {
      return failure(409, "Det finns redan ett utskick för inflyttningen. Kontrollera statusen i checklistan.");
    }
    // Samma avgränsning som i förhandsgranskningen. Ett gammalt kontakt-id
    // utan träff i företaget räknas som att uppdraget saknar kontakt.
    const [request] = await tx.select({ companyId: requests.companyId, contactId: contacts.id,
      status: requests.status, date: requests.startDate, done: requests.moveInDoneAt, checklist: requests.moveInChecklist,
    }).from(requests).leftJoin(contacts, and(eq(contacts.id, requests.contactId), eq(contacts.companyId, requests.companyId)))
      .where(eq(requests.id, requestId));
    if (!request) return failure(404, "Uppdraget hittades inte.");
    if (!["won", "invoiced"].includes(request.status) || !request.date || request.done || request.checklist?.includes(MOVE_IN_REVIEW_KEY)) {
      return failure(409, "Inflyttningen eller recensionspunkten är redan avslutad.");
    }
    const [contact] = await tx.select({ phone: contacts.phone, email: contacts.email }).from(contacts)
      .where(and(eq(contacts.companyId, request.companyId), eq(contacts.id, contactId)));
    const matches = contact && (channel === "email"
      ? reviewEmails(contact.email).includes(to) : normalizePhoneE164(contact.phone) === to);
    if (request.contactId !== requestContactId || !matches) {
      return failure(409, "Kontaktuppgifterna stämmer inte längre. Öppna meddelandet på nytt.");
    }

    const entry = { channel, messageId, createdAt: new Date().toISOString(),
      emailStatus: channel === "email" ? "sending" as const : null };
    await tx.insert(moveInReviews).values({ requestId, ...entry })
      .onConflictDoUpdate({ target: moveInReviews.requestId, set: entry });
    if (channel === "sms") {
      await tx.insert(outboxMessages).values({
        id: messageId, toPhone: to, body, contactId, source: `move_in_review:${requestId}`, status: "queued",
      });
    }
    return { ok: true, companyId: request.companyId } as const;
  }, { behavior: "immediate" });
  if (reservation.ok === false) return reservation;
  if (channel === "sms") return { ok: true, status: "queued" } as const;

  const from = process.env.CRM_FROM ?? "kajsa@stayonsite.se";
  const saveStatus = (emailStatus: "failed" | "uncertain" | "sent") => db.update(moveInReviews).set({ emailStatus })
    .where(and(eq(moveInReviews.requestId, requestId), eq(moveInReviews.messageId, messageId)));
  let result: Awaited<ReturnType<typeof send>>;
  try {
    result = await send(userId, { from: `Kajsa <${from}>`, to, subject: subject!, text: body });
  } catch (error) {
    if (error instanceof GmailAuthError || error instanceof GmailSendRejectedError) {
      await saveStatus("failed");
      return error instanceof GmailAuthError ? failure(403, error.message) : failure(502, "Gmail avvisade mejlet. Kontrollera uppgifterna.");
    }
    await saveStatus("uncertain");
    return failure(502, "Sändningen kunde inte bekräftas. Kontrollera Skickat i Gmail innan du försöker igen.");
  }

  // Ett loggningsfel efter lyckat Gmail-anrop får inte leda till ett nytt utskick.
  try {
    await saveStatus("sent");
    await db.insert(emails).values({
      id: messageId, companyId: reservation.companyId, contactId, requestId, direction: "out", authorId: userId,
      fromEmail: from, toEmail: to, subject: subject!, body, sentAt: new Date().toISOString(),
      gmailMessageId: result.messageId, gmailThreadId: result.threadId,
    }).onConflictDoNothing();
    return { ok: true, status: "sent", logged: true } as const;
  } catch {
    return { ok: true, status: "sent", logged: false } as const;
  }
}
