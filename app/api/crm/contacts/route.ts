import { createContact } from "@/lib/crm/entity-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await createContact(await req.json(), { allowClientId: true });
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.row, { status: 201 });
}
