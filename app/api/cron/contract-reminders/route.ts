import { bearerAuthorized } from "@/lib/crm/bearer-auth";
import { runContractReminders } from "@/lib/crm/contracts/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  if (!bearerAuthorized(request, process.env.CRON_SECRET)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const summary = await runContractReminders();
  return Response.json(summary, { status: summary.errors ? 503 : 200 });
}
