import { desc, eq } from "drizzle-orm";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { contacts, owners } from "@/lib/crm/schema";
import { changeContract, saveDraft } from "@/lib/crm/contracts/admin";
import { archive } from "@/lib/crm/contracts/archive";
import { ContractError, handle, json, readJson } from "@/lib/crm/contracts/response";
import { contracts, ensureContracts } from "@/lib/crm/contracts/schema";
import { current, download, owned } from "@/lib/crm/contracts/store";

async function prefill(ownerId: string | null, contactId: string | null) {
  if (ownerId && contactId) throw new ContractError(400, "Välj en kontakt i taget.");
  if (ownerId) {
    const [owner] = await db.select({
      name: owners.name, contact: owners.contactPerson, email: owners.email, type: owners.ownerType,
    }).from(owners).where(eq(owners.id, ownerId));
    if (owner) return json({ person: {
      name: owner.contact?.trim() || (owner.type === "foretag" ? "" : owner.name), email: owner.email ?? "",
    } });
  }
  if (contactId) {
    const [contact] = await db.select({ name: contacts.name, email: contacts.email })
      .from(contacts).where(eq(contacts.id, contactId));
    if (contact) return json({ person: { name: contact.name ?? "", email: contact.email ?? "" } });
  }
  throw new ContractError(404, "Kontakten hittades inte. Kontrollera mottagaren i CRM.");
}

function route(request: Request) {
  return handle(request, async () => {
    const user = (await requireApprovedSession())?.user;
    if (!user?.id || !user.email) return json({ error: "Logga in i CRM." }, 401);
    const query = new URL(request.url).searchParams;
    if (request.method === "GET" && (query.has("ownerId") || query.has("contactId"))) {
      return prefill(query.get("ownerId"), query.get("contactId"));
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
