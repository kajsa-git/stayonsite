import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { getReviewContacts } from "@/lib/crm/move-in-review-contacts";
import { sendMoveInReview } from "@/lib/crm/send-move-in-review";

type Context = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Context) {
  if (!await requireApprovedSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const recipients = await getReviewContacts(id, db);
  if (!recipients) return Response.json({ error: "Uppdraget hittades inte." }, { status: 404 });
  return Response.json(recipients, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request, ctx: Context) {
  const session = await requireApprovedSession();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const result = await sendMoveInReview(db, id, session.user.id, await req.json().catch(() => null));
  if (result.ok === false) return Response.json({ error: result.error }, { status: result.status });
  return Response.json(result, { status: 201 });
}
