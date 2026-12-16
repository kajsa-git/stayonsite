import type { Contract, Signer } from "./types";

const day = 86_400_000;
const stockholm = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit",
});

// Compare local dates, not hours. A Swedish calendar day can be 23 or 25 hours.
export function daysToDeadline(doc: Pick<Contract, "expiresAt">, at = Date.now()): number | null {
  const end = Date.parse(doc.expiresAt ?? "");
  if (!Number.isFinite(end)) return null;
  return (Date.parse(stockholm.format(end)) - Date.parse(stockholm.format(at))) / day;
}

export function isReminderDue(doc: Contract, signer: Signer): boolean {
  const now = Date.now();
  const days = daysToDeadline(doc, now);
  return doc.autoRemind === true && doc.status === "pending" && doc.days > 3 &&
    !signer.signedAt && !signer.failed && !signer.autoRemindedAt &&
    !!signer.sentAt && Date.parse(signer.sentAt) <= now - day && (days === 3 || days === 2);
}
