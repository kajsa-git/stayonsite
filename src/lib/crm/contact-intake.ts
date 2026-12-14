import { validYmd } from "./rental-review-date";
import { formatMonthlyBudget, parseMonthlyBudget } from "@/lib/monthly-budget";
import { remindRequest } from "./request-follow-ups";
import { hasManualLandlordReminder } from "./landlord-day-queue";
import { desc, eq, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { timeStockholm, todayStockholm } from "./date";
import { cleanScrapedSiteName, normalizeCompanyName, privatePersonLabel } from "./company-name";
import { db } from "./db";
import { normalizePhoneForStorage } from "./phone-links";
import { safeFetchPublic } from "./safe-fetch";
import {
  companies,
  contacts,
  owners,
  requests,
  type Company,
  type Contact,
  type Owner,
  type Property,
  type Request,
} from "./schema";
import { indexCompany, indexContact, indexOwner, indexRequest } from "./search-index";
import { isProvisionalWebOwner } from "./provisional-owner";

export type WebSubmission = {
  formType: "hero-intent" | "inquiry" | "homeowner" | "lp-homeowner" | "lp-corporate" | "project-brief";
  locale: "sv" | "en" | "pl";
  page: string;
  source?: string;
  fields: Record<string, string>;
  utmParams?: Record<string, string>;
  adsConsent?: "granted" | "denied";
};

function clean(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
}

function int(value: unknown): number | null {
  const text = clean(value);
  if (!text) return null;
  const n = parseInt(text, 10);
  return Number.isFinite(n) ? n : null;
}

function today() {
  return todayStockholm();
}

function utmLine(submission: WebSubmission) {
  if (!submission.utmParams || Object.keys(submission.utmParams).length === 0) return null;
  return Object.entries(submission.utmParams).map(([k, v]) => `${k}=${v}`).join(", ");
}

function sourceNotes(submission: WebSubmission, extra: Array<string | null | undefined> = []) {
  return [
    `Inkommen från webb (${submission.formType})`,
    submission.source ? `Källa: ${submission.source}` : null,
    `Sida: ${submission.page}`,
    `Språk: ${submission.locale}`,
    utmLine(submission) ? `UTM: ${utmLine(submission)}` : null,
    ...extra,
  ].filter(Boolean).join("\n");
}

const PROJECT_BRIEF_LABELS: Record<string, string> = {
  projectLocations: "Projektorter/arbetsplats",
  people: "Antal personer",
  moveInDate: "Inflyttningsdatum",
  endDate: "Preliminärt slutdatum",
  maximumCommuteMinutes: "Maximal pendlingstid",
  parking: "Parkering/servicebilar",
  roomPreference: "Rumstyp",
  includedServices: "Krav på boendet",
  rotation: "Rotation/volymändringar",
  budget: "Budget",
  legalCompany: "Juridiskt bolag",
  invoiceReference: "Fakturareferens",
  contactName: "Kontaktperson",
};

function projectBriefNote(submission: WebSubmission) {
  if (submission.formType !== "project-brief") return null;
  const rows = Object.entries(PROJECT_BRIEF_LABELS)
    .map(([key, label]) => {
      const value = clean(submission.fields[key]);
      return value ? `${label}: ${value}` : null;
    })
    .filter(Boolean);
  return rows.length ? ["Projektbrief", ...rows].join("\n") : null;
}

function appendNote(existing: string | null, note: string) {
  if (!existing) return note;
  if (existing.includes(note)) return existing;
  return `${existing}\n\n${note}`;
}

// Privata mejlleverantörer — deras sajter får aldrig skrapas som företagsnamn
// (annars döps företaget till "Gmail"/"Outlook", hänt t.o.m. 2026-08-22).
// Träff → fallback på hela mejladressen, där t.ex. "orustindustri@hotmail.se"
// åtminstone är igenkännbar.
const FREEMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com",
  "hotmail.com", "hotmail.se", "hotmail.co.uk", "hotmail.de",
  "outlook.com", "outlook.se", "outlook.de", "live.com", "live.se", "msn.com",
  "icloud.com", "me.com", "mac.com",
  "yahoo.com", "yahoo.se", "yahoo.co.uk", "ymail.com",
  "protonmail.com", "proton.me", "pm.me",
  "telia.com", "telia.se", "bredband.net", "comhem.se", "tele2.se",
  "bahnhof.se", "spray.se", "passagen.se", "swipnet.se", "glocalnet.net",
  "aol.com", "gmx.com", "gmx.de", "mail.com", "fastmail.com", "yandex.com",
]);

export function isFreemailDomain(domain: string): boolean {
  return FREEMAIL_DOMAINS.has(domain.trim().toLowerCase());
}

async function scrapeCompanyName(domain: string): Promise<string | null> {
  try {
    // domain kommer från en e-postadress (user-input) → SSRF-skyddad fetch:
    // blockerar privata/loopback/link-local-mål, bara-IP och redirect-till-intern.
    const res = await safeFetchPublic(`https://${domain}`, {
      signal: AbortSignal.timeout(3000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; StayOnSite/1.0)" },
    });
    const html = await res.text();
    const ogSiteName = html.match(/<meta[^>]+property="og:site_name"[^>]+content="([^"]{1,120})"/i)?.[1]
      ?? html.match(/<meta[^>]+content="([^"]{1,120})"[^>]+property="og:site_name"/i)?.[1];
    const title = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1];
    return cleanScrapedSiteName(ogSiteName, domain, "og:site_name") ?? cleanScrapedSiteName(title, domain, "title");
  } catch {
    return null;
  }
}

async function companyNameFrom(email: string | null, phone: string | null): Promise<string> {
  const domain = email?.split("@")[1]?.toLowerCase();
  if (domain) {
    if (isFreemailDomain(domain)) return `Webbförfrågan · ${email}`;
    const scraped = await scrapeCompanyName(domain);
    if (scraped) return scraped;
    return `Webbförfrågan · ${domain}`;
  }
  if (phone) return `Webbförfrågan · ${phone}`;
  return "Webbförfrågan";
}

// Fältet "Företag" är fritext: "Privat", "Nej", "000" blir en tydlig
// privatpersonsetikett i stället för ett falskt bolag — utom när mejlen är en
// bolagsdomän, då försöker vi hitta bolagets namn som vanligt.
async function companyNameFor({ companyName, name, email, phone }: {
  companyName?: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
}): Promise<string> {
  const typed = normalizeCompanyName(companyName);
  if (typed) return typed;
  const domain = email?.split("@")[1]?.toLowerCase();
  if (companyName && (!domain || isFreemailDomain(domain))) return privatePersonLabel({ name, email, phone });
  return companyNameFrom(email, phone);
}

async function findCompanyByContact(email: string | null, phone: string | null) {
  if (!email && !phone) return null;
  const conditions = [email ? eq(contacts.email, email) : null, phone ? eq(contacts.phone, phone) : null].filter(Boolean);
  const [row] = await db
    .select({ contact: contacts, company: companies })
    .from(contacts)
    .innerJoin(companies, eq(contacts.companyId, companies.id))
    .where(or(...conditions))
    .limit(1);
  return row ?? null;
}

// En återkommande kund matchas på mejl eller telefon. Uppgifter som saknas på
// den befintliga kontakten fylls i från den nya förfrågan; ifyllda värden skrivs
// aldrig över (de kan vara rättade för hand i CRM:et).
async function fillMissingContactFields(
  contact: Contact,
  submitted: { email: string | null; phone: string | null; name?: string | null },
): Promise<Contact> {
  const patch: Partial<Pick<Contact, "email" | "phone" | "name">> = {};
  if (!contact.email && submitted.email) patch.email = submitted.email;
  if (!contact.phone && submitted.phone) patch.phone = submitted.phone;
  if (!contact.name && submitted.name) patch.name = submitted.name;
  if (Object.keys(patch).length === 0) return contact;
  const [updated] = await db.update(contacts).set(patch).where(eq(contacts.id, contact.id)).returning();
  return updated ?? contact;
}

async function ensureCompanyAndContact({
  email,
  phone: rawPhone,
  name,
  companyName,
  submission,
}: {
  email: string | null;
  phone: string | null;
  name?: string | null;
  companyName?: string | null;
  submission: WebSubmission;
}) {
  // Normalisera till E.164 innan både matchning och skrivning — annars missar
  // findCompanyByContact befintliga kontakter vars nummer redan är normaliserade.
  const phone = normalizePhoneForStorage(rawPhone);
  const existing = await findCompanyByContact(email, phone);
  if (existing) {
    return { company: existing.company, contact: await fillMissingContactFields(existing.contact, { email, phone, name }) };
  }

  const companyId = nanoid();
  const [company] = await db
    .insert(companies)
    .values({
      id: companyId,
      name: await companyNameFor({ companyName, name: name ?? null, email, phone }),
      leadSource: "webb",
      languages: [submission.locale],
    })
    .returning();

  let contact: Contact | null = null;
  if (email || phone || name) {
    const [row] = await db
      .insert(contacts)
      .values({
        id: nanoid(),
        companyId,
        name: name ?? null,
        email,
        phone,
        isPrimary: true,
      })
      .returning();
    contact = row;
  }

  return { company, contact };
}

// Valfria fält i snabbformuläret: önskad inflytt (ÅÅÅÅ-MM-DD) och budget per månad.
// Bara SEK-budget sparas i budgetMax; EUR hamnar i anteckningen med valutan.
export function quickBriefExtras(f: Record<string, string | undefined>) {
  const moveIn = clean(f.fran);
  const startDate = validYmd(moveIn) ? moveIn : null;
  const budget = parseMonthlyBudget(f.budget);
  const budgetCurrency: "SEK" | "EUR" = clean(f.budget_valuta) === "EUR" ? "EUR" : "SEK";
  return { startDate, budgetAmount: budget?.max ?? null, budgetMin: budget?.min ?? null, budgetCurrency };
}

async function nextRequestNumber() {
  const [latest] = await db.select({ requestNumber: requests.requestNumber }).from(requests).orderBy(desc(requests.requestNumber)).limit(1);
  return (latest?.requestNumber ?? 0) + 1;
}

async function createCompanyRequest(
  submission: WebSubmission,
): Promise<{ company: Company; contact: Contact | null; request: Request }> {
  const f = submission.fields;
  const city = clean(f.ort) ?? clean(f.city) ?? clean(f.projectLocations);
  const persons = int(f.antal_personer) ?? int(f.people);
  const email = clean(f.email) ?? (clean(f.kontakt)?.includes("@") ? clean(f.kontakt) : null);
  const phone = clean(f.phone) ?? (clean(f.kontakt)?.includes("@") ? null : clean(f.kontakt));
  const contactName = clean(f.contactName) ?? clean(f.name);
  const isProjectBrief = submission.formType === "project-brief";
  const companyName = clean(f.company) ?? clean(f.legalCompany);
  const message = clean(f.message);
  const workplace = clean(f.arbetsplats);
  const rentalPeriod = clean(f.rentalPeriod) ?? clean(f.hyrestid);
  // A project brief allows ranges, foreign currencies and per-person amounts.
  // Keep the original budget in the note. Only the quick form has a monthly total.
  const { startDate, budgetAmount, budgetMin, budgetCurrency } = quickBriefExtras(
    isProjectBrief ? { fran: f.moveInDate } : f,
  );
  const end = clean(f.endDate);
  const endDate = validYmd(end) && startDate && end >= startDate ? end : null;

  const { company, contact } = await ensureCompanyAndContact({
    email,
    phone,
    name: contactName,
    companyName,
    submission,
  });

  const requestNumber = await nextRequestNumber();
  const [request] = await db
    .insert(requests)
    .values({
      id: nanoid(),
      requestNumber,
      companyId: company.id,
      contactId: contact?.id ?? null,
      city,
      addressQuery: workplace,
      persons,
      startDate,
      endDate,
      budgetMax: budgetCurrency === "SEK" ? budgetAmount : null,
      gclid: submission.adsConsent === "granted" ? clean(submission.utmParams?.gclid) : null,
      gclidCapturedAt: submission.adsConsent === "granted" && submission.utmParams?.gclid
        ? new Date().toISOString() : null,
      gadsConsent: submission.adsConsent ?? null,
      gadsConsentCapturedAt: submission.adsConsent ? new Date().toISOString() : null,
      status: "incoming",
      billingProjectId: String(requestNumber),
      notes: sourceNotes(submission, [
        projectBriefNote(submission),
        companyName && !normalizeCompanyName(companyName) ? `Angivet i fältet Företag: ${companyName}` : null,
        clean(f.contractParty) ? `Avtalspart: ${clean(f.contractParty)}` : null,
        rentalPeriod ? `Hyresperiod: ${rentalPeriod}` : null,
        workplace ? `Arbetsplats: ${workplace}` : null,
        clean(f.objekt) ? `Gäller boende: ${clean(f.objekt)}` : null,
        !isProjectBrief && startDate ? `Önskad inflytt: ${startDate}` : null,
        budgetAmount ? `Budget per månad: ${formatMonthlyBudget({ min: budgetMin, max: budgetAmount })} ${budgetCurrency}` : null,
        message ? `Meddelande:\n${message}` : null,
        email ? `E-post: ${email}` : null,
        phone ? `Telefon: ${phone}` : null,
      ]),
      statusChangedAt: new Date().toISOString(),
    })
    .returning();

  await remindRequest(db, request.id, {
    date: today(), time: timeStockholm(), reason: `Ny webbförfrågan #${requestNumber}`,
  });

  await Promise.all([
    indexCompany(company.id),
    contact ? indexContact(contact.id) : Promise.resolve(),
    indexRequest(request.id),
  ]);

  return { company, contact, request };
}

async function findOwner(email: string | null, phone: string | null, fallbackPhone?: string | null, submittedName?: string | null): Promise<Owner | null> {
  const phoneCandidates = [...new Set([phone, fallbackPhone].filter(Boolean))] as string[];
  if (!email && phoneCandidates.length === 0) return null;
  const conditions = [
    email ? eq(owners.email, email) : null,
    ...phoneCandidates.map((candidate) => eq(owners.phone, candidate)),
  ].filter(Boolean);
  const candidates = await db
    .select()
    .from(owners)
    .where(or(...conditions));
  const normalize = (value: string) => value.normalize("NFKC").trim().toLocaleLowerCase("sv").replace(/\s+/g, " ");
  const emailMatch = candidates.find((owner) => email && owner.email && normalize(owner.email) === normalize(email));
  if (emailMatch) return emailMatch;
  const nameMatch = candidates.find((owner) => submittedName && owner.phone && phoneCandidates.includes(owner.phone) && normalize(owner.name) === normalize(submittedName));
  if (nameMatch) return nameMatch;
  if (!submittedName && !email) {
    const pending = candidates.filter((owner) => owner.phone && phoneCandidates.includes(owner.phone) && isProvisionalWebOwner(owner));
    if (pending.length === 1) return pending[0];
  }
  return null;
}

async function markOwnerForWebFollowUp(
  owner: Owner,
  submission: WebSubmission,
  contact: { email: string | null; phone: string | null },
): Promise<Owner> {
  const keepBooked = await hasManualLandlordReminder(db, "owner", owner.id, owner.followUpDate);
  const [updated] = await db
    .update(owners)
    .set({
      email: contact.email ?? owner.email,
      phone: contact.phone ?? owner.phone,
      ...(keepBooked ? {} : { followUpDate: today(), followUpTime: null, followUpReason: "Ny husägare från webb" }),
      notes: appendNote(owner.notes, sourceNotes(submission, [
        clean(submission.fields.bedrooms) ? `Sovrum: ${clean(submission.fields.bedrooms)}` : null,
        clean(submission.fields.postalCode) ? `Postnummer: ${clean(submission.fields.postalCode)}` : null,
        clean(submission.fields.city) ? `Ort: ${clean(submission.fields.city)}` : null,
      ])),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(owners.id, owner.id))
    .returning();

  return updated ?? owner;
}

async function createHomeownerLead(
  submission: WebSubmission,
): Promise<{ owner: Owner; property: Property | null }> {
  const f = submission.fields;
  const email = clean(f.email);
  const rawPhone = clean(f.phone);
  const phone = normalizePhoneForStorage(rawPhone);
  const name = clean(f.name) ?? (phone ? `Husägare · ${phone}` : "Husägare från webb");
  const leadDetails = [
    clean(f.bedrooms) ? `Sovrum: ${clean(f.bedrooms)}` : null,
    clean(f.postalCode) ? `Postnummer: ${clean(f.postalCode)}` : null,
    clean(f.city) ? `Ort: ${clean(f.city)}` : null,
  ];

  let owner = await findOwner(email, phone, rawPhone, clean(f.name));
  if (!owner) {
    const [row] = await db
      .insert(owners)
      .values({
        id: nanoid(),
        ownerType: "privatperson",
        ownerArrangement: "direkt",
        name,
        phone,
        email,
        followUpDate: today(),
        followUpReason: "Ny husägare från webb",
        notes: sourceNotes(submission, leadDetails),
      })
      .returning();
    owner = row;
  } else {
    owner = await markOwnerForWebFollowUp(owner, submission, { email, phone });
  }

  // The short enquiry is a landlord follow-up, not an addressless property.
  // HUS creates the real property once the owner supplies its details.
  await indexOwner(owner.id);
  return { owner, property: null };
}

export async function mapWebSubmissionToCrm(submission: WebSubmission) {
  if (submission.formType === "homeowner" || submission.formType === "lp-homeowner") {
    return { type: "homeowner", ...(await createHomeownerLead(submission)) };
  }

  return { type: "request", ...(await createCompanyRequest(submission)) };
}
