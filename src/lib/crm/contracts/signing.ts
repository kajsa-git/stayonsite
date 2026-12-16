import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, eq, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { codeMail, completedMail, origin, requireMailer, sendMail } from "./mail";
import { contractMail } from "./mail-text";
import { signedPdf } from "./pdf";
import { textPdf } from "./text-pdf";
import { ContractError, json } from "./response";
import { access, contracts, links, signatures } from "./schema";
import {
  conflict, current, day, digest, download, loadPdf, now, record, save, storePdf, type Row, type Writer,
} from "./store";
import { acceptanceText, type Contract, type Signer, type SigningView } from "./types";

const credential = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const inputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), token: credential, automatic: z.boolean().optional() }).strict(),
  z.object({ action: z.literal("verify"), token: credential, code: z.string().regex(/^\d{6}$/) }).strict(),
  z.object({ action: z.literal("file"), session: credential, file: z.enum(["original", "signed"]) }).strict(),
  z.object({ action: z.literal("decline"), session: credential, reason: z.string().trim().max(500).optional() }).strict(),
  z.object({
    action: z.literal("sign"), session: credential, name: z.string().trim().min(2).max(100),
    accepted: z.literal(true), sha256: z.string().regex(/^[a-f0-9]{64}$/),
  }).strict(),
]);
const minute = 60_000;
const invalid = () => new ContractError(410, "Länken är inte längre giltig. Kontakta Kajsa om du behöver en ny länk.",
  "This link is no longer valid. Contact Kajsa if you need a new link.");
const expiredSession = () => new ContractError(401, "Sessionen har gått ut. Öppna länken igen och begär en ny kod.",
  "Your session has expired. Reopen your link and request a new code.");
const wrongCode = () => new ContractError(400, "Koden är felaktig eller har gått ut. Kontrollera koden eller begär en ny.",
  "The code is incorrect or expired. Check your code or request a new one.");

function deadline(doc: Contract) {
  return doc.status === "completed" ? Date.parse(doc.completedAt!) + 30 * day : Date.parse(doc.expiresAt!);
}

async function resolveSigner(tx: Writer, secret: string, session: boolean) {
  const hash = digest(secret);
  let [link] = await tx.select().from(access).where(session ? eq(access.sessionHash, hash)
    : or(eq(access.linkHash, hash), eq(access.finalLinkHash, hash)));
  if (!link && !session) {
    const [alias] = await tx.select({ signerId: links.signerId }).from(links).where(eq(links.linkHash, hash));
    if (alias) [link] = await tx.select().from(access).where(eq(access.signerId, alias.signerId));
  }
  if (!link) throw session ? expiredSession() : invalid();
  const [row] = await tx.select().from(contracts).where(eq(contracts.id, link.contractId));
  if (!row) throw invalid();
  const doc = current(row.document);
  const signer = doc.signers.find(item => item.id === link.signerId);
  if ((!session && link.finalLinkHash === hash && doc.status !== "completed") || !signer || !["pending", "completed"].includes(doc.status) || !(deadline(doc) > Date.now())) throw invalid();
  if (session && (!link.verifiedAt || !link.sessionUntil || link.sessionUntil <= Date.now())) throw expiredSession();
  return { link, row, doc, signer };
}

function view(doc: Contract, signer: Signer, session: string, signedHash: string | null): SigningView {
  return {
    signedHash: doc.status === "completed" ? signedHash ?? undefined : undefined,
    session, title: doc.title, name: signer.name, language: doc.language, filename: doc.filename, sha256: doc.sha256,
    participants: doc.signers.filter(s => s.id !== signer.id).map(s => ({ name: s.name, signed: !!s.signedAt })),
    expiresAt: new Date(deadline(doc)).toISOString(), signed: !!signer.signedAt, completed: doc.status === "completed",
  };
}

function codeHash(linkHash: string, requestedAt: number, code: string) {
  return createHmac("sha256", process.env.AUTH_SECRET!)
    .update(`contract-code-v1:${linkHash}:${requestedAt}:${code}`).digest("hex");
}

function hasActiveCode(link: typeof access.$inferSelect, at: number) {
  return !!link.codeHash && !!link.requestedAt && link.attempts < 5 && at < link.requestedAt + 10 * minute;
}

function retryAfter(link: typeof access.$inferSelect, at: number) {
  const wait = Math.max(0, link.requestedAt ? link.requestedAt + minute - at : 0,
    link.windowStart && link.requests >= 6 ? link.windowStart + 60 * minute - at : 0);
  return Math.ceil(wait / 1000);
}

async function reserveCode(token: string, automatic: boolean) {
  // Only the first tab may replace the code for this link and timestamp.
  // A concurrent opening rechecks the winner's code and all link restrictions.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { signer, doc, link } = await resolveSigner(db, token, false);
    const issued = Date.now();
    if (issued >= deadline(doc)) throw invalid();
    const reset = !link.windowStart || issued - link.windowStart >= 60 * minute;
    const wait = retryAfter(link, issued);
    // Reopening a link must not extend a code's lifetime or reset failed attempts.
    if (automatic && hasActiveCode(link, issued)) return { retryAfter: wait };
    if (wait > 0 && automatic) return { cooldown: wait };
    if (wait > 0) break;
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const hash = codeHash(link.linkHash, issued, code);
    const [reserved] = await db.update(access).set({
      requestedAt: issued, codeHash: hash, attempts: 0,
      windowStart: reset ? issued : link.windowStart, requests: reset ? 1 : link.requests + 1,
    }).where(and(
      eq(access.linkHash, link.linkHash),
      link.requestedAt === null ? isNull(access.requestedAt) : eq(access.requestedAt, link.requestedAt),
    )).returning({ id: access.signerId });
    if (reserved) return { signer, language: doc.language, issued, hash, code };
  }
  throw new ContractError(429, "Vänta lite innan du begär en ny kod. Du kan få högst sex koder per timme.",
    "Please wait before requesting another code. You can receive up to six codes per hour.");
}

async function requestCode(token: string, automatic = false) {
  requireMailer();
  const result = await reserveCode(token, automatic);
  if ("cooldown" in result) {
    // No code can be used. The same wait applies to the invitation and final link.
    const response = json({
      error: "Vänta tills du kan begära en ny engångskod.", errorEn: "Wait before requesting a new one-time code.",
      needsNewCode: true, retryAfter: result.cooldown,
    }, 429);
    response.headers.set("Retry-After", String(result.cooldown));
    return response;
  }
  if ("retryAfter" in result) return json({ ok: true, reused: true, retryAfter: result.retryAfter });
  const { signer, language, issued, hash, code } = result;
  try {
    await sendMail(signer.email, codeMail(code, language), `code-${signer.id}-${issued}`, async () => {
      const { link } = await resolveSigner(db, token, false);
      if (link.signerId !== signer.id || link.requestedAt !== issued || link.codeHash !== hash ||
          Date.now() >= issued + 10 * minute) throw wrongCode();
    });
  } catch (error) {
    if (error instanceof ContractError) throw error;
    await db.update(access).set({ codeHash: null }).where(and(
      eq(access.signerId, signer.id), eq(access.requestedAt, issued), eq(access.codeHash, hash),
    ));
    throw new ContractError(503, "Koden kunde inte skickas. Försök igen om en minut.", "Could not send the code. Try again in a minute.");
  }
  return json(automatic ? { ok: true, reused: false, retryAfter: 60 } : { ok: true });
}

async function verify(token: string, code: string) {
  const result = await db.transaction(async tx => {
    const { link, doc, signer, row } = await resolveSigner(tx, token, false);
    if (!hasActiveCode(link, Date.now())) throw wrongCode();
    const where = and(eq(access.linkHash, link.linkHash), eq(access.codeHash, link.codeHash), eq(access.attempts, link.attempts));
    if (!timingSafeEqual(Buffer.from(link.codeHash), Buffer.from(codeHash(link.linkHash, link.requestedAt, code)))) {
      // Return instead of throwing so a failed attempt is not rolled back.
      await tx.update(access).set({ attempts: link.attempts + 1, codeHash: link.attempts >= 4 ? null : link.codeHash }).where(where);
      return null;
    }
    const session = randomBytes(32).toString("base64url");
    const [claimed] = await tx.update(access).set({
      codeHash: null, sessionHash: digest(session), sessionUntil: Date.now() + 20 * minute,
      verifiedAt: now(), viewedAt: null,
    }).where(where).returning({ id: access.signerId });
    if (!claimed) throw wrongCode();
    return { verified: view(doc, signer, session, row.signedHash), content: doc.content, format: doc.format };
  });
  if (!result) throw wrongCode();
  const { verified, content, format } = result;
  // Only serve a reading version that reproduces the exact bytes offered for
  // signature. Older templates or a changed renderer fall back to the PDF.
  if (content && !verified.completed) {
    try {
      const pdf = await textPdf(verified.title, content, verified.language, format);
      if (digest(pdf) === verified.sha256) {
        verified.readingText = content;
        if (format !== undefined) verified.format = format;
      }
    } catch { /* The immutable PDF remains available after its own integrity check. */ }
  }
  return json(verified);
}

function normalized(name: string) {
  return name.trim().replace(/\s+/g, " ").normalize("NFC").toLowerCase();
}

async function notify({ row, signer, reason }: { row: Row; signer: Signer; reason?: string }, finalLinks: Map<string, string>) {
  const doc = row.document;
  const recipients = doc.status === "completed"
    ? doc.signers.map(s => ({ email: s.email, id: s.id, mail: completedMail(doc, finalLinks.get(s.id)!, s, row.signedHash!) })) : [];
  if (!recipients.some(r => r.email === row.creatorEmail.toLowerCase())) {
    const summary = doc.status === "completed" ? "Alla har signerat"
      : doc.status === "declined" ? signer.name + " har avstått från att signera" : signer.name + " har signerat";
    const detail = doc.status === "pending"
      ? "Väntar på " + new Intl.ListFormat("sv").format(doc.signers.filter(s => !s.signedAt).map(s => s.name)) + "."
      : doc.status === "declined" ? "Signeringen är avslutad för alla." + (reason ? "\n\nMeddelande från " + signer.name + "\n" + reason : "")
      : "Du kan hämta det signerade avtalet i CRM.";
    recipients.push({
      email: row.creatorEmail, id: "creator", mail: contractMail({
        language: "sv", subject: `${summary} – ${doc.title}`, opening: `${summary}. ${detail}`,
        action: { label: "Se avtalet i CRM", url: `${origin}/crm/avtal?avtal=${doc.id}` },
        checksum: row.signedHash, reference: doc.id,
      }),
    });
  }
  const failures = await Promise.all(recipients.map(async recipient => {
    try {
      const key = doc.status === "pending" ? "partial-" + signer.id : `result-${doc.id}-${recipient.id}`;
      await sendMail(recipient.email, recipient.mail, key);
      return null;
    } catch { return recipient.email; }
  }));
  if (failures.some(Boolean)) {
    await db.transaction(async tx => {
      const [fresh] = await tx.select().from(contracts).where(eq(contracts.id, doc.id));
      for (const email of failures) if (email) record(fresh.document, "Beskedet kunde inte skickas till " + email);
      await save(tx, fresh);
    });
  }
}

export async function signingAction(input: unknown) {
  const data = inputSchema.parse(input);
  if (data.action === "request") return requestCode(data.token, data.automatic);
  if (data.action === "verify") return verify(data.token, data.code);
  const finalLinks = new Map<string, string>();
  const { response, notice } = await db.transaction(async tx => {
    const { link, row, doc, signer } = await resolveSigner(tx, data.session, true);
    if (data.action === "file") {
      const response = await download(tx, row, data.file);
      if (data.file === "original" && !link.viewedAt) {
        const viewedAt = now();
        await tx.update(access).set({ viewedAt }).where(eq(access.sessionHash, link.sessionHash!));
        if (!signer.signedAt && doc.status === "pending") {
          signer.firstOpenedAt ??= signer.openedAt ?? viewedAt;
          signer.openedAt = viewedAt;
          record(doc, `${signer.name} öppnade avtalet efter verifiering med mejlkod`);
          await save(tx, row);
        }
      }
      return { response, notice: null };
    }
    if (doc.status !== "pending" || signer.signedAt) throw conflict();
    if (data.action === "decline") {
      doc.status = "declined";
      record(doc, `${signer.name} avstod från att signera. Alla länkar är spärrade.`);
      if (data.reason) record(doc, `Meddelande från ${signer.name}\n${data.reason}`);
      await tx.delete(access).where(eq(access.contractId, doc.id));
      await save(tx, row);
      return { response: json({ ok: true }), notice: { row, signer, reason: data.reason } };
    }
    if (!link.viewedAt || doc.sha256 !== data.sha256) {
      throw new ContractError(409, "Öppna och läs den aktuella PDF-filen först.", "Open and read the current PDF first.");
    }
    if (normalized(signer.name) !== normalized(data.name)) {
      throw new ContractError(400, "Ange namnet som står i inbjudan.", "Enter the name shown on your invitation.");
    }
    const original = await loadPdf(tx, row, "original");
    signer.signedAt = now();
    await tx.insert(signatures).values({
      signerId: signer.id, contractId: doc.id, originalHash: doc.sha256, name: signer.name,
      email: signer.email, declaration: acceptanceText(doc.language),
      verifiedAt: link.verifiedAt!, viewedAt: link.viewedAt, signedAt: signer.signedAt,
    });
    record(doc, `${signer.name} signerade med mejlkod`);
    const complete = doc.signers.every(s => s.signedAt);
    if (complete) {
      doc.status = "completed";
      doc.completedAt = signer.signedAt;
      const copy = await signedPdf(original, doc);
      row.signedHash = digest(copy);
      await storePdf(tx, doc.id, "signed", copy);
      // The final message has its own personal link. Both links share one
      // OTP budget and the same read-only deadline, even after retries.
      for (const recipient of doc.signers) {
        const token = randomBytes(32).toString("base64url");
        await tx.update(access).set({ finalLinkHash: digest(token) })
          .where(and(eq(access.contractId, doc.id), eq(access.signerId, recipient.id)));
        finalLinks.set(recipient.id, token);
      }
      record(doc, "Alla har signerat. Kopia med signeringsintyg sparad.");
    }
    await save(tx, row);
    return { response: json(view(doc, signer, data.session, row.signedHash)), notice: { row, signer } };
  });
  // An email failure must never undo a signature or invite a second signature.
  if (notice) await notify(notice, finalLinks).catch(() => console.error("Contract notification status unavailable"));
  return response;
}
