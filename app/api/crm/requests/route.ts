import { createRequest } from "@/lib/crm/entity-write";
import { notifyAgentNewRequest } from "@/lib/crm/agent-notify";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { requests } from "@/lib/crm/schema";
import { eq } from "drizzle-orm";
import { after, NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const companyId = req.nextUrl.searchParams.get("companyId");
  let rows;
  if (companyId) {
    rows = await db.select().from(requests).where(eq(requests.companyId, companyId));
  } else {
    rows = await db.select().from(requests);
  }
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await createRequest(await req.json(), { trustedBody: true });
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  const id = result.row.id;
  after(() => notifyAgentNewRequest(id, "crm"));
  return NextResponse.json(result.row, { status: 201 });
}
