// Self-host the viewer, worker and fonts together. A private agreement never
// needs to be sent to a document service or rendered by a cross-origin frame.
import { cpSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const pkg = createRequire(import.meta.url).resolve("pdfjs-dist/package.json");
const source = dirname(pkg);
const target = join("public", "avtal-pdf", JSON.parse(readFileSync(pkg, "utf8")).version);
mkdirSync(target, { recursive: true });
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
  cpSync(join(source, "legacy/build", file), join(target, file));
}
for (const asset of ["LICENSE", "cmaps", "standard_fonts", "iccs", "wasm"]) {
  cpSync(join(source, asset), join(target, asset), { recursive: true });
}
