import { sql } from "drizzle-orm";
import { db } from "../db";
import { remindAutomatically } from "./admin";
import { origin, sendMail } from "./mail";
import { contractMail, swedishTime } from "./mail-text";
import { daysToDeadline, isReminderDue } from "./reminder-policy";
import { contracts, ensureContracts } from "./schema";
import { conflict, day, now, owned, save, type Row } from "./store";
import type { Contract } from "./types";

type Notice = "expiryNoticeAt" | "expiredNoticeAt";

function dueNotice(doc: Contract): Notice | null {
  if (doc.autoRemind !== true || !doc.expiresAt || !doc.signers.some(s => !s.signedAt)) return null;
  if (doc.status === "pending" && doc.days > 1 && daysToDeadline(doc) === 1) return "expiryNoticeAt";
  const elapsed = Date.now() - Date.parse(doc.expiresAt);
  if (doc.status === "expired" && elapsed >= 0 && elapsed < 2 * day) return "expiredNoticeAt";
  return null;
}

function creatorMail(doc: Contract, notice: Notice) {
  const sv = doc.language === "sv";
  const expired = notice === "expiredNoticeAt";
  const subject = expired
    ? sv ? "Signeringstiden har gått ut" : "Signing deadline passed"
    : sv ? "Sista dagen för signering är i morgon" : "Signing deadline tomorrow";
  return contractMail({
    language: doc.language,
    subject: `${subject} – ${doc.title}`,
    opening: expired
      ? sv ? `Signeringstiden för ”${doc.title}” gick ut innan alla hann skriva under.`
        : `The signing deadline for “${doc.title}” passed before everyone signed.`
      : sv ? `Det saknas fortfarande underskrifter för ”${doc.title}”.`
        : `“${doc.title}” is still waiting for signatures.`,
    action: {
      url: `${origin}/crm/avtal?avtal=${encodeURIComponent(doc.id)}`,
      label: sv ? "Visa avtalet i CRM" : "View agreement in CRM",
    },
    deadline: (sv ? "Sista tid för signering " : "Signing deadline ") + swedishTime(doc.language, Date.parse(doc.expiresAt!)),
    reference: doc.id,
  });
}

async function notifyCreator(row: Row, notice: Notice) {
  // Reserve on the current revision before sending. Overlapping cron runs must
  // not both dispatch. The provider key stays the same on every retry.
  const at = now();
  const reserved = await db.transaction(async tx => {
    const fresh = await owned(tx, row.creatorId, row.id);
    if (dueNotice(fresh.document) !== notice || fresh.document[notice]) return null;
    fresh.document[notice] = at;
    return save(tx, fresh);
  });
  if (!reserved) return false;
  try {
    await sendMail(row.creatorEmail, creatorMail(reserved, notice), `contract-${row.id}-${notice}`, async () => {
      const fresh = await owned(db, row.creatorId, row.id);
      if (fresh.document[notice] !== at || dueNotice(fresh.document) !== notice) throw conflict();
    });
    return true;
  } catch (error) {
    await db.transaction(async tx => {
      const fresh = await owned(tx, row.creatorId, row.id);
      if (fresh.document[notice] !== at) return;
      delete fresh.document[notice];
      await save(tx, fresh);
    });
    throw error;
  }
}

export async function runContractReminders() {
  await ensureContracts(db);
  const summary = { reminders: 0, notices: 0, errors: 0 };
  // Only a new, explicitly opted-in send has this flag. Existing documents
  // without it must never enter the queue. Dates are stored as UTC ISO strings.
  const time = Date.now();
  const candidates = await db.select({ id: contracts.id, creatorId: contracts.creatorId }).from(contracts).where(sql`
    json_extract(${contracts.document}, '$.autoRemind') = 1
    AND json_extract(${contracts.document}, '$.status') IN ('pending', 'expired')
    AND json_extract(${contracts.document}, '$.expiresAt') BETWEEN
      ${new Date(time - 2 * day).toISOString()} AND ${new Date(time + 5 * day).toISOString()}
  `);
  for (const { creatorId, id } of candidates) {
    try {
      const row = await owned(db, creatorId, id);
      const notice = dueNotice(row.document);
      if (notice && !row.document[notice] && await notifyCreator(row, notice)) summary.notices++;
      const targets = row.document.signers.filter(s => isReminderDue(row.document, s));
      for (const target of targets) {
        try {
          // A previous recipient's dispatch may already have advanced the revision.
          const { document } = await owned(db, creatorId, id);
          const signer = document.signers.find(s => s.id === target.id);
          if (!signer || !isReminderDue(document, signer)) continue;
          await remindAutomatically(creatorId, document, signer.id);
          summary.reminders++;
        } catch { summary.errors++; }
      }
    } catch { summary.errors++; }
  }
  return summary;
}
