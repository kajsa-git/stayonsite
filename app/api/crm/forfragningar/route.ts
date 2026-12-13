import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { listDayRequests } from "@/lib/crm/day-requests";
import { todayStockholm } from "@/lib/crm/date";

export async function GET() {
  if (!await requireApprovedSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await listDayRequests(db, todayStockholm());
  return Response.json(rows.filter(r => ["incoming", "matching"].includes(r.status)).reverse());
}
