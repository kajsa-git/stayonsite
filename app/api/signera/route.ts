import { db } from "@/lib/crm/db";
import { handle, readJson } from "@/lib/crm/contracts/response";
import { ensureContracts } from "@/lib/crm/contracts/schema";
import { signingAction } from "@/lib/crm/contracts/signing";

export function POST(request: Request) {
  return handle(request, async () => {
    const input = await readJson(request);
    await ensureContracts(db);
    return signingAction(input);
  });
}
