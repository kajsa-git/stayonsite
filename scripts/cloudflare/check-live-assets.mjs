import { readdirSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const origin = "https://www.stayonsite.se";
// retain-static snapshots the fresh build here before merging older assets.
const chunks = ".open-next/previous-static/current/chunks";
function currentChunk(directory, pattern) {
  const files = readdirSync(chunks + directory).filter(name => pattern.test(name));
  if (files.length !== 1) throw new Error("Expected one current chunk in " + chunks + directory);
  return "/_next/static/chunks" + directory + "/" + files[0];
}
const runtime = currentChunk("", /^webpack-.*\.js$/);
const agenda = currentChunk("/app/crm/(protected)", /^page-.*\.js$/);

async function get(path, type) {
  const res = await fetch(origin + path, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!res.ok || !res.headers.get("content-type")?.includes(type)) {
    await res.body?.cancel();
    throw new Error(path + " returned " + res.status + " " + res.headers.get("content-type"));
  }
  const text = await res.text();
  if (!text.length) throw new Error(path + " is empty");
  return text;
}

async function verify() {
  const paths = new Set([agenda]);
  for (const route of ["/", "/for-foretag", "/lp/corporate-housing", "/lp/korttidsboende", "/lp/husagare"]) {
    const html = await get(route, "text/html");
    const matches = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:href|src)="(\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)];
    if (!matches.some(m => m[1].includes(".js")) || !matches.some(m => m[1].includes(".css"))) {
      throw new Error("Missing scripts or styles at " + route);
    }
    if (!matches.some(m => m[1].split("?")[0] === runtime)) {
      throw new Error("Old runtime at " + route + ", expected " + runtime);
    }
    for (const m of matches) paths.add(m[1]);
  }
  const files = [...paths];
  for (let i = 0; i < files.length; i += 4) {
    await Promise.all(files.slice(i, i + 4).map(p => get(p, p.split("?")[0].endsWith(".css") ? "text/css" : "javascript")));
  }
  console.log("Verified current runtime and Min dag asset", runtime, agenda);
  console.log("Verified " + files.length + " live resources on five pages");
}

for (let attempt = 1; ; attempt++) {
  try {
    await verify();
    break;
  } catch (error) {
    if (attempt === 12) throw error;
    console.warn(error.message);
    await delay(5000);
  }
}
