import { sql } from "drizzle-orm";
import { db } from "@/lib/crm/db";
import { bearerAuthorized } from "@/lib/crm/bearer-auth";
import { z } from "zod";

export const dynamic = "force-dynamic";
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const allowed = (r:Request) => bearerAuthorized(r,process.env.ADS_SYNC_TOKEN);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// The desktop uploader receives only the rows it needs. It can never submit SQL.
export async function GET(req: Request) {
  if (!allowed(req)) return reply({},401);
  const search = new URL(req.url).searchParams;
  if (search.get("operation") === "report") {
    const start = date.safeParse(search.get("start")), end = date.safeParse(search.get("end"));
    if (!start.success || !end.success || end.data <= start.data) return reply({},400);
    return reply(await db.all(sql`
      SELECT r.id, r.request_number, r.city, r.status, r.persons,
             r.monthly_value, r.lost_reason, r.notes, r.created_at,
             r.gclid, r.gclid_captured_at, r.gads_lead_uploaded_at,
             r.gads_won_uploaded_at, c.name AS company_name,
             c.category AS company_category, c.lead_source AS company_lead_source
      FROM crm_requests r LEFT JOIN crm_companies c ON c.id = r.company_id
      WHERE r.created_at >= ${start.data} AND r.created_at < ${end.data} ORDER BY r.created_at
    `));
  }
  if (search.get("operation") === "lead") {
    return reply(await db.all(sql`
      SELECT id, request_number, gclid, COALESCE(gclid_captured_at, created_at) AS when_ts,
             city, gads_consent, gads_consent_captured_at
      FROM crm_requests WHERE gclid IS NOT NULL AND gclid != '' AND gads_lead_uploaded_at IS NULL
      AND (status IN ('matching','won','invoiced') OR
        (status = 'lost' AND lost_reason IN ('För dyrt','Hittade bättre objekt','Ej passande bostad')))
      ORDER BY created_at
    `));
  }
  if (search.get("operation") === "won") {
    return reply(await db.all(sql`
      SELECT id, request_number, gclid, COALESCE(status_changed_at, updated_at, created_at) AS when_ts,
             monthly_value, city, gads_consent, gads_consent_captured_at
      FROM crm_requests WHERE gclid IS NOT NULL AND gclid != '' AND status IN ('won','invoiced')
        AND monthly_value > 0 AND gads_won_uploaded_at IS NULL ORDER BY status_changed_at
    `));
  }
  return reply({},400);
}
const receipt = z.object({
  tier:z.enum(["lead","won"]), ids:z.array(z.string().min(1).max(128)).min(1).max(500),
  at:z.string().max(40).refine(v=>Number.isFinite(Date.parse(v))),
}).strict();
export async function POST(req: Request) {
  if (!allowed(req)) return reply({},401);
  const data = receipt.safeParse(await req.json().catch(()=>null));
  if (!data.success) return reply({},400);
  const {tier,ids,at} = data.data;
  const column = tier==="lead" ? sql`gads_lead_uploaded_at` : sql`gads_won_uploaded_at`;
  const result = await db.run(sql`UPDATE crm_requests SET ${column}=${at}
      WHERE id IN (SELECT value FROM json_each(${JSON.stringify(ids)}))
      AND gclid IS NOT NULL AND gclid != '' AND ${column} IS NULL`);
  return reply({marked:result.rowsAffected});
}
