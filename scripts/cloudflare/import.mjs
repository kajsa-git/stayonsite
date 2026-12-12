// Staging-only entrypoint. Deployment is replaced by worker.mjs before go-live.
// No arbitrary SQL, no record reads, no updates to a completed database.
import { DurableObject } from "cloudflare:workers";
import { createHash, timingSafeEqual } from "node:crypto";
import manifest from "../../.wrangler/migrate/manifest.json" with { type: "json" };
const hash = data => createHash("sha256").update(data).digest("hex");
const denied = () => new Response(null, {status:404});
export default {
  async fetch(request, env) {
    const auth = request.headers.get("authorization") || "";
    if (!env.MIGRATION_KEY || !timingSafeEqual(Buffer.from(hash(auth)),Buffer.from(hash("Bearer "+env.MIGRATION_KEY))) ||
        request.method!=="POST" || manifest.generation!==env.CRM_GENERATION) return denied();
    const ns = env.LOCAL_SIM === "1" ? env.CRM : env.CRM.jurisdiction("eu");
    return ns.get(ns.idFromName(env.CRM_GENERATION)).fetch(request);
  }
};
export class StayOnSiteCRM extends DurableObject {
  async fetch(request) {
    const {sql,kv} = this.ctx.storage;
    const step = new URL(request.url).pathname.slice(1);
    const raw = await request.text();
    try {
      if (step === "begin" && kv.get("next") === undefined) {
        this.ctx.storage.transactionSync(()=>{
          if (sql.exec("select count(*) n from sqlite_master where type='table' and name like 'crm_%'").one().n) throw Error("Used");
          for (const create of manifest.schema) sql.exec(create);
          for (const create of manifest.indexes) sql.exec(create);
          kv.put("next",0);
        });
      }
      const next = kv.get("next");
      if (step==="begin") return Response.json({next,generation:manifest.generation});
      if (step==="verify" && next===manifest.batches.length) {
        const counts = {};
        for (const [table,expected] of Object.entries(manifest.counts)) {
          const n=sql.exec('select count(*) n from "' + table + '"').one().n;
          if (n!==expected) throw Error("Count mismatch");
          counts[table]=n;
        }
        if ([...sql.exec("pragma foreign_key_check")].length) throw Error("FK");
        kv.put("verified",true);
        return Response.json({verified:true,counts,generation:manifest.generation});
      }
      const batch = manifest.batches[next];
      if (!batch || step !== String(next) || hash(raw) !== batch.hash || kv.get("verified")) return denied();
      const values = JSON.parse(raw);
      this.ctx.storage.transactionSync(()=>{
        const table = '"' + batch.name + '"';
        const columns = [...sql.exec("pragma table_info("+table+")")].map(c=>'"'+c.name+'"');
        const insert = "insert into "+table+" (rowid,"+columns.join(",")+") values ("+values[0].map(()=>"?").join(",")+")";
        for (const row of values) sql.exec(insert,...row);
        const result = sql.exec("select rowid, * from "+table+" where rowid between ? and ? order by rowid",batch.start,batch.end);
        if (hash(JSON.stringify([...result.raw()])) !== batch.hash) throw Error("Readback mismatch");
        kv.put("next",next+1);
      });
      return Response.json({hash:batch.hash});
    } catch (error) {
      // Avoid exposing statement text or customer data.
      const message = String(error.message);
      const reason = ["Readback mismatch","Count mismatch","FK","Used","not authorized","syntax error","no such table","too many","SQLITE_CONSTRAINT","SQLITE_TOOBIG","SQLITE_ERROR"].find(s=>message.includes(s));
      return new Response(reason || "Import failed", {status:409});
    }
  }
}
