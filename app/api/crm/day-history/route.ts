import { requireApprovedSession } from "@/lib/crm/auth";
import { db } from "@/lib/crm/db";
import { dayHistory } from "@/lib/crm/day-history";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  if (!await requireApprovedSession()) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const kind = req.nextUrl.searchParams.get("kind");
  const id = req.nextUrl.searchParams.get("id");
  if (!id || !(kind === "company" || kind === "request" || kind === "owner" || kind === "property")) {
    return Response.json({ error: "Ogiltigt ärende." }, { status: 400 });
  }
  return Response.json(await dayHistory(db, kind, id), { headers: { "Cache-Control": "private, no-store" } });
}
