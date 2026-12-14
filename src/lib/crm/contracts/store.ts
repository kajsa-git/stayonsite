import { createHash } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import type { db } from "../db";
import { ContractError, pdfResponse } from "./response";
import { contracts, files } from "./schema";
import type { Contract } from "./types";

export type Writer = Pick<typeof db, "run" | "select" | "update" | "insert" | "delete">;
export type Row = typeof contracts.$inferSelect;
export type FileKind = "original" | "signed";
export const day = 86_400_000;
export const digest = (input: Uint8Array | string) => createHash("sha256").update(input).digest("hex");
export const now = () => new Date().toISOString();
export const conflict = () => new ContractError(409, "Avtalet har ändrats. Ladda om och kontrollera status.", "The agreement has changed. Please reopen your link.");

export function current(doc: Contract): Contract {
  if (doc.status === "pending" && Date.parse(doc.expiresAt!) <= Date.now()) return { ...doc, status: "expired" };
  return doc;
}

export async function owned(tx: Writer, creatorId: string, id: string, revision?: number) {
  const [row] = await tx.select().from(contracts).where(and(eq(contracts.id, id), eq(contracts.creatorId, creatorId)));
  if (!row) throw new ContractError(404, "Avtalet hittades inte.");
  if (revision !== undefined && revision !== row.revision) throw conflict();
  row.document = current(row.document);
  return row;
}

export function record(doc: Contract, description: string) {
  doc.events.push({ at: now(), description });
}

export async function save(tx: Writer, row: Row) {
  const revision = row.revision + 1;
  row.document.revision = revision;
  const [changed] = await tx.update(contracts).set({
    document: row.document, signedHash: row.signedHash, revision,
  }).where(and(eq(contracts.id, row.id), eq(contracts.revision, row.revision))).returning({ id: contracts.id });
  if (!changed) throw conflict();
  row.revision = revision;
  return row.document;
}

// Keep the original and the final copy private in the CRM database. Small TEXT
// chunks fit both Durable Object SQLite row limits and the CRM snapshot format.
export async function storePdf(tx: Writer, contractId: string, kind: FileKind, bytes: Uint8Array) {
  const chunkSize = 192 * 1024;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    await tx.insert(files).values({
      contractId, kind, part: offset / chunkSize,
      content: Buffer.from(bytes.subarray(offset, offset + chunkSize)).toString("base64"),
    });
  }
}

export async function loadPdf(tx: Writer, row: Row, kind: FileKind) {
  if (kind === "signed" && row.document.status !== "completed") throw conflict();
  const data = await tx.select({ content: files.content }).from(files)
    .where(and(eq(files.contractId, row.id), eq(files.kind, kind))).orderBy(asc(files.part));
  const chunks = data.map(item => Buffer.from(item.content, "base64"));
  const bytes = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0));
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (digest(bytes) !== (kind === "signed" ? row.signedHash : row.document.sha256)) {
    throw new ContractError(409, "Kunde inte kontrollera filens innehåll. Kontakta StayOnSite.", "File integrity check failed. Please contact StayOnSite.");
  }
  return bytes;
}

export async function download(tx: Writer, row: Row, kind: FileKind) {
  const name = row.document.filename;
  return pdfResponse(await loadPdf(tx, row, kind), kind === "signed"
    ? name.replace(/\.pdf$/i, row.document.language === "sv" ? "-signerat.pdf" : "-signed.pdf") : name);
}
