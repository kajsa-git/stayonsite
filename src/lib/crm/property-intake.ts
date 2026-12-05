import { hasManualLandlordReminder } from "./landlord-day-queue";
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";
import { PHONE_ALLOWED_CHARS_REGEX } from "@/lib/contact";
import { db } from "./db";
import { normalizePropertyWriteBody } from "./owners";
import { normalizePhoneE164, normalizePhoneForStorage } from "./phone-links";
import { HUS_INTAKE_VERSION, HUS_PUBLICATION_SMS_SOURCE, husPublicationSmsId } from "./hus-publication";
import { WAITING_FOR_INTAKE } from "./homeowner-automation";
import { PUBLICATION_CONSENT_CHECKBOX_LABEL, PUBLICATION_CONSENT_PREVIOUS_TEXT, PUBLICATION_CONSENT_PREVIOUS_VERSION, PUBLICATION_CONSENT_TEXT, PUBLICATION_CONSENT_VERSION } from "./publication-consent-text";
import { PROPERTY_INTAKE_MARKER } from "./property-intake-marker";
import { startPropertyIntakeFollowUp } from "./property-intake-follow-up";
import { indexOwner, indexProperty } from "./search-index";
import { outboxMessages, ownerOutreach, owners, properties, propertyImages, propertyIntakeNotifications, type Owner, type Property, type PropertyInsert } from "./schema";
import { HOMEOWNER_LEAD_SMS_BODIES } from "./sms-templates";
import { PROPERTY_FEATURES, SAFETY_ITEMS } from "@/lib/property-features";
import { isProvisionalWebOwner } from "./provisional-owner";
export { PROPERTY_INTAKE_MARKER };

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const stringOrNull = z
  .string()
  .trim()
  .max(4000)
  .optional()
  .nullable()
  .transform((value) => value || null);

const shortStringOrNull = (max = 200) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

const nullableNumber = z
  .number()
  .finite()
  .min(0)
  .max(1_000_000)
  .optional()
  .nullable()
  .transform((value) => (value == null ? null : value));

const nullableInt = z
  .number()
  .int()
  .min(0)
  .max(500)
  .optional()
  .nullable()
  .transform((value) => (value == null ? null : value));

const requiredInt = z.number().int().min(0).max(500);

const optionalDate = z
  .string()
  .trim()
  .regex(dateRegex)
  .optional()
  .nullable()
  .or(z.literal(""))
  .transform((value) => value || null);

export const propertyIntakeSchema = z
  .object({
    ownerType: z.enum(["privatperson", "foretag"]).default("privatperson"),
    ownerArrangement: z.enum(["direkt", "formedlare"]).default("direkt"),
    ownerName: z.string().trim().min(2).max(160),
    ownerOrgNr: shortStringOrNull(60),
    ownerContactPerson: shortStringOrNull(160),
    ownerPhone: z.string().trim().min(6).max(50).regex(PHONE_ALLOWED_CHARS_REGEX),
    ownerEmail: z
      .string()
      .trim()
      .email()
      .max(200)
      .optional()
      .nullable()
      .or(z.literal(""))
      .transform((value) => value || null),
    address: z.string().trim().min(2).max(220),
    postalCode: z.string().trim().min(3).max(20),
    city: z.string().trim().min(2).max(100),
    country: z.string().trim().min(2).max(80).default("Sverige"),
    squareMeters: nullableNumber,
    bedrooms: requiredInt,
    beds: requiredInt,
    bathrooms: nullableInt,
    washingMachines: nullableInt,
    dryers: nullableInt,
    parkingSpaces: nullableInt,
    parkingType: z.array(z.string().trim().max(60)).max(12).optional().nullable(),
    parkingDetails: shortStringOrNull(1000),
    parkingLargeVehicle: z.enum(["yes", "no", "unsure"]).optional().nullable().transform((value) => value ?? null),
    furnished: z.boolean().default(false),
    kitchen: z.boolean().default(false),
    dishwasher: z.boolean().default(false),
    garage: z.boolean().default(false),
    broadband: z.boolean().default(false),
    egetBoende: z.boolean().default(false),
    equipmentNote: stringOrNull,
    skick: stringOrNull,
    desiredRent: nullableNumber,
    moveInFrom: optionalDate,
    availableTo: optionalDate,
    availableUntilFurtherNotice: z.boolean().default(false),
    availabilityNote: stringOrNull,
    allIncluded: z.boolean().default(false),
    linensIncluded: z.boolean().default(false),
    heatWaterIncluded: z.boolean().default(false),
    excludedNote: stringOrNull,
    // Varmhyra = el, vatten, sophämtning, internet och sängkläder ingår vid rimlig förbrukning.
    rentType: z.enum(["varm", "kall"]).optional().nullable(),
    propertyType: z.enum(["hus", "lagenhet", "annat"]).optional().nullable(),
    sharedLaundry: z.boolean().default(false),
    safety: z.object({
      smokeAlarm: z.boolean(), fireExtinguisher: z.boolean(), burglarAlarm: z.boolean(), fireplace: z.boolean(),
    }).partial().optional().nullable(),
    features: z.array(z.string().trim().max(60)).max(40).optional().nullable()
      .transform((list) => (list ?? []).filter((item) => PROPERTY_FEATURES.includes(item))),
    specialNote: stringOrNull,
    rentalRight: z.enum(["ager", "andrahand"]).optional().nullable(),
    page: z.string().trim().max(200).optional().nullable(),
    source: z.string().trim().max(100).optional().nullable(),
    startedAt: z.number().int().positive().optional().nullable(),
    website: z.string().trim().max(200).optional().nullable(),
    utmParams: z.record(z.string(), z.string()).optional().nullable(),
    tracking: z.object({
      consent: z.literal(true),
      eventId: z.string().min(8).max(100),
      eventSourceUrl: z.string().url().max(1000),
      fbc: z.string().max(255).optional(),
      fbp: z.string().max(255).optional(),
    }).optional(),
    // A separate choice from contact consent; older intake clients omit it.
    husPublication: z.object({ version: z.enum([HUS_INTAKE_VERSION, PUBLICATION_CONSENT_PREVIOUS_VERSION, PUBLICATION_CONSENT_VERSION]), approved: z.boolean() }).optional(),
    // New clients report how many photos they intend to upload separately.
    expectedImageCount: z.number().int().min(0).max(10).optional(),
    consent: z.literal(true),
  })
  .superRefine((input, ctx) => {
    if (input.ownerType === "privatperson" && input.ownerArrangement === "formedlare") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ownerArrangement"],
        message: "Privatperson kan inte vara förmedlare.",
      });
    }
    if (input.husPublication && (input.source !== "HUS" || !normalizePhoneE164(input.ownerPhone))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ownerPhone"], message: "Ett giltigt mobilnummer behövs för HUS-registrering." });
    }
    if (input.husPublication && input.ownerType === "foretag" && !input.ownerContactPerson) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["ownerContactPerson"], message: "Fyll i kontaktperson." });
    }
  });

export type PropertyIntakeInput = z.infer<typeof propertyIntakeSchema>;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function money(value: number | null) {
  return value == null ? null : `${value.toLocaleString("sv-SE")} kr/mån`;
}

function utmLine(input: Pick<PropertyIntakeInput, "utmParams">) {
  if (!input.utmParams || Object.keys(input.utmParams).length === 0) return null;
  return Object.entries(input.utmParams).map(([key, value]) => `${key}=${value}`).join(", ");
}

function line(label: string, value: string | number | boolean | null | undefined) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return `${label}: ${value ? "Ja" : "Nej"}`;
  return `${label}: ${value}`;
}

export const NO_PARKING = "Ingen parkering";

const RENT_TYPE_LABEL = {
  varm: "Varmhyra (el, vatten, sophämtning, internet och sängkläder ingår vid rimlig förbrukning)",
  kall: "Kallhyra",
} as const;

export function propertyIntakeInclusions(input: PropertyIntakeInput): string[] {
  return [
    input.allIncluded ? "Exakt allt ingår" : null,
    input.linensIncluded ? "Sängkläder och handduk" : null,
    input.heatWaterIncluded ? "Värme och varmvatten" : null,
    input.broadband ? "Bredband" : null,
    input.sharedLaundry ? "Gemensam tvättstuga" : null,
    ...SAFETY_ITEMS.filter((item) => input.safety?.[item.key] === true).map((item) => item.label),
    ...(input.features ?? []),
    (input.parkingType ?? []).some((type) => type !== NO_PARKING) || input.parkingSpaces ? "Parkering" : null,
  ].filter(Boolean) as string[];
}

export function buildPropertyIntakeNotes(input: PropertyIntakeInput) {
  // A form opened before deployment must retain the text its owner actually saw.
  const approvedText = input.husPublication?.version === PUBLICATION_CONSENT_VERSION
    ? PUBLICATION_CONSENT_TEXT
    : input.husPublication?.version === PUBLICATION_CONSENT_PREVIOUS_VERSION
      ? PUBLICATION_CONSENT_PREVIOUS_TEXT
      : null;
  const availability = [
    line("Tillgänglig från", input.moveInFrom),
    input.availableUntilFurtherNotice ? "Tillgänglig till: tills vidare/osäkert" : line("Tillgänglig till", input.availableTo),
    line("Tillgänglighetsnotis", input.availabilityNote),
  ].filter(Boolean);

  const included = [
    line("Allt ingår", input.allIncluded),
    line("Sängkläder + handduk", input.linensIncluded),
    line("Värme + varmvatten", input.heatWaterIncluded),
    line("Om något inte ingår", input.excludedNote),
  ].filter(Boolean);

  return [
    PROPERTY_INTAKE_MARKER,
    "Inkommen från publik bostadsregistrering.",
    line("Sida", input.page),
    line("Källa", input.source),
    input.husPublication ? `HUS webbpublicering (${input.husPublication.version}): ${input.husPublication.approved ? "godkänd" : "inte godkänd"}.` : null,
    input.husPublication?.approved && approvedText
      ? `Godkänd text: ${approvedText}\nGodkännanderuta: ${PUBLICATION_CONSENT_CHECKBOX_LABEL}` : null,
    line("UTM", utmLine(input)),
    line("Bostadstyp", input.propertyType ? { hus: "Hus", lagenhet: "Lägenhet", annat: "Annat" }[input.propertyType] : null),
    line("Tvätt", [
      input.washingMachines ? "tvättmaskin" : null,
      input.dryers ? "torktumlare" : null,
      input.sharedLaundry ? "gemensam tvättstuga" : null,
    ].filter(Boolean).join(", ") || (input.propertyType ? "ingen tvätt i bostaden" : null)),
    line("Säkerhet", input.safety
      ? SAFETY_ITEMS.map((item) => `${item.label.toLowerCase()} ${input.safety?.[item.key] === true ? "ja" : input.safety?.[item.key] === false ? "nej" : "okänt"}`).join(", ")
      : null),
    line("Utrustning och regler", input.features?.length ? input.features.join(", ") : null),
    line("Önskad hyra", money(input.desiredRent)),
    line("Hyresform", input.rentType ? RENT_TYPE_LABEL[input.rentType] : null),
    availability.length ? ["Tillgänglighet", ...availability.map((item) => `- ${item}`)].join("\n") : null,
    included.length ? ["Vad ingår i hyran", ...included.map((item) => `- ${item}`)].join("\n") : null,
    line("Parkering", input.parkingType && input.parkingType.length ? input.parkingType.join(", ") : null),
    line("Antal parkeringsplatser", input.parkingSpaces),
    line("Fördelning av parkeringsplatser", input.parkingDetails),
    line("Plats för större arbetsfordon", input.parkingLargeVehicle ? { yes: "Ja", no: "Nej", unsure: "Osäker" }[input.parkingLargeVehicle] : null),
    line("Övrigt om utrustning", input.equipmentNote),
    line("Något särskilt", input.specialNote),
  ].filter(Boolean).join("\n\n");
}

export function propertyIntakeToPropertyBody(input: PropertyIntakeInput): Record<string, unknown> {
  return {
    rentalRight: input.rentalRight ?? null,
    ownerType: input.ownerType,
    ownerArrangement: input.ownerArrangement,
    ownerName: input.ownerName,
    ownerOrgNr: input.ownerOrgNr,
    ownerContactPerson: input.ownerContactPerson,
    ownerPhone: input.ownerPhone,
    ownerEmail: input.ownerEmail,
    address: input.address,
    postalCode: input.postalCode,
    city: input.city,
    country: input.country || "Sverige",
    squareMeters: input.squareMeters,
    bedrooms: input.bedrooms,
    beds: input.beds,
    bathrooms: input.bathrooms,
    washingMachines: input.washingMachines,
    dryers: input.dryers,
    ...(input.propertyType ? { propertyType: input.propertyType } : {}),
    ...(input.propertyType ? { sharedLaundry: input.sharedLaundry } : {}),
    ...(input.safety?.smokeAlarm !== undefined ? { smokeAlarm: input.safety.smokeAlarm } : {}),
    ...(input.safety?.fireExtinguisher !== undefined ? { fireExtinguisher: input.safety.fireExtinguisher } : {}),
    ...(input.safety?.burglarAlarm !== undefined ? { burglarAlarm: input.safety.burglarAlarm } : {}),
    ...(input.safety?.fireplace !== undefined ? { fireplace: input.safety.fireplace } : {}),
    parkingSpaces: input.parkingSpaces,
    furnished: input.furnished,
    kitchen: input.kitchen,
    dishwasher: input.dishwasher,
    garage: input.garage,
    broadband: input.broadband,
    egetBoende: input.egetBoende,
    publicDescription: input.equipmentNote,
    skick: input.skick,
    rentIn: input.desiredRent,
    moveInFrom: input.moveInFrom,
    availableTo: input.availableUntilFurtherNotice ? null : input.availableTo,
    allIncluded: input.allIncluded,
    excludedNote: input.excludedNote,
    linensIncluded: input.linensIncluded,
    heatWaterIncluded: input.heatWaterIncluded,
    specialNote: input.specialNote,
    inclusions: propertyIntakeInclusions(input),
    notes: buildPropertyIntakeNotes(input),
    status: "available",
    published: false,
    prospektPublished: false,
  };
}

async function findOwnerByContact(email: string | null, phone: string | null, husName?: string): Promise<Owner | null> {
  const conditions = [email ? eq(owners.email, email) : null, phone ? eq(owners.phone, phone) : null].filter(Boolean);
  if (conditions.length === 0) return null;
  const candidates = await db.select().from(owners).where(or(...conditions)).orderBy(desc(owners.updatedAt));
  if (!husName) {
    // Samma person kan finnas flera gånger (t.ex. ett nytt kortformulär). Välj den som
    // matchar både e-post och telefon, annars den senast uppdaterade, så att bostaden
    // hamnar hos uthyraren som just fyllde i kortformuläret.
    const lower = (value: string | null) => value?.trim().toLowerCase() ?? null;
    return candidates.find((o) => email && phone && lower(o.email) === lower(email) && o.phone === phone)
      ?? candidates.find((o) => email && lower(o.email) === lower(email))
      ?? candidates[0] ?? null;
  }
  const normalize = (value: string) => value.normalize("NFKC").trim().toLocaleLowerCase("sv").replace(/\s+/g, " ");
  // An exact email match is strong evidence; a phone shared by two people or
  // companies must not silently attach the new listing to the wrong owner.
  const exact = candidates.find((o) => email && o.email && normalize(o.email) === normalize(email)) ??
    candidates.find((o) => phone && o.phone === phone && normalize(o.name) === normalize(husName));
  if (exact) return exact;
  const phoneMatches = candidates.filter((o) => phone && o.phone === phone);
  if (phoneMatches.length === 1 && isProvisionalWebOwner(phoneMatches[0])) {
    const [existingProperty] = await db.select({ id: properties.id }).from(properties).where(eq(properties.ownerId, phoneMatches[0].id)).limit(1);
    if (!existingProperty) return phoneMatches[0];
  }
  return null;
}

function appendNote(existing: string | null, note: string) {
  if (!existing) return note;
  if (existing.includes(note)) return existing;
  return `${existing}\n\n${note}`;
}

async function markOwnerForFollowUp(ownerId: string, input: PropertyIntakeInput) {
  const [owner] = await db.select().from(owners).where(eq(owners.id, ownerId));
  if (!owner) return;

  const keepBooked = await hasManualLandlordReminder(db, "owner", owner.id, owner.followUpDate);
  await db
    .update(owners)
    .set({
      ...(input.husPublication && isProvisionalWebOwner(owner) ? { name: input.ownerName } : {}),
      ownerType: input.ownerType,
      ownerArrangement: input.ownerArrangement,
      orgNr: input.ownerOrgNr ?? owner.orgNr,
      contactPerson: input.ownerContactPerson ?? owner.contactPerson,
      phone: input.ownerPhone || owner.phone,
      email: input.ownerEmail ?? owner.email,
      ...(keepBooked ? {} : input.husPublication
        ? (["Ny husägare från webb", "Nytt bostadsintag från webb"].includes(owner.followUpReason ?? "")
          ? { followUpDate: null, followUpTime: null, followUpReason: null }
          : {})
        : { followUpDate: today(), followUpReason: "Nytt bostadsintag från webb" }),
      notes: appendNote(owner.notes, buildPropertyIntakeNotes(input)),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(owners.id, ownerId));
}

// Older short enquiries created an addressless placeholder. Reuse only one
// unmistakable, unpublished lead for the same owner and postcode; leave all
// ambiguous or enriched property records untouched.
async function findLegacyLead(ownerId: string, postalCode: string): Promise<Property | null> {
  const rows = await db.select().from(properties).where(and(eq(properties.ownerId, ownerId), isNull(properties.address), eq(properties.status, "off_market")));
  const postal = postalCode.replace(/\s/g, "");
  const candidates = rows.filter((p) => !p.published && !p.prospektPublished && !p.publishConsentAt &&
    p.postalCode?.replace(/\s/g, "") === postal &&
    /Inkommen från webb \((?:homeowner|lp-homeowner)\)/.test(p.notes ?? "") &&
    !p.publicName && !p.publicDescription && !p.skick && !p.rentIn && !p.beds && !p.squareMeters);
  if (candidates.length !== 1) return null;
  const [image] = await db.select({ id: propertyImages.id }).from(propertyImages).where(eq(propertyImages.propertyId, candidates[0].id)).limit(1);
  return image ? null : candidates[0];
}

export async function createPropertyIntake(
  rawInput: PropertyIntakeInput,
): Promise<{ property: Property; owner: Owner | null }> {
  // Normalisera telefonen till E.164 innan både uthyrar-matchning och skrivning —
  // annars missar findOwnerByContact befintliga uthyrare vars nummer redan är normaliserade.
  const input: PropertyIntakeInput = {
    ...rawInput,
    ownerPhone: normalizePhoneForStorage(rawInput.ownerPhone) ?? rawInput.ownerPhone,
  };
  const existingOwner = await findOwnerByContact(input.ownerEmail, input.ownerPhone, input.husPublication ? input.ownerName : undefined);
  const legacyLead = existingOwner && input.husPublication ? await findLegacyLead(existingOwner.id, input.postalCode) : null;
  const writeBody = propertyIntakeToPropertyBody(input);
  if (existingOwner) {
    writeBody.ownerId = existingOwner.id;
    // Matching on phone or email must not silently rename an existing owner.
    for (const key of ["ownerType", "ownerArrangement", "ownerName", "ownerOrgNr", "ownerContactPerson", "ownerPhone", "ownerEmail"]) delete writeBody[key];
  }
  if (legacyLead) writeBody.notes = appendNote(legacyLead.notes, buildPropertyIntakeNotes(input));

  const values = await normalizePropertyWriteBody(writeBody, legacyLead ?? undefined);
  const property = await db.transaction(async (tx) => {
    const now = new Date().toISOString();
    const approved = input.husPublication?.approved === true;
    const intakeValues = {
        ...(values as Partial<PropertyInsert>),
        ...(input.husPublication ? {
          // Wait until HUS finishes uploading every image before publication.
          autoPublishEnabled: false,
          publishConsentAt: approved ? now : null,
          publishConsentName: approved ? (input.ownerType === "foretag" ? input.ownerContactPerson : input.ownerName) : null,
          publishConsentSource: approved ? "hus" : null,
          // The request passes through HUS; do not record its server IP as the owner's.
          publishConsentIp: null,
        } : {}),
      };
    const [created] = legacyLead
      ? await tx.update(properties).set(intakeValues).where(and(eq(properties.id, legacyLead.id), isNull(properties.address))).returning()
      : await tx.insert(properties).values({ id: nanoid(), ...intakeValues }).returning();
    if (!created) throw new Error("Tidigare intresseanmälan ändrades under registreringen.");
    await startPropertyIntakeFollowUp(tx, created.id, input.source === "HUS" ? "hus" : "stayonsite", { web: true });
    if (!input.husPublication) {
      await tx.insert(propertyIntakeNotifications).values({
        propertyId: created.id,
        ownerName: input.ownerName,
        ownerPhone: input.ownerPhone,
        ownerEmail: input.ownerEmail,
        ownerType: input.ownerType,
        address: created.address,
        city: created.city,
        createdAt: now,
        lastActivityAt: now,
      });
    }
    if (input.husPublication) {
      // Save the number submitted for this property, not a later owner-record update.
      // It cannot be picked up by the SMS agent until publication changes its status.
      await tx.insert(outboxMessages).values({
        id: husPublicationSmsId(created.id),
        toPhone: normalizePhoneE164(input.ownerPhone)!,
        body: "Bostadslänken skickas när publiceringen är klar.",
        ownerId: created.ownerId,
        status: "pending_publication",
        source: HUS_PUBLICATION_SMS_SOURCE,
      });
    }
    // A queued invitation to register is obsolete once this owner has completed
    // the full form (HUS or stayonsite.se/registrera-bostad); keep it in history
    // rather than sending it.
    // Matcha både uthyraren och telefonnumret: finns personen flera gånger i CRM:et
    // kan bostaden ha kopplats till en annan post än den påminnelsen skapades för.
    const intakePhone = normalizePhoneE164(input.ownerPhone);
    const recipient = [created.ownerId ? eq(outboxMessages.ownerId, created.ownerId) : null, intakePhone ? eq(outboxMessages.toPhone, intakePhone) : null]
      .filter((condition): condition is NonNullable<typeof condition> => condition !== null);
    if (recipient.length) await tx.update(outboxMessages).set({ status: "cancelled", error: "Bostaden har redan registrerats." }).where(and(
      or(...recipient), eq(outboxMessages.source, "intake"),
      inArray(outboxMessages.body, [...HOMEOWNER_LEAD_SMS_BODIES]), inArray(outboxMessages.status, ["queued", "draft", WAITING_FOR_INTAKE]),
    ));
    return created;
  });

  if (property.ownerId) {
    await markOwnerForFollowUp(property.ownerId, input);
  }

  const [existingOutreach] = legacyLead ? await db.select().from(ownerOutreach).where(and(
    eq(ownerOutreach.propertyId, property.id), isNull(ownerOutreach.concludedAt),
  )).limit(1) : [];
  if (existingOutreach) {
    if (!await hasManualLandlordReminder(db, "round", existingOutreach.id, existingOutreach.nextFollowUpDate)) {
      await db.update(ownerOutreach).set({ nextFollowUpDate: today(), nextFollowUpTime: null, nextFollowUpReason: "Nytt bostadsintag: granska uppgifter och bilder" }).where(eq(ownerOutreach.id, existingOutreach.id));
    }
  } else {
    await db.insert(ownerOutreach).values({
      id: nanoid(), propertyId: property.id, ownerId: property.ownerId, status: "ej_kontaktad",
      startedAt: new Date().toISOString(), nextFollowUpDate: today(), nextFollowUpReason: "Nytt bostadsintag: granska uppgifter och bilder",
    });
  }

  const [owner] = property.ownerId ? await db.select().from(owners).where(eq(owners.id, property.ownerId)) : [null];
  await Promise.all([
    indexProperty(property.id),
    owner ? indexOwner(owner.id) : Promise.resolve(),
  ]);

  return { property, owner: owner ?? null };
}

export async function appendPropertyIntakeImageSummary(propertyId: string, created: number, failed: number) {
  if (!created && !failed) return;
  const [property] = await db.select().from(properties).where(eq(properties.id, propertyId));
  if (!property) return;
  const summary = `Bilder från bostadsintag: ${created} uppladdade${failed ? `, ${failed} misslyckades` : ""}.`;
  await db
    .update(properties)
    .set({ notes: appendNote(property.notes, summary), updatedAt: new Date().toISOString() })
    .where(eq(properties.id, propertyId));
  await indexProperty(propertyId);
}
