import { NextResponse } from "next/server";
import { requireApprovedSession } from "@/lib/crm/auth";
import { SmsUpdateError } from "@/lib/crm/sms-property-update";
import { publicationRequest, smsPublication } from "@/lib/crm/sms-publication";

export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await requireApprovedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const input = publicationRequest.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Ogiltig publiceringsåtgärd." }, { status: 400 });
  try {
    return NextResponse.json(await smsPublication(input.data, session.user.id));
  } catch (error) {
    if (error instanceof SmsUpdateError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("sms-publication:", error instanceof Error ? error.name : "error");
    return NextResponse.json({ error: "Kunde inte kontrollera publiceringen. Hämta aktuell status och försök igen." }, { status: 500 });
  }
}
