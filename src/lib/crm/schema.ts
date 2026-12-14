import type { LocalizedString } from "@/types/localized";
import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import type { KalkylScenario } from "./kalkyl";
import type { BillingPeriodState, BillingSnapshot } from "./billing-types";

// Auth.js required tables — column types must match @auth/drizzle-adapter expectations exactly
export const users = sqliteTable("crm_users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
  approved: integer("approved", { mode: "boolean" }).default(false).notNull(),
});

export const accounts = sqliteTable("crm_accounts", {
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  provider: text("provider").notNull(),
  providerAccountId: text("providerAccountId").notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: integer("expires_at"),
  token_type: text("token_type"),
  scope: text("scope"),
  id_token: text("id_token"),
  session_state: text("session_state"),
});

export const sessions = sqliteTable("crm_sessions", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable("crm_verification_tokens", {
  identifier: text("identifier").notNull(),
  token: text("token").notNull(),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

// Externa CRM-kopplingar. Fortnox använder roterande refresh tokens, så token-
// raden måste bo i databasen och bära ett kort lås runt refresh-anrop.
export const integrations = sqliteTable("crm_integrations", {
  provider: text("provider").primaryKey(), // fortnox
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenType: text("token_type"),
  scope: text("scope"),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
  refreshLockId: text("refresh_lock_id"),
  refreshLockedUntil: text("refresh_locked_until"),
  connectedAt: text("connected_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
});

export const companies = sqliteTable("crm_companies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  orgNr: text("org_nr"),
  category: text("category"),
  website: text("website"),
  leadSource: text("lead_source"), // kallt | webb | befintlig | referens | qasa | airbnb | prospektering
  rating: integer("rating"), // 0–10 intern skattning av kund
  invoiceEmail: text("invoice_email"), // separat fakturamail (skiljer sig ofta från kontakt-mail)
  languages: text("languages", { mode: "json" }).$type<string[]>(), // språk för utskick/segmentering
  customerNumber: text("customer_number"), // kundnr (extern referens, t.ex. Fortnox)
  street: text("street"),
  postalCode: text("postal_code"),
  city: text("city"),
  country: text("country"),
  followUpDate: text("follow_up_date"),
  followUpReason: text("follow_up_reason"),
  followUpTime: text("follow_up_time"), // HH:MM (default 08:00 i UI) — sortering inom dagen
  assignedTo: text("assigned_to"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_companies_name_idx").on(t.name),
  index("crm_companies_org_nr_idx").on(t.orgNr),
  index("crm_companies_follow_up_date_idx").on(t.followUpDate),
  index("crm_companies_rating_idx").on(t.rating),
]);

export const contacts = sqliteTable("crm_contacts", {
  id: text("id").primaryKey(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  name: text("name"),
  phone: text("phone"),
  email: text("email"),
  isPrimary: integer("is_primary", { mode: "boolean" }).default(false),
}, (t) => [
  index("crm_contacts_company_id_idx").on(t.companyId),
  index("crm_contacts_name_idx").on(t.name),
  index("crm_contacts_phone_idx").on(t.phone),
  index("crm_contacts_email_idx").on(t.email),
]);

export const owners = sqliteTable("crm_owners", {
  id: text("id").primaryKey(),
  ownerType: text("owner_type"), // privatperson | foretag
  ownerArrangement: text("owner_arrangement"), // direkt | formedlare
  name: text("name").notNull(),
  orgNr: text("org_nr"),
  contactPerson: text("contact_person"),
  phone: text("phone"),
  email: text("email"),
  rating: integer("rating"), // 0–10 intern skattning av uthyrare
  followUpDate: text("follow_up_date"),
  followUpTime: text("follow_up_time"), // HH:MM, valfritt
  followUpReason: text("follow_up_reason"),
  followUpNote: text("follow_up_note"),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_owners_name_idx").on(t.name),
  index("crm_owners_org_nr_idx").on(t.orgNr),
  index("crm_owners_phone_idx").on(t.phone),
  index("crm_owners_email_idx").on(t.email),
  index("crm_owners_follow_up_date_idx").on(t.followUpDate),
]);

export const requests = sqliteTable("crm_requests", {
  id: text("id").primaryKey(),
  requestNumber: integer("request_number"),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  contactId: text("contact_id"),
  city: text("city"),
  postalCode: text("postal_code"),
  street: text("street"),
  addressQuery: text("address_query"), // frivillig adress/autocomplete-fritext
  status: text("status").default("incoming").notNull(),
  persons: integer("persons"),
  accommodationFrom: integer("accommodation_from"), // utgått ur UI (ersatt av sovrum/bäddar-spann)
  accommodationTo: integer("accommodation_to"),
  bedroomsFrom: integer("bedrooms_from"),
  bedroomsTo: integer("bedrooms_to"),
  bedsFrom: integer("beds_from"),
  bedsTo: integer("beds_to"),
  startDate: text("start_date"),
  endDate: text("end_date"),
  endDateOngoing: integer("end_date_ongoing", { mode: "boolean" }), // löpande: avslut tills vidare (inget bestämt slutdatum)
  projectDurationMonths: integer("project_duration_months"),
  budgetMax: real("budget_max"), // vad kunden söker inom (behov)
  accommodationType: text("accommodation_type"), // lägenhet | studio | hus | flera boenden | fritext
  parkingRequired: integer("parking_required", { mode: "boolean" }),
  kitchenRequired: integer("kitchen_required", { mode: "boolean" }),
  laundryRequired: integer("laundry_required", { mode: "boolean" }),
  furnishedRequired: integer("furnished_required", { mode: "boolean" }),
  garageRequired: integer("garage_required", { mode: "boolean" }),
  monthlyValue: real("monthly_value"), // affärsvärde när fakturerad (utfall)
  billingProjectId: text("billing_project_id"), // Fortnox/projekt-id, default kan vara requestNumber
  fortnoxInvoiceNumber: text("fortnox_invoice_number"),
  fortnoxInvoiceUrl: text("fortnox_invoice_url"),
  fortnoxInvoiceCreatedAt: text("fortnox_invoice_created_at"),
  fortnoxInvoiceError: text("fortnox_invoice_error"),
  wonPropertyId: text("won_property_id"),
  lostReason: text("lost_reason"),
  // Annonsattribution: Google klick-ID (gclid) från landningssidan. Bärs hela
  // vägen från formuläret hit så Offline Conversion Import kan attribuera
  // leadet/affären till annonsklicket utan cookies.
  gclid: text("gclid"),
  gclidCapturedAt: text("gclid_captured_at"),
  // Samtyckesvalet som registrerades när förfrågan skickades. Äldre poster är okända.
  gadsConsent: text("gads_consent", { enum: ["granted", "denied"] }),
  gadsConsentCapturedAt: text("gads_consent_captured_at"),
  // Idempotens för uppladdade offline-konverteringar — sätts när raden laddats
  // upp till Google Ads så vi aldrig laddar upp samma konvertering två gånger.
  gadsLeadUploadedAt: text("gads_lead_uploaded_at"),
  gadsWonUploadedAt: text("gads_won_uploaded_at"),
  notes: text("notes"),
  statusChangedAt: text("status_changed_at"),
  // In-/avflyttning: checklistor (avbockade nyckel-id) + tidpunkt klarmarkerad.
  // Checklistans mallar bor i src/lib/crm/move-checklists.ts — här lagras bara vad som är avbockat.
  moveInChecklist: text("move_in_checklist", { mode: "json" }).$type<string[]>(),
  moveOutChecklist: text("move_out_checklist", { mode: "json" }).$type<string[]>(),
  moveInDoneAt: text("move_in_done_at"),
  moveOutDoneAt: text("move_out_done_at"),
  // "Förlängs ej": kunden har flyttat/avböjt förlängning → döljer kortet i
  // Min dags förlängningsradar. Rör inte affärsstatus eller avflyttens checklista.
  renewalDismissedAt: text("renewal_dismissed_at"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_requests_company_id_idx").on(t.companyId),
  index("crm_requests_status_idx").on(t.status),
  index("crm_requests_city_idx").on(t.city),
  index("crm_requests_status_changed_at_idx").on(t.statusChangedAt),
]);

// Ett utskick per inflyttning. Själva meddelandet finns i mejlloggen eller
// sms-utkorgen, som också är källa för Macens aktuella sändstatus.
export const moveInReviews = sqliteTable("crm_move_in_reviews", {
  requestId: text("request_id").primaryKey().references(() => requests.id, { onDelete: "cascade" }),
  channel: text("channel", { enum: ["email", "sms"] }).notNull(),
  messageId: text("message_id").notNull(),
  emailStatus: text("email_status", { enum: ["sending", "sent", "failed", "uncertain"] }),
  createdAt: text("created_at").notNull(),
});

export const requestFollowUps = sqliteTable("crm_request_follow_ups", {
  requestId: text("request_id").primaryKey().references(() => requests.id, { onDelete: "cascade" }),
  followUpDate: text("follow_up_date").notNull(),
  followUpTime: text("follow_up_time"),
  followUpReason: text("follow_up_reason").notNull(),
  source: text("source", { enum: ["manual", "intake", "qualification", "offer"] }).notNull().default("manual"),
  revision: text("revision").notNull(),
});

// En borttagen automatisk uppgift gäller bara den aktuella fasen i Min dag.
export const requestDayDismissals = sqliteTable("crm_request_day_dismissals", {
  requestId: text("request_id").primaryKey().references(() => requests.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["incoming", "matching"] }).notNull(),
  statusChangedAt: text("status_changed_at"),
  revision: text("revision").notNull(),
});

export const properties = sqliteTable("crm_properties", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").references(() => owners.id, { onDelete: "set null" }),
  address: text("address"),
  postalCode: text("postal_code"),
  city: text("city"),
  country: text("country"), // tomt/null = Sverige; sätts för utländska objekt
  squareMeters: real("square_meters"),
  bedrooms: integer("bedrooms"),
  beds: integer("beds"),
  bathrooms: integer("bathrooms"),
  furnished: integer("furnished", { mode: "boolean" }),
  kitchen: integer("kitchen", { mode: "boolean" }),
  garage: integer("garage", { mode: "boolean" }),
  broadband: integer("broadband", { mode: "boolean" }),
  egetBoende: integer("eget_boende", { mode: "boolean" }), // ej delat med andra
  washingMachines: integer("washing_machines"),
  dryers: integer("dryers"),
  dishwasher: integer("dishwasher", { mode: "boolean" }), // diskmaskin
  propertyType: text("property_type"), // hus | lagenhet | annat
  sharedLaundry: integer("shared_laundry", { mode: "boolean" }), // gemensam tvättstuga
  // Säkerhet: null = okänt, false = nej, true = ja (en tom ruta får aldrig betyda nej).
  smokeAlarm: integer("smoke_alarm", { mode: "boolean" }),
  fireExtinguisher: integer("fire_extinguisher", { mode: "boolean" }),
  burglarAlarm: integer("burglar_alarm", { mode: "boolean" }),
  fireplace: integer("fireplace", { mode: "boolean" }),
  parkingSpaces: integer("parking_spaces"), // antal p-platser (separat från garage)
  // Vad ingår i hyran — diskreta booleans + textfält för undantag
  allIncluded: integer("all_included", { mode: "boolean" }), // exakt allt ingår i hyran
  excludedNote: text("excluded_note"), // om något INTE ingår, vad?
  linensIncluded: integer("linens_included", { mode: "boolean" }), // sängkläder + handduk
  heatWaterIncluded: integer("heat_water_included", { mode: "boolean" }), // värme + varmvatten
  specialNote: text("special_note"), // något särskilt vi bör veta
  rentalRight: text("rental_right"), // ager | andrahand | okand; per bostad
  skick: text("skick"), // fritext: kondition/standard
  // Uthyrarens identitet (namn/typ/kontakt/betyg) bor i owners-tabellen — länkas via ownerId.
  // Objektet speglar dem aldrig längre; läsvägar hämtar via JOIN (mergeOwnerIntoProperty).
  rentIn: real("rent_in"),
  rentOut: real("rent_out"),
  availability: text("availability"),
  moveInFrom: text("move_in_from"),
  availableTo: text("available_to"),
  notes: text("notes"), // intern beskrivning — aldrig publik
  // Publik namngivning för listsidan/detaljsidan. publicName = redigerbar SEO-rubrik (sv),
  // slug = ren URL-nyckel (unik). Genereras deterministiskt om de lämnas tomma (se slug.ts).
  publicName: text("public_name"),
  slug: text("slug"),
  publicDescription: text("public_description"), // extern beskrivning (sv, källtext) — visas på hemsidan
  // Lokaliserade varianter av extern beskrivning/skick (AI-genererade på begäran, redigerbara).
  publicDescriptionEn: text("public_description_en"),
  publicDescriptionPl: text("public_description_pl"),
  skickEn: text("skick_en"),
  skickPl: text("skick_pl"),
  // "Vad ingår" — manuell lista (sv) + lokaliserade varianter.
  inclusions: text("inclusions", { mode: "json" }).$type<string[]>(),
  inclusionsEn: text("inclusions_en", { mode: "json" }).$type<string[]>(),
  inclusionsPl: text("inclusions_pl", { mode: "json" }).$type<string[]>(),
  // "Avstånd" — manuella platser med auto-räknat km/min (språkneutrala platsnamn).
  distances: text("distances", { mode: "json" }).$type<{ label: string; address?: string; km: number; minutes: number }[]>(),
  // Uthyrar-uppföljning bor i crm_owner_outreach (rundor) — inte längre speglat på objektet.
  links: text("links", { mode: "json" }).$type<string[]>(), // externa länkar (Airbnb/Qasa/Booking/övrigt)
  status: text("status").default("available"),
  published: integer("published", { mode: "boolean" }).default(false), // hemsidans publicering, utan att ändra uthyrningsstatus
  prospektPublished: integer("prospekt_published", { mode: "boolean" }).default(false), // delbar /prospekt-länk aktiv (oberoende av hemsidan/status)
  // Uthyrarens publiceringsgodkännande — bevis, skrivs aldrig om när satt.
  // Godkännandet är att annonsen FÅR visas online efter innehållskontroll.
  publishConsentAt: text("publish_consent_at"),
  publishConsentName: text("publish_consent_name"),
  publishConsentSource: text("publish_consent_source"), // web | sms | crm | hus
  publishConsentIp: text("publish_consent_ip"),
  // Intern kontroll av exakt den kundtext och de bilder som godkänts.
  contentReviewStatus: text("content_review_status").notNull().default("pending"),
  contentReviewHash: text("content_review_hash"),
  contentReviewReport: text("content_review_report", { mode: "json" }).$type<{ reasons: string[]; images: { id: string; key: string; suitable: boolean; reason: string }[]; version: number }>(),
  contentReviewedAt: text("content_reviewed_at"),
  contentReviewOriginal: text("content_review_original", { mode: "json" }).$type<Record<string, unknown>>(),
  autoPublishEnabled: integer("auto_publish_enabled", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_properties_content_review_idx").on(t.contentReviewStatus),
  index("crm_properties_city_idx").on(t.city),
  index("crm_properties_status_idx").on(t.status),
  index("crm_properties_move_in_from_idx").on(t.moveInFrom),
  index("crm_properties_beds_idx").on(t.beds),
  index("crm_properties_published_idx").on(t.published),
  index("crm_properties_owner_id_idx").on(t.ownerId),
  uniqueIndex("crm_properties_slug_idx").on(t.slug),
]);

// En separat, intern tillgänglighetskontroll per uthyrd bostad.
export const rentalReviews = sqliteTable("crm_rental_reviews", {
  propertyId: text("property_id").primaryKey().references(() => properties.id, { onDelete: "cascade" }),
  rentedSince: text("rented_since").notNull(),
  checkOn: text("check_on").notNull(),
  source: text("source").notNull(), // two_months | specified | postponed
}, (t) => [index("crm_rental_reviews_check_on_idx").on(t.checkOn)]);

// Kontaktrundor mot uthyrare — en episod per objekt, ofta utlöst av en förfrågan.
// Öppen runda = status ej i (bekraftad, nej). Driver "Följ upp uthyrare"-kön via nextFollowUpDate.
export const ownerOutreach = sqliteTable("crm_owner_outreach", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  ownerId: text("owner_id").references(() => owners.id, { onDelete: "set null" }), // denormaliserat för kö/visning
  requestId: text("request_id").references(() => requests.id, { onDelete: "set null" }), // valfri utlösare
  status: text("status").notNull().default("ej_kontaktad"), // ej_kontaktad | kontaktad | i_dialog | bekraftad | nej
  startedAt: text("started_at").default(sql`(datetime('now'))`),
  nextFollowUpDate: text("next_follow_up_date"),
  nextFollowUpTime: text("next_follow_up_time"), // HH:MM, valfritt
  nextFollowUpReason: text("next_follow_up_reason"),
  concludedAt: text("concluded_at"), // sätts när status → bekraftad/nej
  note: text("note"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_owner_outreach_property_id_idx").on(t.propertyId),
  index("crm_owner_outreach_owner_id_idx").on(t.ownerId),
  index("crm_owner_outreach_request_id_idx").on(t.requestId),
  index("crm_owner_outreach_next_follow_up_date_idx").on(t.nextFollowUpDate),
  index("crm_owner_outreach_status_idx").on(t.status),
]);

// Förslag/matchningar — kopplar en förfrågan till flera objekt (många-till-många)
export const matches = sqliteTable("crm_matches", {
  id: text("id").primaryKey(),
  requestId: text("request_id")
    .notNull()
    .references(() => requests.id, { onDelete: "cascade" }),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("suggested"), // suggested | sent | accepted | rejected
  matchScore: real("match_score"),
  sentAt: text("sent_at"),
  followUpDate: text("follow_up_date"), // jaga hyresvärd: när höra av sig igen
  followUpReason: text("follow_up_reason"), // kort anledning för uppföljningen
  // Scenariokalkyl för paret förfrågan × boende — bara antaganden lagras,
  // nyckeltalen räknas vid visning. Se src/lib/crm/kalkyl.ts.
  kalkyl: text("kalkyl", { mode: "json" }).$type<KalkylScenario[]>(),
  // Stämplade affärsvillkor — låses när erbjudandet skickas (offer*, stämpel = sentAt)
  // respektive när villkoren bekräftas med uthyraren (promised*, stämpel = promisedAt).
  // Objektets rentIn/rentOut kan ändras efteråt; dessa fält skrivs ALDRIG om.
  offerRentOut: real("offer_rent_out"), // pris till kund för denna affär, kr/mån
  offerStartDate: text("offer_start_date"),
  offerEndDate: text("offer_end_date"),
  offerOngoing: integer("offer_ongoing", { mode: "boolean" }), // löpande, som requests.endDateOngoing
  offerNote: text("offer_note"), // extern notis till kund — visas i erbjudandelänken
  promisedRentIn: real("promised_rent_in"), // hyra utlovad till uthyraren, kr/mån
  promisedStartDate: text("promised_start_date"),
  promisedEndDate: text("promised_end_date"),
  promisedConditions: text("promised_conditions"), // villkor mot uthyraren (uppsägning, städ …)
  promisedAt: text("promised_at"),
  notes: text("notes"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_matches_request_id_idx").on(t.requestId),
  index("crm_matches_property_id_idx").on(t.propertyId),
  index("crm_matches_status_idx").on(t.status),
  index("crm_matches_follow_up_date_idx").on(t.followUpDate),
]);

export const notes = sqliteTable("crm_notes", {
  id: text("id").primaryKey(),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  content: text("content").notNull(),
  authorId: text("author_id"),
  source: text("source").notNull().default("crm"), // crm | mcp — vem skapade raden
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_notes_company_id_idx").on(t.companyId),
]);

// En rad per företagsförfrågan som fått ett automatiskt kvalificeringsmejl.
// Den exakta Gmail-tråden gör att svar alltid kopplas till rätt förfrågan, även
// när samma företag har flera öppna behov samtidigt.
export const requestQualifications = sqliteTable("crm_request_qualifications", {
  requestId: text("request_id")
    .primaryKey()
    .references(() => requests.id, { onDelete: "cascade" }),
  companyId: text("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),
  contactId: text("contact_id").references(() => contacts.id, { onDelete: "set null" }),
  locale: text("locale").notNull().default("sv"),
  subject: text("subject").notNull(),
  status: text("status").notNull().default("sending"), // sending | pending | partial | complete | declined | failed
  provider: text("provider"), // gmail | resend
  providerMessageId: text("provider_message_id"),
  gmailMessageId: text("gmail_message_id"),
  gmailThreadId: text("gmail_thread_id"),
  sentAt: text("sent_at"),
  lastProcessedMessageId: text("last_processed_message_id"),
  lastReplyAt: text("last_reply_at"),
  attemptCount: integer("attempt_count").notNull().default(0),
  lastError: text("last_error"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_request_qualifications_company_id_idx").on(t.companyId),
  index("crm_request_qualifications_status_idx").on(t.status),
  index("crm_request_qualifications_thread_id_idx").on(t.gmailThreadId),
]);

export type Company = typeof companies.$inferSelect;
export type CompanyInsert = typeof companies.$inferInsert;
export type Integration = typeof integrations.$inferSelect;
export type IntegrationInsert = typeof integrations.$inferInsert;
export type Contact = typeof contacts.$inferSelect;
export type ContactInsert = typeof contacts.$inferInsert;
export type Owner = typeof owners.$inferSelect;
export type OwnerInsert = typeof owners.$inferInsert;
export type Request = typeof requests.$inferSelect;
export type RequestInsert = typeof requests.$inferInsert;
export type Property = typeof properties.$inferSelect;
export type PropertyInsert = typeof properties.$inferInsert;
export type Note = typeof notes.$inferSelect;
export type NoteInsert = typeof notes.$inferInsert;
export const propertyImages = sqliteTable("crm_property_images", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  key: text("key").notNull(), // R2 object key
  altText: text("alt_text", { mode: "json" }).$type<LocalizedString>(),
  // WebP-varianter för publika ytor (null tills de skapats — läsare faller då tillbaka på key).
  thumbKey: text("thumb_key"), // 800 px — listkort
  displayKey: text("display_key"), // 1600 px — galleri/detaljsida
  fileName: text("file_name"),
  sortOrder: integer("sort_order").default(0),
  isPrimary: integer("is_primary", { mode: "boolean" }).default(false), // huvudbild i prospekt/OG
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [index("crm_property_images_property_id_idx").on(t.propertyId)]);

// A durable notification for each StayOnSite web intake. The intake and this
// row are committed together, so an abandoned browser cannot lose the notice.
export const propertyIntakeNotifications = sqliteTable("crm_property_intake_notifications", {
  propertyId: text("property_id").primaryKey().references(() => properties.id, { onDelete: "cascade" }),
  ownerName: text("owner_name"),
  ownerPhone: text("owner_phone"),
  ownerEmail: text("owner_email"),
  ownerType: text("owner_type"),
  address: text("address"),
  city: text("city"),
  createdAt: text("created_at").notNull(),
  lastActivityAt: text("last_activity_at").notNull(),
  completedAt: text("completed_at"),
  failedImages: integer("failed_images").notNull().default(0),
  interruptedNotifiedAt: text("interrupted_notified_at"),
  completedNotifiedAt: text("completed_notified_at"),
  activeKind: text("active_kind"),
  messageSnapshot: text("message_snapshot"),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
  retryAfter: text("retry_after"),
}, (t) => [index("crm_property_intake_notifications_activity_idx").on(t.lastActivityAt)]);

export const propertyIntakeFollowUps = sqliteTable("crm_property_intake_follow_ups", {
  propertyId: text("property_id").primaryKey().references(() => properties.id, { onDelete: "cascade" }),
  source: text("source", { enum: ["hus", "stayonsite"] }).notNull(),
  status: text("status", { enum: ["checking", "waiting", "ready", "paused"] }).notNull().default("checking"),
  createdAt: text("created_at").notNull(),
  nextCheckAt: text("next_check_at"),
  nextFollowUpOn: text("next_follow_up_on"),
  assessment: text("assessment", { mode: "json" }).$type<{ missing: string[]; photoCount: number; replyId: string | null }>(),
  notice: text("notice", { mode: "json" }).$type<{ id: string; kind: "progress" | "reply" | "due" }>(),
  remindedOn: text("reminded_on"),
}, (t) => [index("crm_property_intake_follow_ups_check_idx").on(t.nextCheckAt)]);

// Kontaktlogg på objektnivå (kontakt med uthyrare om bostaden)
export const propertyNotes = sqliteTable("crm_property_notes", {
  id: text("id").primaryKey(),
  propertyId: text("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  content: text("content").notNull(),
  authorId: text("author_id"),
  source: text("source").notNull().default("crm"), // crm | mcp — vem skapade raden
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_property_notes_property_id_idx").on(t.propertyId),
]);

// Utkorg för iMessage/SMS: CRM:t köar meddelanden här, Mac-agenten
// (scripts/imessage-agent.mjs, launchd var 30:e sekund) skickar via Messages.app
// och rapporterar tillbaka status. queued → sending → sent | failed.
export const outboxMessages = sqliteTable("crm_outbox_messages", {
  id: text("id").primaryKey(),
  toPhone: text("to_phone").notNull(), // E.164
  body: text("body").notNull(),
  ownerId: text("owner_id"),
  contactId: text("contact_id"),
  status: text("status").notNull().default("queued"), // pending_publication | waiting_intake | draft | queued | sending | sent | failed | cancelled
  error: text("error"),
  replyToInboxIds: text("reply_to_inbox_ids", { mode: "json" }).$type<string[]>(),
  deliveredAt: text("delivered_at"), // enbart bekräftad leverans, annars null
  source: text("source").notNull().default("crm"), // crm | mcp — vem skapade raden
  createdAt: text("created_at").default(sql`(datetime('now'))`),
  sentAt: text("sent_at"),
}, (t) => [
  index("crm_outbox_messages_status_idx").on(t.status),
  index("crm_outbox_messages_to_phone_idx").on(t.toPhone),
]);

// Denormaliserat sökindex — en rad per sökbar entitet (company/request/property/note/contact).
// id = `${entityType}:${entityId}` så upserts blir idempotenta.
export const searchIndex = sqliteTable("crm_search_index", {
  id: text("id").primaryKey(),
  entityType: text("entity_type").notNull(), // company | request | property | note | contact
  entityId: text("entity_id").notNull(),
  companyId: text("company_id"),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  keywords: text("keywords").notNull(), // gemener, mellanslagsseparerat — söks med LIKE
  route: text("route").notNull(),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_search_index_entity_type_idx").on(t.entityType),
  index("crm_search_index_entity_id_idx").on(t.entityId),
  index("crm_search_index_company_id_idx").on(t.companyId),
  index("crm_search_index_updated_at_idx").on(t.updatedAt),
]);

export const emails = sqliteTable("crm_emails", {
  id: text("id").primaryKey(),
  companyId: text("company_id").references(() => companies.id, { onDelete: "cascade" }),
  requestId: text("request_id").references(() => requests.id, { onDelete: "set null" }),
  contactId: text("contact_id").references(() => contacts.id, { onDelete: "set null" }),
  ownerId: text("owner_id").references(() => owners.id, { onDelete: "set null" }),
  direction: text("direction").notNull(), // 'out' | 'in'
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  html: text("html"),
  fromEmail: text("from_email").notNull(),
  toEmail: text("to_email").notNull(),
  authorId: text("author_id"),   // crm_user id för utgående/manuell loggning
  resendId: text("resend_id"),
  gmailMessageId: text("gmail_message_id"),
  gmailThreadId: text("gmail_thread_id"),
  isRead: integer("is_read", { mode: "boolean" }).default(true),
  sentAt: text("sent_at").notNull(),
}, (t) => [
  index("crm_emails_company_id_idx").on(t.companyId),
  index("crm_emails_request_id_idx").on(t.requestId),
  index("crm_emails_owner_id_idx").on(t.ownerId),
  index("crm_emails_sent_at_idx").on(t.sentAt),
  index("crm_emails_gmail_thread_id_idx").on(t.gmailThreadId),
  // Idempotent Gmail-synk: samma meddelande får aldrig dubblas. NULL (utgående/manuella
  // mejl utan gmail-id) räknas som distinkta i SQLite, så de krockar inte.
  uniqueIndex("crm_emails_gmail_message_id_unique_idx").on(t.gmailMessageId),
]);

// Bakgrundssynk av Gmail: var den inkrementella synken senast slutade (Gmails
// historik-id) per brevlåda, plus senaste körning för statusraden i Min dag.
export const gmailSyncState = sqliteTable("crm_gmail_sync_state", {
  mailbox: text("mailbox").primaryKey(),
  historyId: text("history_id"),
  // Första synken/återhämtningen tar flera körningar om brevlådan är stor: mejl
  // efter den här tidpunkten återstår att gå igenom.
  backfillAfter: text("backfill_after"),
  lastRunAt: text("last_run_at"),
  lastSuccessAt: text("last_success_at"),
  lastError: text("last_error"),
  lastImported: integer("last_imported").default(0).notNull(),
  updatedAt: text("updated_at").default(sql`(datetime('now'))`),
});

// Okända avsändare på en domän som hör till ett känt företag. Kopplas aldrig
// automatiskt — Kajsa väljer "koppla till företag" eller "ignorera" i Min dag.
export const emailSenderSuggestions = sqliteTable("crm_email_sender_suggestions", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name"),
  domain: text("domain").notNull(),
  companyIds: text("company_ids", { mode: "json" }).$type<string[]>().notNull(),
  status: text("status").default("pending").notNull(), // pending | linked | ignored
  messageCount: integer("message_count").default(1).notNull(),
  lastGmailMessageId: text("last_gmail_message_id"),
  lastGmailThreadId: text("last_gmail_thread_id"),
  lastSubject: text("last_subject"),
  lastSnippet: text("last_snippet"),
  lastSeenAt: text("last_seen_at").notNull(),
  resolvedContactId: text("resolved_contact_id").references(() => contacts.id, { onDelete: "set null" }),
  resolvedAt: text("resolved_at"),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  uniqueIndex("crm_email_sender_suggestions_email_unique_idx").on(t.email),
  index("crm_email_sender_suggestions_status_idx").on(t.status),
]);

export type GmailSyncState = typeof gmailSyncState.$inferSelect;
export type EmailSenderSuggestion = typeof emailSenderSuggestions.$inferSelect;

// A landlord thread is enrolled explicitly. Matching an email address alone
// must never cause the agent to answer unrelated correspondence.
export const landlordDialogs = sqliteTable("crm_landlord_dialogs", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
  propertyId: text("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  gmailThreadId: text("gmail_thread_id").notNull(),
  landlordEmail: text("landlord_email").notNull(),
  enrolledAt: text("enrolled_at").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
  lastSeenFingerprint: text("last_seen_fingerprint"),
  lastCheckedAt: text("last_checked_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (t) => [
  uniqueIndex("crm_landlord_dialogs_thread_unique").on(t.gmailThreadId),
  index("crm_landlord_dialogs_property_idx").on(t.propertyId),
]);

// Each incoming Gmail message can be claimed at most once. A send whose
// outcome is uncertain is left for review, never sent again automatically.
export const landlordReplyRuns = sqliteTable("crm_landlord_reply_runs", {
  gmailMessageId: text("gmail_message_id").primaryKey(),
  dialogId: text("dialog_id").notNull().references(() => landlordDialogs.id, { onDelete: "cascade" }),
  status: text("status").notNull(), // claimed | sending | sent | needs_review | send_uncertain | resolved
  draftBody: text("draft_body"),
  outboundGmailMessageId: text("outbound_gmail_message_id"),
  attachmentsNeedReview: integer("attachments_need_review", { mode: "boolean" }).notNull().default(false),
  reviewNoticeAttemptedAt: text("review_notice_attempted_at"),
  followUpNoticeSentAt: text("follow_up_notice_sent_at"),
  error: text("error"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (t) => [index("crm_landlord_reply_runs_status_idx").on(t.status)]);

export const landlordAgentHealth = sqliteTable("crm_landlord_agent_health", {
  id: text("id").primaryKey(),
  lastSuccessAt: text("last_success_at"),
  lastErrorAt: text("last_error_at"),
  failureStartedAt: text("failure_started_at"),
  alertSentAt: text("alert_sent_at"),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
});

export const landlordSmsDialogs = sqliteTable("crm_landlord_sms_dialogs", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => owners.id, { onDelete: "cascade" }),
  propertyId: text("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  phone: text("phone").notNull(),
  enrolledAt: text("enrolled_at").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  lastCheckedAt: text("last_checked_at"),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (t) => [uniqueIndex("crm_landlord_sms_dialogs_phone_unique").on(t.phone)]);

// The Mac agent provides direct/group metadata from Messages. Rows without
// this proof must never receive an automatic SMS reply.
export const landlordSmsReceipts = sqliteTable("crm_landlord_sms_receipts", {
  guid: text("guid").primaryKey(),
  conversationKind: text("conversation_kind").notNull(),
  attachmentCount: integer("attachment_count").notNull().default(0),
});

export const landlordSmsRuns = sqliteTable("crm_landlord_sms_runs", {
  inboxGuid: text("inbox_guid").primaryKey(),
  dialogId: text("dialog_id").notNull().references(() => landlordSmsDialogs.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  outboxId: text("outbox_id"),
  error: text("error"),
  reviewNoticeSentAt: text("review_notice_sent_at"),
  attachmentsNeedReview: integer("attachments_need_review", { mode: "boolean" }).notNull().default(false),
  attachmentNoticeSentAt: text("attachment_notice_sent_at"),
  followUpNoticeSentAt: text("follow_up_notice_sent_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const landlordImageCandidates = sqliteTable("crm_landlord_image_candidates", {
  id: text("id").primaryKey(),
  propertyId: text("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  gmailMessageId: text("gmail_message_id").notNull(),
  replyRunId: text("reply_run_id").notNull(),
  attachmentId: text("attachment_id").notNull(),
  fileName: text("file_name").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  status: text("status").notNull().default("pending"), // pending | imported | needs_review
  objectKey: text("object_key"),
  error: text("error"),
  reviewNoticeSentAt: text("review_notice_sent_at"),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
}, (t) => [
  uniqueIndex("crm_landlord_image_candidates_unique").on(t.gmailMessageId, t.attachmentId),
  index("crm_landlord_image_candidates_status").on(t.status),
]);

export const landlordPropertyLocks = sqliteTable("crm_landlord_property_locks", {
  propertyId: text("property_id").primaryKey(),
  leaseToken: text("lease_token"),
  leaseUntil: text("lease_until"),
});

export type Match = typeof matches.$inferSelect;
export type MatchInsert = typeof matches.$inferInsert;
export type PropertyImage = typeof propertyImages.$inferSelect;
export type PropertyNote = typeof propertyNotes.$inferSelect;
export type User = typeof users.$inferSelect;
export type SearchIndexRow = typeof searchIndex.$inferSelect;
export type SearchIndexInsert = typeof searchIndex.$inferInsert;
export type Email = typeof emails.$inferSelect;
export type EmailInsert = typeof emails.$inferInsert;
export type OwnerOutreach = typeof ownerOutreach.$inferSelect;
export type OwnerOutreachInsert = typeof ownerOutreach.$inferInsert;

// Inkommande iMessage/SMS-svar: Mac-agenten läser ~/Library/Messages/chat.db och
// postar hit — ENDAST avsändare vars nummer redan finns i CRM:et (ägare/kontakter),
// övriga meddelanden lämnas orörda på Macen. guid = chat.db:s meddelande-guid →
// idempotent ingest (unikt index). Visas i Min dag ("Svar") och på korten.
export const inboxMessages = sqliteTable("crm_inbox_messages", {
  id: text("id").primaryKey(),
  guid: text("guid").notNull(),
  fromPhone: text("from_phone").notNull(), // E.164 — motpartens nummer oavsett riktning
  body: text("body").notNull(),
  service: text("service"), // iMessage | SMS
  direction: text("direction").notNull().default("in"), // in = från kontakten | out = Kajsas svar (från Messages)
  sentAt: text("sent_at").notNull(), // när meddelandet togs emot/skickades (ISO, från Apple-epoch)
  ownerId: text("owner_id"), // matchad uthyrare (lös referens — FK är av i libSQL)
  contactId: text("contact_id"),
  companyId: text("company_id"), // via matchad kontakt
  isRead: integer("is_read", { mode: "boolean" }).default(false).notNull(),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  uniqueIndex("crm_inbox_messages_guid_idx").on(t.guid),
  index("crm_inbox_messages_from_phone_idx").on(t.fromPhone),
  index("crm_inbox_messages_is_read_idx").on(t.isRead),
  index("crm_inbox_messages_owner_id_idx").on(t.ownerId),
  index("crm_inbox_messages_company_id_idx").on(t.companyId),
  index("crm_inbox_messages_sent_at_idx").on(t.sentAt),
]);

export type InboxMessage = typeof inboxMessages.$inferSelect;
export type InboxMessageInsert = typeof inboxMessages.$inferInsert;

// Tokeniserade externa länkar — kundens erbjudandesida (/erbjudande/<token>) och
// uthyrarens sida (fas 3). token = nanoid(32) och ÄR behörigheten: den som har
// länken ser sin projektion av affären. En aktiv länk per (audience, ärende);
// rotation = återkalla + skapa ny. Lösa referenser — FK är av i libSQL, radering
// sker via cascade-delete.ts.
export const shareLinks = sqliteTable("crm_share_links", {
  id: text("id").primaryKey(),
  token: text("token").notNull(), // nanoid(32) — URL-kapabilitet, delas aldrig upp per fält
  audience: text("audience").notNull(), // tenant | landlord
  requestId: text("request_id"), // kundlänk: satt. Fristående uthyrarlänk: null.
  matchId: text("match_id"), // satt för affärsknuten uthyrarlänk (visar villkoren för en affär)
  ownerId: text("owner_id"), // uthyraren som en fristående eller affärsknuten länk utfärdats till
  createdBy: text("created_by"), // crm_users.id | system:hus-upload
  revokedAt: text("revoked_at"), // null = aktiv
  expiresAt: text("expires_at"), // valfri TTL
  lastViewedAt: text("last_viewed_at"),
  viewCount: integer("view_count").default(0).notNull(),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  uniqueIndex("crm_share_links_token_idx").on(t.token),
  index("crm_share_links_request_id_idx").on(t.requestId),
  index("crm_share_links_match_id_idx").on(t.matchId),
  index("crm_share_links_owner_id_idx").on(t.ownerId),
]);

export type ShareLink = typeof shareLinks.$inferSelect;
export type ShareLinkInsert = typeof shareLinks.$inferInsert;

// Signerade avtal: kundens uppdragsbekräftelse (request-scope, gate i erbjudandelänken)
// och uthyrarens uthyrningsuppdrag (owner+property-scope, fas 3). Avtalstexterna
// versioneras i kod (src/lib/crm/avtal.ts). Där anges också vilka tidigare
// versioner som fortsätter gälla. Raden är ett bevis: skrivs aldrig om, bara till.
export const agreementAcceptances = sqliteTable("crm_agreement_acceptances", {
  id: text("id").primaryKey(),
  agreementType: text("agreement_type").notNull(), // uppdragsbekraftelse | uthyrningsuppdrag
  version: text("version").notNull(), // godkänd textversion; giltighet enligt avtal.ts
  requestId: text("request_id"), // förfrågan som godkännandet gäller
  companyId: text("company_id"), // AVTALSSCOPE kund: uppdragsbekräftelsen gäller företaget i 12 mån
  ownerId: text("owner_id"), // uthyrare som godkänt; äldre uppdrag kunde gälla hela uthyraren
  propertyId: text("property_id"), // bostad vid affärs- eller publiceringsgodkännande
  shareLinkId: text("share_link_id"), // via vilken länk godkännandet gjordes
  acceptedName: text("accepted_name").notNull(), // namnet parten skrev vid godkännandet
  acceptedAt: text("accepted_at").notNull(), // ISO-stämpel
  userAgent: text("user_agent"),
  ip: text("ip"), // klientens IP vid godkännandet (bevissäkring — nämns i avtalsfoten)
  language: text("language"), // sv | en — vilken språkversion som visades vid godkännandet
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_agreement_acceptances_request_id_idx").on(t.requestId),
  index("crm_agreement_acceptances_company_id_idx").on(t.companyId),
  index("crm_agreement_acceptances_owner_id_idx").on(t.ownerId),
  index("crm_agreement_acceptances_type_idx").on(t.agreementType),
]);

export type AgreementAcceptance = typeof agreementAcceptances.$inferSelect;
export type AgreementAcceptanceInsert = typeof agreementAcceptances.$inferInsert;

// Påminnelselogg för osignerade uthyrningsuppdrag från bostadsregistreringen.
// Del 2 av formuläret (signeringen) kan hoppas över — cron:en
// app/api/cron/agreement-reminders skickar då påminnelser med signeringslänken
// och loggar varje utskick här. Raderna skrivs aldrig om, bara till.
// Lösa referenser — FK är av i libSQL, radering via cascade-delete.ts.
export const agreementReminders = sqliteTable("crm_agreement_reminders", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  shareLinkId: text("share_link_id"),
  channel: text("channel").notNull(), // email | crm_followup (uthyrare utan e-post → uppföljningskön)
  recipient: text("recipient"), // e-postadressen vid channel=email
  reminderNo: integer("reminder_no").notNull(), // 1 | 2 — max två påminnelser per uthyrare
  sentAt: text("sent_at").notNull(),
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_agreement_reminders_owner_id_idx").on(t.ownerId),
]);

export type AgreementReminder = typeof agreementReminders.$inferSelect;
export type AgreementReminderInsert = typeof agreementReminders.$inferInsert;

// Händelselogg per affär — varje omstämpling av villkor sparas med en KOPIA av
// värdena. Förhandlingen snurrar (pris, löptid, vad som ingår) mellan visning
// och slutgiltigt avtal; loggen är spåret som visar vad som erbjöds/lovades när.
// Raderna skrivs aldrig om, bara till. Lösa referenser — radering via cascade-delete.ts.
export const matchEvents = sqliteTable("crm_match_events", {
  id: text("id").primaryKey(),
  matchId: text("match_id").notNull(),
  requestId: text("request_id"), // denormaliserat för tidslinje per förfrågan
  actor: text("actor").notNull(), // internal | tenant | landlord
  type: text("type").notNull(), // offer_terms | promised_terms | ...
  data: text("data", { mode: "json" }).$type<Record<string, unknown>>(), // kopia av villkoren vid stämplingen
  createdAt: text("created_at").default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_match_events_match_id_idx").on(t.matchId),
  index("crm_match_events_request_id_idx").on(t.requestId),
]);

export type MatchEvent = typeof matchEvents.$inferSelect;
export type MatchEventInsert = typeof matchEvents.$inferInsert;

// Fakturaplanen gäller en bokning. Objektets status räcker inte som underlag.
// Ändringar påverkar nya perioder, aldrig redan granskade/skickade underlag.
export const billingPlans = sqliteTable("crm_billing_plans", {
  id: text("id").primaryKey(),
  companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "restrict" }),
  requestId: text("request_id").references(() => requests.id, { onDelete: "restrict" }),
  propertyId: text("property_id").references(() => properties.id, { onDelete: "restrict" }),
  sourceKey: text("source_key"),
  accommodation: text("accommodation").notNull(),
  customerNumber: text("customer_number").notNull(),
  monthlyAmountMinor: integer("monthly_amount_minor").notNull(),
  vatRate: integer("vat_rate").notNull(),
  vatIncluded: integer("vat_included", { mode: "boolean" }).notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date"),
  firstBillingMonth: text("first_billing_month").notNull(),
  paymentTermsDays: integer("payment_terms_days").notNull(),
  reference: text("reference").notNull().default(""),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  version: integer("version").notNull().default(1),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [
  index("crm_billing_plans_company_id_idx").on(t.companyId),
  uniqueIndex("crm_billing_plans_source_key_idx").on(t.sourceKey),
]);

export const billingPeriods = sqliteTable("crm_billing_periods", {
  id: text("id").primaryKey(),
  planId: text("plan_id").notNull().references(() => billingPlans.id, { onDelete: "restrict" }),
  month: text("month").notNull(),
  status: text("status").$type<BillingPeriodState>().notNull(),
  externalReference: text("external_reference").notNull(),
  snapshot: text("snapshot", { mode: "json" }).$type<BillingSnapshot>().notNull(),
  reviewId: text("review_id").notNull(),
  reviewedBy: text("reviewed_by").notNull(),
  reviewExpiresAt: text("review_expires_at").notNull(),
  invoiceNumber: text("invoice_number"),
  invoiceUrl: text("invoice_url"),
  invoiceTotalMinor: integer("invoice_total_minor"),
  lastError: text("last_error"),
  createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
  updatedAt: text("updated_at").notNull().default(sql`(datetime('now'))`),
}, (t) => [
  uniqueIndex("crm_billing_periods_plan_month_idx").on(t.planId, t.month),
  uniqueIndex("crm_billing_periods_reference_idx").on(t.externalReference),
  index("crm_billing_periods_plan_id_idx").on(t.planId),
]);

export type BillingPlan = typeof billingPlans.$inferSelect;
export type BillingPeriod = typeof billingPeriods.$inferSelect;
