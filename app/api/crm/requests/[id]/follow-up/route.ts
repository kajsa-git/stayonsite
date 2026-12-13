import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { changeRequestFollowUp, getRequestFollowUp, reminderInput } from "@/lib/crm/request-follow-ups";
import { z } from "zod";

type Context = { params: Promise<{ id: string }> };
const input = z.object({ reminder: reminderInput.nullable(), revision: z.string().min(1).nullable() }).strict();

export async function GET(_: Request, { params }: Context) {
  if (!await requireApprovedSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  return Response.json({ reminder: await getRequestFollowUp(db, id) });
}

export async function PATCH(req: Request, { params }: Context) {
  if (!await requireApprovedSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Kontrollera datum, tid och skäl." }, { status: 400 });
  const result = await changeRequestFollowUp(db, id, parsed.data.reminder, parsed.data.revision);
  return Response.json(result, { status: result.status });
}
