import { requireApprovedSession } from "@/lib/crm/auth";
import { getFortnoxConnectionStatus, verifyFortnoxAccess } from "@/lib/crm/fortnox";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const status = await getFortnoxConnectionStatus();
  if (status.connected && new URL(req.url).searchParams.get("verify") === "1") {
    return NextResponse.json({ ...status, access: await verifyFortnoxAccess() }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  return NextResponse.json(status);
}
