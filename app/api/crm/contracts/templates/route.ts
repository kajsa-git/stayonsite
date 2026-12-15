import { requireApprovedSession } from "@/lib/crm/auth";
import { handle, json } from "@/lib/crm/contracts/response";
import { leases } from "@/lib/crm/contracts/lease-templates";

export async function GET(request: Request) {
  return handle(request, async () => {
    const user = (await requireApprovedSession())?.user;
    if (!user?.id || !user.email) return json({ error: "Logga in i CRM." }, 401);
    return json(leases);
  });
}
