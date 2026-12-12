import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const keys = Object.entries(JSON.parse(readFileSync(process.argv[2],"utf8")))
  .filter(([k,v])=>v?.length >= 12 && /SECRET|TOKEN|_KEY$|ACCESS_KEY_ID/.test(k) && !k.startsWith("NEXT_PUBLIC_"));
function check(path) {
  for (const item of readdirSync(path, {withFileTypes:true})) {
    const file = join(path,item.name);
    if (item.isDirectory()) { check(file); continue; }
    if (!item.isFile()) throw Error("Unexpected output "+file);
    const data = readFileSync(file);
    for(const [key,value] of keys) if (data.includes(value)) throw Error("Remove "+key+" from "+file);
  }
}
check(".open-next/assets");
check(".wrangler/check");
console.log("Passed artifact secret scan");
