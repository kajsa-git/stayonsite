import { updateOwner } from "@/lib/crm/entity-write";
import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { deleteOwnerDeep } from "@/lib/crm/cascade-delete";
import { indexProperty, removeFromIndex } from "@/lib/crm/search-index";
import { getOwnerDetail } from "@/lib/crm/owner-detail";
import { properties } from "@/lib/crm/schema";
import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

// GET — uthyrarkortet: ägaren + kompakt objektlista i ett svar (Min dag-dialogen).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const detail = await getOwnerDetail(id);
  if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(detail);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  // Whitelist, klockslag, telefonnormalisering och sökindex bor i src/lib/crm/entity-write.ts.
  const body = await req.json();
  const result = await updateOwner(id, body, {
    manualFollowUpActor: body.manualFollowUp === true ? session.user?.id : undefined,
  });
  if (result.ok === false) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result.row);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const linked = await db.select({ id: properties.id }).from(properties).where(eq(properties.ownerId, id));
  await db.transaction((tx) => deleteOwnerDeep(tx, id));
  await Promise.all([
    removeFromIndex("owner", id).catch((e) => console.error("search-index owner delete:", e)),
    ...linked.map((property) => indexProperty(property.id).catch((e) => console.error("search-index property:", e))),
  ]);
  return NextResponse.json({ ok: true });
}
