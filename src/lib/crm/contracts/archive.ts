import { eq } from "drizzle-orm";
import { strToU8, zipSync } from "fflate";
import { signatures } from "./schema";
import { conflict, digest, loadPdf, type Row, type Writer } from "./store";

// The archive is creator-only. Never include sign-in links, session material,
// email codes, CRM notes or other agreements in the export.
export async function archive(tx: Writer, row: Row) {
  const doc = row.document;
  if (doc.status !== "completed" || !doc.completedAt || !doc.signers.length || !row.signedHash) throw conflict();
  const proof = await tx.select().from(signatures).where(eq(signatures.contractId, doc.id));
  if (proof.length !== doc.signers.length) throw conflict();
  const history = [
    "StayOnSite   |   Signeringshistorik",
    doc.title, "Avtals-ID  " + doc.id, "Skapat av  " + row.creatorEmail,
    "Slutfört  " + doc.completedAt, "Samtliga tidpunkter anges i UTC.",
    "", "Kontrollsummor (SHA-256)",
    doc.sha256 + "  original.pdf", row.signedHash + "  signerat.pdf",
    "", "Underskrifter med personlig länk och engångskod via mejl",
    "Koden bekräftar tillgång till mejladressen. Identitet och firmateckningsrätt kontrolleras separat.",
  ];
  for (const signer of doc.signers) {
    const s = proof.find(p => p.signerId === signer.id);
    if (!s || s.email !== signer.email || s.name !== signer.name ||
      s.originalHash !== doc.sha256 || s.signedAt !== signer.signedAt) throw conflict();
    history.push("", s.name + " <" + s.email + ">", "Mejlkod verifierad  " + s.verifiedAt,
      "PDF hämtad i samma session  " + s.viewedAt, "Undertecknat  " + s.signedAt, s.declaration);
  }
  history.push("", "Händelser", ...doc.events.map(event => `${event.at}  ${event.description}`));
  // Use the completion time rather than the time of download so repeated
  // exports are identical. The full UTC timestamps are also in the history.
  const zip = zipSync({
    "original.pdf": await loadPdf(tx, row, "original"),
    "signerat.pdf": await loadPdf(tx, row, "signed"),
    "signeringshistorik.txt": new Uint8Array(strToU8(history.join("\r\n"))),
  }, { level: 0, mtime: new Date(doc.completedAt) });
  return new Response(new Uint8Array(zip), { headers: {
    "Content-Type": "application/zip",
    "X-Archive-SHA256": digest(zip),
    "X-Contract-Id": doc.id,
    "Content-Disposition": `attachment; filename="StayOnSite-${doc.id}.zip"`,
    "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow, noarchive",
    "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
  } });
}
