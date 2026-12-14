import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  decodePDFRawStream, PDFArray, PDFDocument, PDFHexString, PDFName, PDFRawStream, PDFString,
} from "pdf-lib";
import { signedPdf, validatePdf } from "./pdf";
import { acceptanceText, maxBytes, maxSigners, type Contract } from "./types";

async function original(pages = 1) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([421, 600]).drawText("Original " + i);
  return doc;
}

function complete(bytes: Uint8Array): Contract {
  const signedAt = "2026-12-14T05:10:27.345Z";
  return {
    id: "doc-123", title: "Hyresavtal Åmål", filename: "avtal.pdf",
    sha256: createHash("sha256").update(bytes).digest("hex"),
    language: "sv", message: "Internal message never printed", days: 14, revision: 1,
    createdAt: signedAt, expiresAt: null, status: "completed", completedAt: signedAt,
    signers: [{ name: "Åsa Sjö", email: "asa@example.org", id: "s1", sentAt: signedAt, openedAt: signedAt, signedAt, failed: false }],
    events: [],
  };
}

function contents(doc: PDFDocument, page: number) {
  const streams = doc.getPage(page).node.Contents() as PDFArray;
  return streams.asArray().map(ref => {
    const stream = doc.context.lookup(ref) as PDFRawStream;
    return Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1");
  }).join("");
}

function printed(stream: string) {
  return Array.from(stream.matchAll(/<([0-9A-F]+)> Tj/g), m => Buffer.from(m[1], "hex").toString("latin1")).join("\n");
}

describe("avtalsoriginal", () => {
  it.each([true, false])("läser vanliga PDF-filer med och utan objektströmmar (%s)", async useObjectStreams => {
    const doc = await original(2);
    await expect(validatePdf(await doc.save({ useObjectStreams }))).resolves.toBeUndefined();
  });

  it("avvisar tomma, trasiga, för stora och alltför långa PDF-filer", async () => {
    const bytes = await (await original()).save();
    const empty = await (await original(0)).save({ addDefaultPage: false });
    const tooMany = await (await original(101)).save();
    for (const bad of [empty, tooMany, new Uint8Array(maxBytes + 1), bytes.slice(0, -7), new TextEncoder().encode("%PDF-1.6\nstartxref\n0\n%%EOF")]) {
      await expect(validatePdf(bad)).rejects.toThrow("läsbar PDF");
    }
  });

  it("avvisar krypterad PDF", async () => {
    const doc = await original();
    doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: "Standard" }));
    await expect(validatePdf(await doc.save())).rejects.toThrow("lösenord");
  });

  it("avvisar PDF med skript, formulär, bilagor eller tidigare signaturer", async () => {
    const script = await original();
    script.addJavaScript("test", "void(0)");
    const form = await original();
    form.getForm().createTextField("name");
    const attachment = await original();
    await attachment.attach(Uint8Array.of(1, 2), "extra.dat");
    const signed = await original();
    signed.getPage(0).node.set(PDFName.of("Annots"), signed.context.obj([{ FT: "Sig" }]));
    const active = await original();
    active.getPage(0).node.set(PDFName.of("Annots"), active.context.obj([{ A: { S: "Launch" } }]));
    for (const bad of [script, form, attachment, signed, active]) {
      await expect(validatePdf(await bad.save())).rejects.toThrow("vanlig PDF");
    }
  });

  it("tillåter passiva webblänkar men avvisar aktiva adresser", async () => {
    const doc = await original();
    const link = (url: string) => doc.context.obj([{ Subtype: "Link", A: { S: "URI", URI: PDFString.of(url) } }]);
    doc.getPage(0).node.set(PDFName.of("Annots"), link("https://www.stayonsite.se/"));
    await expect(validatePdf(await doc.save())).resolves.toBeUndefined();
    doc.getPage(0).node.set(PDFName.of("Annots"), link("javascript:void(0)"));
    await expect(validatePdf(await doc.save())).rejects.toThrow("vanlig PDF");
  });
});

describe("signeringsintyg", () => {
  it.each(["sv", "en"] as const)("bevarar originalets sidor och lägger till intyg på %s", async language => {
    const bytes = await (await original(2)).save();
    const contract = { ...complete(bytes), language };
    const copy = await signedPdf(bytes, contract);
    const doc = await PDFDocument.load(copy);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getPage(0).getSize()).toEqual({ width: 421, height: 600 });
    expect(printed(contents(doc, 1))).toContain("Original 1");
    const text = printed(contents(doc, 2));
    for (const value of [
      language === "sv" ? "Signeringsintyg" : "Signing record", contract.title, contract.id, contract.sha256,
      contract.signers[0].name, contract.signers[0].email, "2026-12-14 05:10:27.345 UTC", acceptanceText(language),
    ]) expect(text).toContain(value);
    expect(text).not.toContain(contract.message);
    await expect(validatePdf(copy)).rejects.toThrow("tidigare underskrifter");
  });

  it("bevarar Unicode-namn även vid rad- och sidbrytning", async () => {
    const bytes = await (await original()).save();
    const contract = complete(bytes);
    contract.signers = Array.from({ length: maxSigners }, (_, i) => ({
      ...contract.signers[0], id: String(i), name: "Łukasz Łódź – Östen " + "界".repeat(75) + i,
      email: "a".repeat(56) + i + "@example.org",
    }));
    const doc = await PDFDocument.load(await signedPdf(bytes, contract));
    expect(doc.getPageCount()).toBeGreaterThan(2);
    const receipts = doc.getPages().slice(1).map((_, i) => contents(doc, i + 1)).join("");
    for (const signer of contract.signers) {
      expect(receipts).toContain("/ActualText " + PDFHexString.fromText(signer.name));
      expect(printed(receipts)).toContain(signer.email);
    }
    expect(printed(receipts)).not.toContain("\\u{141}");
    expect(printed(receipts)).toContain("\\u{754C}");
  });

  it("låter inte originalets beskärning eller rotation dölja signeringsintyget", async () => {
    const doc = await original();
    doc.catalog.Pages().set(PDFName.Rotate, doc.context.obj(90));
    doc.catalog.Pages().set(PDFName.CropBox, doc.context.obj([10, 10, 390, 590]));
    const bytes = await doc.save();
    const signed = await PDFDocument.load(await signedPdf(bytes, complete(bytes)));
    expect(signed.getPage(0).getRotation().angle).toBe(90);
    expect(signed.getPage(1).getRotation().angle).toBe(0);
    expect(signed.getPage(1).getCropBox()).toEqual({ x: 0, y: 0, width: 595, height: 842 });
  });

  it("skapar inget intyg för fel fil eller ofullständiga underskrifter", async () => {
    const bytes = await (await original()).save();
    const contract = complete(bytes);
    await expect(signedPdf(bytes, { ...contract, sha256: "wrong" })).rejects.toThrow("originalet");
    await expect(signedPdf(bytes, { ...contract, status: "pending" })).rejects.toThrow("ofullständigt");
    contract.signers[0].signedAt = null;
    await expect(signedPdf(bytes, contract)).rejects.toThrow("ofullständigt");
  });
});
