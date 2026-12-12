// Run from the repository root with Node 24. Secrets and CRM rows stay outside
// the source tree. Only the schema and batch digests go into the import Worker.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { resolve, join } from "node:path";
const [file, folder, generation, endpoint] = process.argv.slice(2);
if (!folder || !file || !/^[a-z0-9-]+$/.test(generation || "") || resolve(folder).startsWith(process.cwd())) throw Error("Provide snapshot, private external directory and generation");
process.umask(0o077);
mkdirSync(folder, {recursive:true, mode:0o700});
const local = name => join(folder, name);
const sql = new DatabaseSync(file, {readOnly:true});
const rows = q => sql.prepare(q).all();
if (rows("pragma quick_check")[0].quick_check !== "ok" || rows("pragma foreign_key_check").length) throw Error("Invalid source");
const tables = rows("select name,sql from sqlite_master where type='table' and name not like 'sqlite_%' order by name");
const ordered = [];
while (ordered.length !== tables.length) {
  const next = tables.find(t => !ordered.includes(t) &&
    rows('pragma foreign_key_list("' + t.name + '")').every(f => ordered.some(p => p.name === f.table)));
  if (!next) throw Error("Unresolved foreign key dependency");
  ordered.push(next);
}
const schema = ordered.map(t=>t.sql);
const indexes = rows("select sql from sqlite_master where type='index' and sql is not null order by name").map(r=>r.sql);
indexes.push(readFileSync("drizzle/0056_property_images_by_property.sql","utf8"));
const batches = [];
const counts = {};
const digest = data => createHash("sha256").update(data).digest("hex");
function* data() {
  for (const {name} of ordered) {
    if (!/^[a-z_]+$/.test(name)) throw Error("Unexpected table");
    const q = sql.prepare('select rowid, * from "' + name + '" order by rowid');
    q.setReturnArrays(true);
    let list = [], bytes = 0;
    counts[name] = 0;
    const flush = () => {
      const body = JSON.stringify(list);
      batches.push({name, start:list[0][0], end:list.at(-1)[0], size:list.length, hash:digest(body)});
      list=[]; bytes=0;
      return body;
    };
    for (const row of q.iterate()) {
      if (row.some(v=>v instanceof Uint8Array || (typeof v==="number"&&!Number.isFinite(v)))) throw Error("Unsupported value");
      const size = Buffer.byteLength(JSON.stringify(row));
      if (list.length && (bytes+size > 1500000 || list.length >= 700)) yield flush();
      bytes += size; counts[name]++; list.push(row);
    }
    if (list.length) yield flush();
  }
}
const bundle = [...data()];
const manifest = {schema, indexes, batches, counts, generation};
const json = JSON.stringify(manifest);
const id = digest(json);
const root = JSON.parse(readFileSync("wrangler.jsonc","utf8"));
const config = {name:root.name,main:"../../scripts/cloudflare/import.mjs",compatibility_date:root.compatibility_date,
  compatibility_flags:root.compatibility_flags, durable_objects:root.durable_objects,migrations:root.migrations,
  workers_dev:true,preview_urls:false,observability:{enabled:false},vars:{CRM_GENERATION:generation}};
const manifestPath = ".wrangler/migrate/manifest.json";
if (!endpoint) {
  mkdirSync(".wrangler/migrate",{recursive:true});
  writeFileSync(manifestPath, json);
  writeFileSync(".wrangler/migrate/wrangler.json",JSON.stringify(config));
  writeFileSync(local("import-key.json"),JSON.stringify({MIGRATION_KEY:randomBytes(32).toString("hex")}),{flag:"wx",mode:0o600});
  console.log({tables:ordered.length,batches:batches.length,rows:Object.values(counts).reduce((a,b)=>a+b),id});
} else {
  if (readFileSync(manifestPath,"utf8") !== json) throw Error("Source changed");
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint) && endpoint !== "https://stayonsite.hus-hyr-ut-smart.workers.dev") throw Error("Refusing unknown destination");
  const key = JSON.parse(readFileSync(local("import-key.json"),"utf8")).MIGRATION_KEY;
  const post = async (step, body="") => {
    const resp = await fetch(endpoint + "/" + step, {method:"POST",body,redirect:"error",headers:{authorization:"Bearer "+key}});
    if (!resp.ok) throw Error("Step " + step + ", HTTP " + resp.status + " " + (await resp.text()).replace(/[^a-zA-Z0-9 _-]/g,"").slice(0,55));
    return resp.json();
  };
  const state = await post("begin");
  if (state.generation !== generation) throw Error("Target generation mismatch");
  for (let i=state.next; i<bundle.length; ++i) {
    const ack=await post(i,bundle[i]);
    if (ack.hash !== batches[i].hash) throw Error("Data mismatch at " + i);
    if (i%10===0) console.log(i+1,"/",bundle.length);
  }
  const check=await post("verify");
  if (!check.verified || JSON.stringify(check.counts) !== JSON.stringify(counts)) throw Error("Verification failed");
  writeFileSync(local("verification-"+(endpoint.startsWith("https:")?"cloud":"local")+".json"), JSON.stringify({...check,id}));
  console.log("Verified",batches.length,"batches",ordered.length,"tables",Object.values(counts).reduce((a,b)=>a+b),"rows");
}
