import { Blob, File } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { asc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { PDFDocument } from "pdf-lib";
import { expect, it, vi } from "vitest";
import * as schema from "../schema";
import type { TestDB } from "../test-db";
import { changeContract, saveDraft } from "./admin";
import { contracts, ensureContracts, files } from "./schema";
import { loadPdf, owned } from "./store";

const state = vi.hoisted(() => ({ db: null as unknown as TestDB }));
vi.mock("../db", () => ({ get db() { return state.db; } }));

it("initializes contracts on an existing database twice and preserves every part of an uploaded PDF", async () => {
  // Skip the migration journal: the deployed Worker adds these tables on first use.
  const dir = mkdtempSync(join(tmpdir(), "crm-contract-storage-"));
  const client = createClient({ url: "file:" + join(dir, "test.db") });
  const db = state.db = drizzle(client, { schema });
  try {
    await db.run(sql`CREATE TABLE existing_data (value TEXT)`);
    await db.run(sql`INSERT INTO existing_data VALUES ('preserved')`);
    const tables = () => db.all<{ name: string }>(sql`
      SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'crm_contract%' ORDER BY name
    `);
    expect(await tables()).toEqual([]);
    await ensureContracts(db);
    expect((await tables()).map(t => t.name)).toEqual([
      "crm_contract_access", "crm_contract_files", "crm_contract_links", "crm_contract_signatures", "crm_contracts",
    ]);

    const pdf = await PDFDocument.create();
    const page = pdf.addPage();
    page.drawText("Test agreement");
    // Uncompressed page content spans two full 192 KiB chunks and a partial one.
    const stream = pdf.context.stream("q Q\n".repeat(100_000));
    page.node.addContentStream(pdf.context.register(stream));
    const bytes = await pdf.save();
    const expected = createHash("sha256").update(bytes).digest("hex");

    // jsdom's Blob and File are incompatible with the Node multipart parser.
    vi.stubGlobal("Blob", Blob);
    vi.stubGlobal("File", File);
    const form = await new Response("title=Test&days=7&language=sv", {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }).formData();
    form.set("signers", JSON.stringify([{ name: "Test Person", email: "signer@example.org" }]));
    const blob = await new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf" } }).blob();
    form.set("file", blob, "agreement.pdf");
    const request = new Request("https://www.stayonsite.se/api/crm/contracts", { method: "POST", body: form });
    const draft = await saveDraft(request, "staff", "staff@example.org");
    expect(draft.sha256).toBe(expected);

    await ensureContracts(db);
    expect(await db.all(sql`SELECT value FROM existing_data`)).toEqual([{ value: "preserved" }]);
    const row = await owned(db, "staff", draft.id);
    const parts = await db.select({ part: files.part }).from(files).orderBy(asc(files.part));
    expect(parts.map(p => p.part)).toEqual([0, 1, 2]);
    const original = await loadPdf(db, row, "original");
    expect(createHash("sha256").update(original).digest("hex")).toBe(expected);
    expect((await PDFDocument.load(original)).getPageCount()).toBe(1);

    await db.update(contracts).set({ document: { ...draft, status: "revoked" } }).where(eq(contracts.id, draft.id));
    const result = await changeContract("staff", { action: "renew", id: draft.id, revision: draft.revision });
    const newRow = await owned(db, "staff", result.contract!.id);
    expect(newRow.document).toMatchObject({ status: "draft", filename: "agreement.pdf", sha256: expected });
    expect(newRow.document.signers[0].email).toBe(draft.signers[0].email);
    expect(createHash("sha256").update(await loadPdf(db, newRow, "original")).digest("hex")).toBe(expected);

    await db.delete(files).where(eq(files.part, 1));
    await expect(loadPdf(db, row, "original")).rejects.toMatchObject({ status: 409 });
  } finally {
    vi.unstubAllGlobals();
    client.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
