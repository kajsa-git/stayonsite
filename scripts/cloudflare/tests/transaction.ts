// Local, isolated workerd integration test. No production bindings or tables.
import { DurableObject } from "cloudflare:workers";
import { sql } from "drizzle-orm";
import { db } from "../../../src/lib/crm/db";
import { AsyncLocalStorage } from "node:async_hooks";

const context = new AsyncLocalStorage();
Object.defineProperty(globalThis, Symbol.for("__cloudflare-context__"), { get: () => context.getStore() });
export class DbTest extends DurableObject {
  async fetch() {
    return context.run({env:{CRM_STORAGE:this.ctx.storage}},async ()=>{
      await db.run(sql`CREATE TABLE IF NOT EXISTS sample (id INTEGER PRIMARY KEY, code TEXT UNIQUE)`);
      await db.run(sql`delete from sample`);
      let failed=false;
      try {
        await db.transaction(async tx=>{
          await tx.run(sql`insert into sample values (1,'test')`);
          const row = await tx.get(sql`select code from sample where id=1`);
          if (row.code !== "test") throw Error("Unexpected read");
          await tx.run(sql`insert into sample values (2,'test')`);
        });
      } catch (e) { failed=String(e.cause??e).includes("UNIQUE"); }
      if (!failed || (await db.all(sql`select * from sample`)).length) throw Error("Rollback failed");
      await db.transaction(async tx=>{
        const out=await tx.run(sql`insert into sample values(5,'test')`);
        if (out.rowsAffected!==1) throw Error("Mutation count");
        await tx.run(sql`insert into sample values(6,'other')`);
      });
      const ids=Array.from({length:250},(_,i)=>i);
      const rows=await db.all(sql`select * from sample where id in (${sql.join(ids.map(i=>sql`${i}`),sql`,`)})`);
      if (rows.length!==2) throw Error("Select failed");
      return Response.json({rollback:true,committed:rows.length,bindings:ids.length});
    });
  }
}
export default { fetch(request,env){return env.TEST.getByName("isolated").fetch(request)} };
