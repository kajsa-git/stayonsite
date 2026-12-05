import { updateCompany } from "@/lib/crm/entity-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { getCompanyDetail } from "@/lib/crm/company-detail";
import { deleteCompanyDeep } from "@/lib/crm/cascade-delete";
import { removeCompanyCascadeFromIndex } from "@/lib/crm/search-index";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const detail = await getCompanyDetail(id);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(detail);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  // Whitelist, normalisering och sökindex bor i src/lib/crm/entity-write.ts (delas med MCP).
  const result = await updateCompany(id, await req.json());
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.row);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await db.transaction((tx) => deleteCompanyDeep(tx, id));
  await removeCompanyCascadeFromIndex(id).catch((e) => console.error("search-index company delete:", e));
  return NextResponse.json({ ok: true });
}
