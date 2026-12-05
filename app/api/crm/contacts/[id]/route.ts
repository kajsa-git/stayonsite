import { updateContact } from "@/lib/crm/entity-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { deleteContactDeep } from "@/lib/crm/cascade-delete";
import { removeFromIndex } from "@/lib/crm/search-index";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const result = await updateContact(id, await req.json());
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.row);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await db.transaction((tx) => deleteContactDeep(tx, id));
  await removeFromIndex("contact", id).catch((e) => console.error("search-index contact delete:", e));
  return NextResponse.json({ ok: true });
}
