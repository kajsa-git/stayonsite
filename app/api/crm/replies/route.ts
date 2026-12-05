// "Att svara på" i Min dag: SMS som väntar på svar, per konversation.
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { computeReplyInbox } from "@/lib/crm/reply-inbox";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groups } = await computeReplyInbox({ db });
  // Redan öppna Min dag-flikar pollar samma URL med den äldre klienten.
  return NextResponse.json({
    groups: groups.map((group) => ({ ...group, mails: [] })),
    suggestionCount: 0,
    mailSync: { lastRunAt: null, lastSuccessAt: null, lastError: null },
  });
}
