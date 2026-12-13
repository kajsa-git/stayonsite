import { and, eq, isNull, lte, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { db as defaultDb } from "./db";
import * as schema from "./schema";
import { ownerOutreach, owners, properties, propertyIntakeFollowUps } from "./schema";

type DB = LibSQLDatabase<typeof schema>;
type Writer = Pick<DB, "run">;
export type ReminderScope = "owner" | "round";
export type LandlordQueueKind = "manual" | "action" | "waiting";

interface Reminder {
  scope: ReminderScope;
  id: string;
  source: "owner" | "property";
  ownerId: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  propertyId: string | null;
  address: string | null;
  earliestDate: string | null;
  earliestTime: string | null;
  reason: string | null;
  reviewStatus?: string | null;
  intakeStatus?: string | null;
  propertyStatus?: string | null;
  roundStatus?: string | null;
  published?: boolean | null;
  consentAt?: string | null;
}

type Manual = { scope: ReminderScope; target_id: string; follow_up_date: string; actor_id: string };
export const LANDLORD_REMINDER_SCHEMA = `CREATE TABLE IF NOT EXISTS crm_manual_landlord_reminders (
  scope TEXT NOT NULL, target_id TEXT NOT NULL, follow_up_date TEXT NOT NULL, actor_id TEXT NOT NULL,
  PRIMARY KEY (scope, target_id)
)`;
const ensured = new WeakMap<object, Promise<void>>();

export function ensureLandlordReminderSchema(db: DB = defaultDb): Promise<void> {
  const existing = ensured.get(db);
  if (existing) return existing;
  const pending = db.run(sql.raw(LANDLORD_REMINDER_SCHEMA)).then(() => undefined);
  ensured.set(db, pending);
  void pending.catch(() => ensured.delete(db));
  return pending;
}

/** Record provenance only for an intentional date set in the CRM UI. */
export async function saveManualLandlordReminder(
  db: Writer, scope: ReminderScope, id: string, date: string | null, actorId?: string | null,
) {
  if (date && actorId) {
    await db.run(sql`INSERT INTO crm_manual_landlord_reminders (scope, target_id, follow_up_date, actor_id)
      VALUES (${scope}, ${id}, ${date}, ${actorId})
      ON CONFLICT (scope, target_id) DO UPDATE SET follow_up_date = excluded.follow_up_date, actor_id = excluded.actor_id`);
  } else {
    await db.run(sql`DELETE FROM crm_manual_landlord_reminders WHERE scope = ${scope} AND target_id = ${id}`);
  }
}

export async function hasManualLandlordReminder(db: DB, scope: ReminderScope, id: string, date: string | null) {
  if (!date) return false;
  await ensureLandlordReminderSchema(db);
  const rows = await db.all<{ booked: number }>(sql`SELECT 1 AS booked FROM crm_manual_landlord_reminders
    WHERE scope = ${scope} AND target_id = ${id} AND follow_up_date = ${date}`);
  return rows.length > 0;
}

const OWNER_INTAKE = new Set(["Ny husägare från webb", "Nytt bostadsintag från webb"]);
const PROPERTY_INTAKE = "Nytt bostadsintag: granska uppgifter och bilder";

export function classifyLandlordReminder(
  row: Reminder, marker: Manual | undefined, actorId?: string,
): LandlordQueueKind {
  if (row.earliestDate && marker?.follow_up_date === row.earliestDate) {
    return !actorId || marker.actor_id === actorId ? "manual" : "waiting";
  }
  if (row.reason?.startsWith("Internt:") || row.reason?.startsWith("Svarsmotorn:")) return "action";
  if (row.source === "owner" && row.reason === "Ny husägare från webb") return "action";
  if (row.source === "property" && row.reason === PROPERTY_INTAKE &&
      row.propertyStatus !== "off_market" && row.intakeStatus !== "paused") {
    if (row.reviewStatus === "needs_review") return "action";
    if (row.reviewStatus === "approved" && !row.published && row.consentAt) return "action";
    if (row.intakeStatus == null && row.roundStatus === "ej_kontaktad" &&
        row.reviewStatus !== "approved" && row.reviewStatus !== "checking") return "action";
  }
  return "waiting";
}

export async function dueLandlordReminders(db: DB, today: string, actorId?: string, includePlanned = false) {
  await ensureLandlordReminderSchema(db);
  const horizon = includePlanned ? "9999-12-31" : today;
  const [rounds, ownerRows, manual] = await Promise.all([
    db.select({
      id: ownerOutreach.id, propertyId: ownerOutreach.propertyId, address: properties.address,
      ownerId: properties.ownerId, ownerName: owners.name, ownerPhone: owners.phone,
      earliestDate: ownerOutreach.nextFollowUpDate, earliestTime: ownerOutreach.nextFollowUpTime,
      reason: ownerOutreach.nextFollowUpReason, roundStatus: ownerOutreach.status,
      reviewStatus: properties.contentReviewStatus, propertyStatus: properties.status,
      published: properties.published, consentAt: properties.publishConsentAt,
      intakeStatus: propertyIntakeFollowUps.status,
    }).from(ownerOutreach)
      .innerJoin(properties, eq(ownerOutreach.propertyId, properties.id))
      .leftJoin(owners, eq(properties.ownerId, owners.id))
      .leftJoin(propertyIntakeFollowUps, eq(propertyIntakeFollowUps.propertyId, properties.id))
      .where(and(isNull(ownerOutreach.concludedAt), lte(ownerOutreach.nextFollowUpDate, horizon))),
    db.select({
      id: owners.id, ownerId: owners.id, ownerName: owners.name, ownerPhone: owners.phone,
      earliestDate: owners.followUpDate, earliestTime: owners.followUpTime, reason: owners.followUpReason,
    }).from(owners).where(lte(owners.followUpDate, horizon)),
    db.all<Manual>(sql`SELECT scope, target_id, follow_up_date, actor_id FROM crm_manual_landlord_reminders
      WHERE follow_up_date <= ${horizon}`),
  ]);

  const markerByKey = new Map(manual.map((m) => [`${m.scope}:${m.target_id}`, m]));
  const rows: Reminder[] = [
    ...rounds.map((r): Reminder => ({ ...r, scope: "round", source: "property" })),
    ...ownerRows.map((r): Reminder => ({ ...r, scope: "owner", source: "owner", propertyId: null, address: null })),
  ];
  const classifications = rows.map((row) => ({
    row,
    kind: classifyLandlordReminder(row, markerByKey.get(`${row.scope}:${row.id}`), actorId),
  }));
  // A full listing intake often creates two automatic reminders for the same owner.
  // Never fold an independently booked reminder into the property card.
  const ownerWithPropertyIntake = new Set(rounds.filter((r) => r.reason === PROPERTY_INTAKE && r.earliestDate! <= today).map((r) => r.ownerId));
  const result = classifications.filter(({ row, kind }) => !(row.source === "owner" && kind !== "manual" &&
    OWNER_INTAKE.has(row.reason ?? "") && ownerWithPropertyIntake.has(row.ownerId)));
  result.sort((a, b) => (a.row.earliestDate ?? "").localeCompare(b.row.earliestDate ?? "") ||
    (a.row.earliestTime ?? "99:99").localeCompare(b.row.earliestTime ?? "99:99"));
  return result.map(({ row, kind }) => ({
    reminderId: row.id, kind, source: row.source, propertyId: row.propertyId, address: row.address,
    ownerId: row.ownerId, ownerName: row.ownerName, ownerPhone: row.ownerPhone,
    earliestDate: row.earliestDate, earliestTime: row.earliestTime, reason: row.reason,
  }));
}
