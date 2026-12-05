import { NextResponse } from "next/server";
import { requireApprovedSession } from "@/lib/crm/auth";
import { approvalRequest, approveSmsUpdate, previewRequest, previewSmsUpdate, SmsUpdateError } from "@/lib/crm/sms-property-update";

export const maxDuration = 60;

function failure(error: unknown) {
  if (error instanceof SmsUpdateError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("sms-property-update:", error instanceof Error ? error.name : "error");
  return NextResponse.json({ error: "CRM kunde inte behandla uppgifterna. Försök igen." }, { status: 500 });
}

export async function POST(request: Request) {
  if (!await requireApprovedSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const input = previewRequest.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Ogiltig sms-tråd eller bostad." }, { status: 400 });
  try { return NextResponse.json(await previewSmsUpdate(input.data)); }
  catch (error) { return failure(error); }
}

export async function PATCH(request: Request) {
  if (!await requireApprovedSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const input = approvalRequest.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Ogiltigt godkännande." }, { status: 400 });
  try { return NextResponse.json(await approveSmsUpdate(input.data)); }
  catch (error) { return failure(error); }
}
