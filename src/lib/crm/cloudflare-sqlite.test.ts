import { expect, it } from "vitest";
import { bind, sqliteClient, type Storage } from "./cloudflare-sqlite";
it("packs long parameter lists and leaves SQL literals and comments alone", () => {
  const values = Array.from({length:101},(_,i)=>i===0?null:i===1?"test' ?)":i);
  const statement = "select '?' as \"?\" where id in ("+values.map(()=>"?").join(",")+") /*?*/";
  const packed=bind(statement,values);
  expect(packed.sql).toContain("select '?' as \"?\"");
  expect(packed.sql).toContain("json_extract(?1, '$[100]')");
  expect(packed.sql).not.toContain("test'");
  expect(JSON.parse(packed.args[0] as string)).toEqual(values);
  expect(()=>bind("select ?",values)).toThrow();
});
it("retains duplicate column positions in joins while exposing named keys",async()=>{
  const storage = {sql:{exec:()=>({columnNames:["id","id","text"],raw:()=>[[1,2,"å"]],rowsWritten:0})}} as unknown as Storage;
  const { rows }=await sqliteClient(storage).execute("select 1");
  expect(Array.prototype.slice.call(rows[0])).toEqual([1,2,"å"]);
  expect({...rows[0]}).toEqual({id:1,text:"å"});
});
