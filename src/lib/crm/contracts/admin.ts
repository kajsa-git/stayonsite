import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "../db";
import { invitation } from "./mail-text";
import { origin, requireMailer, sendMail } from "./mail";
import { validatePdf } from "./pdf";
import { textPdf } from "./text-pdf";
import { ContractError } from "./response";
import { access, contracts, files, links } from "./schema";
import { isReminderDue } from "./reminder-policy";
import { conflict, current, day, digest, loadPdf, now, owned, record, save, storePdf, type Row } from "./store";
import { hasUnfilledFields, maxBytes, maxSigners, type Contract, type FormatSpan, type Signer } from "./types";

const clean = (length: number) => z.string().trim().min(2).max(length)
  .refine(text => !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(text));
const person = z.object({
  name: clean(100).transform(value => value.normalize("NFC").replace(/\s+/g, " ")),
  email: z.string().trim().email().max(254).toLowerCase(),
}).strict();
const draft = z.object({
  title: clean(140),
  message: z.string().trim().max(1500),
  subject: z.string().trim().min(1).max(180).regex(/^[^\r\n]+$/).optional(),
  body: z.string().trim().min(1).max(3000).optional(),
  content: z.string().max(40_000).refine(s => !!s.trim()).optional(),
  days: z.coerce.number().int().min(1).max(30),
  language: z.enum(["sv", "en"]),
  party: z.enum(["landlord", "tenant"]).optional(),
  signers: z.array(person).min(1).max(maxSigners),
});
const id = z.string().min(1).max(64);
const revision = z.number().int().positive();
const command = z.object({
  id, revision, action: z.enum(["send", "remind", "revoke", "discard", "renew", "copy_link", "open_self"]),
  signerId: id.optional(), autoRemind: z.boolean().optional(),
}).strict();

export async function saveDraft(request: Request, creatorId: string, creatorEmail: string) {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data") ||
    Number(request.headers.get("content-length")) > maxBytes + 192 * 1024) {
    throw new ContractError(413, "Välj en PDF på högst 5 MB.");
  }
  const form = await request.formData();
  const editing = request.method === "PUT";
  const contractId = editing ? id.parse(form.get("id")) : nanoid();
  const version = editing ? revision.parse(Number(form.get("revision"))) : 1;
  // Multipart converts line feeds to CRLF. Restore the editor's UTF-16
  // offsets before checking length and formatting on new submissions only.
  const content = form.get("content");
  const { signers: people, ...details } = draft.parse({
    title: form.get("title"), days: form.get("days"), language: form.get("language"),
    subject: form.get("subject") ?? undefined, body: form.get("body") ?? undefined,
    content: typeof content === "string" ? content.replace(/\r\n?/g, "\n") : content ?? undefined,
    party: form.get("party") ?? undefined,
    message: form.get("message") ?? "", signers: JSON.parse(String(form.get("signers"))),
  });
  if (!!details.subject !== !!details.body) throw new ContractError(400, "Ange både ämne och mejltext.");
  if (new Set(people.map(p => p.email)).size !== people.length) {
    throw new ContractError(400, "Varje undertecknare behöver en egen mejladress.");
  }
  const signers: Signer[] = people.map(p => ({
    name: p.name, email: p.email, id: nanoid(), sentAt: null, openedAt: null, signedAt: null, failed: false,
  }));
  const file = form.get("file");
  const fields = form.getAll("format");
  let format: FormatSpan[] | undefined;
  if (fields.length) {
    const field = fields[0];
    if (!details.content || fields.length !== 1 || typeof field !== "string" || field.length > 65_536) {
      throw new ContractError(400, "Kontrollera formateringen av avtalstexten.");
    }
    const spans: unknown = JSON.parse(field);
    if (!Array.isArray(spans)) throw new ContractError(400, "Kontrollera formateringen av avtalstexten.");
    format = spans;
  }
  let upload: { bytes: Uint8Array; filename: string } | undefined;
  if (details.content) {
    if (file) throw new ContractError(400, "Välj antingen avtalstext eller PDF.");
    const filename = details.title.replace(/[\\/:*?"<>|]/g, "-") + ".pdf";
    try {
      const bytes = await textPdf(details.title, details.content, details.language, format);
      await validatePdf(bytes);
      upload = { bytes, filename };
    } catch (e) {
      throw new ContractError(400, e instanceof Error ? e.message : "PDF-filen kunde inte skapas.");
    }
  } else if (file || !editing) {
    if (!file || typeof file === "string" || !file.size || file.size > maxBytes || !/\.pdf$/i.test(file.name)) {
      throw new ContractError(400, "Välj en PDF på högst 5 MB.");
    }
    const basename = file.name.replace(/[\p{Cc}\p{Cf}\p{Cs}\\/]/gu, "").slice(0, -4);
    const filename = Array.from(basename).slice(0, 170).join("") + ".pdf";
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      await validatePdf(bytes);
    } catch (e) {
      throw new ContractError(400, e instanceof Error ? e.message : "PDF-filen kunde inte läsas.");
    }
    upload = { bytes, filename };
  }
  return db.transaction(async tx => {
    const row = editing ? await owned(tx, creatorId, contractId, version) : undefined;
    if (row && row.document.status !== "draft") throw conflict();
    if (row?.document.content && !upload) throw new ContractError(400, "Välj en PDF eller ange avtalstext.");
    const createdAt = row?.createdAt ?? now();
    const document: Contract = {
      id: contractId, title: details.title, language: details.language, message: details.message,
      days: details.days, content: details.content, format, subject: details.subject, body: details.body, party: details.party,
      createdAt, signers, revision: version,
      status: "draft", expiresAt: null, completedAt: null, events: row?.document.events ?? [],
      sha256: upload ? digest(upload.bytes) : row!.document.sha256,
      filename: upload?.filename ?? row!.document.filename,
    };
    record(document, editing ? "Utkast uppdaterat" : "Utkast sparat");
    if (row) {
      await save(tx, { ...row, document });
      if (upload) await tx.delete(files).where(eq(files.contractId, contractId));
    } else {
      await tx.insert(contracts).values({ id: contractId, creatorId, creatorEmail, createdAt, document, revision: version });
    }
    if (upload) await storePdf(tx, contractId, "original", upload.bytes);
    return document;
  });
}

export async function changeContract(creatorId: string, input: unknown) {
  return applyCommand(creatorId, command.parse(input), false);
}

// Only the scheduled job may load the latest version without an interactive
// review. Re-check eligibility inside the transaction that claims this signer.
export async function remindAutomatically(creatorId: string, contract: Contract, signerId: string): Promise<void> {
  const result = await applyCommand(creatorId, { action: "remind", id: contract.id, revision: contract.revision, signerId }, true);
  if (result.warning) throw new Error("Automatic reminder delivery not confirmed");
}

function signingUrl(doc: Contract, token: string) {
  return `${origin}/signera?lang=${doc.language}#${token}`;
}

async function applyCommand(creatorId: string, cmd: z.infer<typeof command>, automatic: boolean) {
  const reminder = cmd.action === "remind";
  const self = cmd.action === "open_self";
  const copyLink = cmd.action === "copy_link" || self;
  if ((reminder || copyLink) !== !!cmd.signerId || (cmd.action !== "send" && cmd.autoRemind !== undefined)) throw conflict();
  let urlForCopy: string | undefined;
  const jobs: { signer: Signer; token: string }[] = [];
  const contract = await db.transaction(async tx => {
    const row = await owned(tx, creatorId, cmd.id, automatic ? undefined : cmd.revision);
    const doc = row.document;
    if (cmd.action === "renew") {
      if (doc.status !== "expired" && doc.status !== "revoked") throw conflict();
      const bytes = await loadPdf(tx, row, "original");
      const createdAt = now();
      // Copy the exact original, never a signed PDF, credentials or audit data.
      const next: Contract = {
        id: nanoid(), title: doc.title, filename: doc.filename, sha256: doc.sha256,
        content: doc.content, format: doc.format, party: doc.party, language: doc.language,
        days: doc.days, message: doc.message, subject: doc.subject, body: doc.body,
        createdAt, revision: 1, status: "draft", expiresAt: null, completedAt: null, events: [],
        signers: doc.signers.map(({ name, email }) => ({
          name, email, id: nanoid(), failed: false, openedAt: null, signedAt: null, sentAt: null,
        })),
      };
      record(next, "Nytt utkast med samma original och mottagare");
      await tx.insert(contracts).values({ id: next.id, creatorId, creatorEmail: row.creatorEmail,
        createdAt, document: next, revision: 1 });
      await storePdf(tx, next.id, "original", bytes);
      record(doc, "Kopierat till ett nytt utkast för granskning");
      await save(tx, row);
      return next;
    }
    if (cmd.action === "discard") {
      if (doc.status !== "draft") throw conflict();
      await tx.delete(files).where(eq(files.contractId, row.id));
      const [removed] = await tx.delete(contracts).where(and(eq(contracts.id, row.id),
        eq(contracts.revision, row.revision))).returning({ id: contracts.id });
      if (!removed) throw conflict();
      return null;
    }
    if (cmd.action === "revoke") {
      if (doc.status !== "pending") throw conflict();
      doc.status = "revoked";
      await tx.delete(access).where(eq(access.contractId, row.id));
      record(doc, "Signeringen återkallad. Alla länkar är spärrade.");
      return save(tx, row);
    }
    const existing = reminder || copyLink;
    if (doc.status !== (existing ? "pending" : "draft")) throw conflict();
    if (hasUnfilledFields(doc)) throw new ContractError(409, "Fyll i eller ta bort tomma fält i utkastet först.");
    const targets = existing ? doc.signers.filter(s => s.id === cmd.signerId && !s.signedAt) : doc.signers;
    if (!targets.length) throw conflict();
    if (self && row.creatorEmail.toLowerCase() !== targets[0].email.toLowerCase()) throw conflict();
    if (automatic && !isReminderDue(doc, targets[0])) return doc;
    requireMailer();
    if (!existing) {
      await loadPdf(tx, row, "original");
      doc.autoRemind = cmd.autoRemind === true;
      doc.expiresAt = new Date(Date.now() + doc.days * day).toISOString();
      doc.status = "pending";
      record(doc, "Avtal och mottagare låsta för signering");
    }
    for (const signer of targets) {
      const token = randomBytes(32).toString("base64url");
      if (existing) {
        const [parent] = await tx.select({ id: access.signerId }).from(access)
          .where(and(eq(access.signerId, signer.id), eq(access.contractId, doc.id)));
        if (!parent) throw conflict();
        await tx.insert(links).values({ signerId: signer.id, linkHash: digest(token) });
        if (copyLink) {
          urlForCopy = signingUrl(doc, token);
          record(doc, (self ? "Egen signeringslänk skapad för " : "Personlig SMS-länk skapad för ") + signer.name);
          continue;
        }
      } else {
        await tx.insert(access).values({ signerId: signer.id, contractId: doc.id, linkHash: digest(token) });
      }
      if (automatic) signer.autoRemindedAt = now();
      // Suppress retries of superseded deliveries without invalidating the
      // recipient's prior invitation, code, session or opening history.
      signer.inviteRevision = row.revision + 1;
      signer.failed = true;
      signer.sentAt = null;
      jobs.push({ signer, token });
    }
    return save(tx, row);
  });
  if (!contract || !jobs.length) return { contract, signingUrl: urlForCopy };
  const deliveries = await Promise.all(jobs.map(async ({ signer, token }) => {
    const url = signingUrl(contract, token);
    const mail = invitation(contract, signer, url, reminder);
    try {
      await sendMail(signer.email, mail, `invite-${signer.id}-${contract.revision}`, async () => {
        const [live] = await db.select({ doc: contracts.document }).from(contracts)
          .innerJoin(access, eq(contracts.id, access.contractId))
          .where(and(eq(contracts.id, contract.id), eq(access.signerId, signer.id)));
        if (!live || current(live.doc).status !== "pending" ||
            !live.doc.signers.some(s => s.id === signer.id && !s.signedAt && s.inviteRevision === contract.revision)) throw conflict();
      });
      return { signer, sent: true };
    } catch {
      return { signer, sent: false };
    }
  }));
  const updated = await db.transaction(async tx => {
    const row: Row = await owned(tx, creatorId, cmd.id);
    if (row.document.status !== "pending") throw conflict();
    let applied = false;
    for (const { signer, sent } of deliveries) {
      const target = row.document.signers.find(s => s.id === signer.id);
      if (!target || target.signedAt || target.inviteRevision !== contract.revision) continue;
      applied = true;
      target.failed = !sent;
      if (sent) target.sentAt = now();
      const label = automatic ? "Automatisk påminnelse" : reminder ? "Påminnelse" : "Inbjudan";
      record(row.document, label + (sent ? " skickad till " : " kunde inte bekräftas till ") + target.email);
    }
    if (!applied) throw conflict();
    return save(tx, row);
  });
  return { contract: updated, warning: deliveries.some(d => !d.sent)
    ? "Alla utskick kunde inte bekräftas. Kontrollera mottagarna och skicka en ny länk vid behov." : undefined };
}
