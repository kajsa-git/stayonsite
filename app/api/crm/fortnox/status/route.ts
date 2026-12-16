import { requireApprovedSession } from "@/lib/crm/auth";
import { getFortnoxConnectionStatus, verifyFortnoxAccess } from "@/lib/crm/fortnox";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const verify = new URL(req.url).searchParams.get("verify");
  if (verify === "accounting" && session.user?.email?.toLowerCase() !== "kajsa@stayonsite.se") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const status = await getFortnoxConnectionStatus();
  if (status.connected && (verify === "1" || verify === "accounting")) {
    return NextResponse.json({ ...status, access: await verifyFortnoxAccess(undefined, verify === "accounting") }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  return NextResponse.json(status);
}
