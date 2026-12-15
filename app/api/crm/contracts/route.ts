import { desc, eq } from "drizzle-orm";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { contractPrefill } from "@/lib/crm/contracts/prefill";
import { changeContract, saveDraft } from "@/lib/crm/contracts/admin";
import { archive } from "@/lib/crm/contracts/archive";
import { ContractError, handle, json, readJson } from "@/lib/crm/contracts/response";
import { contracts, ensureContracts } from "@/lib/crm/contracts/schema";
import { current, download, owned } from "@/lib/crm/contracts/store";

function route(request: Request) {
  return handle(request, async () => {
    const user = (await requireApprovedSession())?.user;
    if (!user?.id || !user.email) return json({ error: "Logga in i CRM." }, 401);
    const query = new URL(request.url).searchParams;
    if (request.method === "GET" && ["prefill", "ownerId", "contactId", "companyId", "propertyId", "planId", "properties", "q"].some(key => query.has(key))) {
      return json(await contractPrefill(query));
    }
    await ensureContracts(db);
    if (request.method === "GET") {
      const file = query.get("file");
      if (file || query.has("id")) {
        const id = query.get("id");
        if (id && file === "archive") return archive(db, await owned(db, user.id, id));
        if (!id || (file !== "original" && file !== "signed")) throw new ContractError(400, "Välj en fil.");
        return download(db, await owned(db, user.id, id), file);
      }
      const rows = await db.select({ doc: contracts.document }).from(contracts)
        .where(eq(contracts.creatorId, user.id)).orderBy(desc(contracts.createdAt));
      return json({
        contracts: rows.map(row => current(row.doc)),
        archiveUrl: user.email.toLowerCase() === "kajsa@stayonsite.se"
          ? "https://drive.google.com/drive/folders/1GpoQWfuQz0fH2t9OhgK2aKQ8CZUPmeP2" : undefined,
      });
    }
    if (request.method === "PATCH") return json(await changeContract(user.id, await readJson(request)));
    return json({ contract: await saveDraft(request, user.id, user.email) }, request.method === "POST" ? 201 : 200);
  });
}

export { route as GET, route as POST, route as PUT, route as PATCH };
