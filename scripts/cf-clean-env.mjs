// OpenNext serializes local .env files as a fallback. Only Cloudflare secrets
// may supply runtime credentials. NEXT_PUBLIC_* values are inlined at build time.
import { writeFileSync, statSync } from "node:fs";
const file = ".open-next/cloudflare/next-env.mjs";
statSync(file);
writeFileSync(file, "export const development = {}, production = {}, test = {};\n");
