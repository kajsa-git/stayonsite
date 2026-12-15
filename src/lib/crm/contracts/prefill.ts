import { and, asc, desc, eq, exists, inArray, isNull, or, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { z } from "zod";
import { billingToday, isBillingDate } from "../billing-calendar";
import { isGeneratedCompanyLabel, isPlaceholderCompanyName, normalizeOrgNr } from "../company-name";
import { db } from "../db";
import { billingPlans, companies, contacts, matches, owners, properties, requests } from "../schema";
import { ContractError } from "./response";
import type { Party } from "./terms";
import type { Person } from "./types";

export type PrefillOption = {
  party: Party;
  label: string;
  name: string;
  person: Person;
  ownerId?: string;
  companyId?: string;
  contactId?: string;
  orgNr?: string;
  phone?: string;
  postalAddress?: string;
  invoiceEmail?: string;
  propertyId?: string;
  address?: string;
  beds?: number;
  bedrooms?: number;
  squareMeters?: number;
  propertyType?: "hus" | "lagenhet" | "annat";
  furnished?: boolean;
  linensIncluded?: boolean;
  allIncluded?: boolean;
  planId?: string;
  startDate?: string;
  endDate?: string;
  monthlyAmountMinor?: number;
  vatRate?: number;
  vatIncluded?: boolean;
  paymentTermsDays?: number;
};

const id = z.string().trim().min(1).max(100).optional();
const input = z.object({
  prefill: z.enum(["tenant", "landlord"]).optional(),
  ownerId: id, contactId: id, companyId: id, propertyId: id, planId: id,
  properties: z.literal("1").optional(), q: z.string().trim().min(2).max(100).optional(),
}).strict();
type Lookup = z.infer<typeof input>;
const limit = 25;
const badSelection = () => new ContractError(400, "Kontrollera val av avtalspart och bostad.");

// Search only public-facing identity fields. SQLite lower() only folds ASCII.
// instr() treats punctuation and LIKE wildcards in names as literal characters.
function search(q: string | undefined, ...fields: SQLiteColumn[]) {
  if (!q) return;
  const text = sql.join(fields.map(field => sql`coalesce(${field}, '')`), sql` || ' ' || `);
  const folded = sql`lower(replace(replace(replace(${text}, 'Å', 'å'), 'Ä', 'ä'), 'Ö', 'ö'))`;
  return and(...q.toLowerCase().split(/\s+/).map(term => sql`instr(${folded}, ${term}) > 0`));
}

// Legacy imports sometimes contain personal identifiers or entry codes in
// ordinary contact/address fields. Leave suspect values for manual review.
function safe(value: string | null | undefined) {
  const text = value?.trim();
  if (!text || text.length > 200 || /[\p{Cc}\p{Cf}[\]#<>]/u.test(text)) return;
  if (/(?:^|\D)(?:18|19|20)?\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01]|6[1-9]|[78]\d|9[01])\d{4}(?!\d)/.test(text.replace(/[\s.+/-]/g, ""))) return;
  if (/\b(?:\w*kod|code|pin|password|lösenord|nyckelbox|personnummer|inköpshyra|hyrain|sek|kr)\b/i.test(text)) return;
  return text;
}

function organization(value: string | null) {
  // A Swedish sole trader's organization number can be a personal number.
  const digits = value?.trim().replace(/[\s-]/g, "").replace(/^16(?=\d{10}$)/, "");
  if (!digits || !/^\d{2}[2-9]\d{7}$/.test(digits)) return;
  const normalized = normalizeOrgNr(digits);
  return normalized?.includes("-") ? normalized : undefined;
}

function email(value: string | null) {
  const parsed = z.string().email().safeParse(safe(value));
  return parsed.success ? parsed.data : undefined;
}

function phone(value: string | null) {
  const text = safe(value);
  return text && /^\+?[\d ()-]{6,24}$/.test(text) ? text : undefined;
}

function address(street: string | null, zip: string | null, city: string | null, country: string | null) {
  const line = safe(street);
  if (!line || /(?:^|[\s,])\d{4,}(?!\d)/.test(line)) return;
  return [line, [safe(zip), safe(city)].filter(Boolean).join(" "), safe(country)].filter(Boolean).join(", ");
}

const homeFields = {
  propertyId: properties.id, street: properties.address, postalCode: properties.postalCode,
  city: properties.city, country: properties.country, beds: properties.beds,
  bedrooms: properties.bedrooms, squareMeters: properties.squareMeters,
  propertyType: properties.propertyType, furnished: properties.furnished,
  linensIncluded: properties.linensIncluded, allIncluded: properties.allIncluded,
};
const homeSearch = [properties.address, properties.postalCode, properties.city];
type Home = { [K in keyof typeof homeFields]: (typeof homeFields)[K]["_"]["data"] | null };

function home(row: Home): Pick<PrefillOption, "propertyId" | "address" | "beds" | "bedrooms" | "squareMeters" |
  "propertyType" | "furnished" | "linensIncluded" | "allIncluded"> {
  if (!row?.propertyId) return {};
  return {
    propertyId: row.propertyId, address: address(row.street, row.postalCode, row.city, row.country),
    beds: row.beds > 0 ? row.beds : undefined,
    bedrooms: row.bedrooms > 0 ? row.bedrooms : undefined,
    squareMeters: row.squareMeters > 0 ? row.squareMeters : undefined,
    propertyType: row.propertyType === "hus" || row.propertyType === "lagenhet" || row.propertyType === "annat"
      ? row.propertyType : undefined,
    furnished: row.furnished ?? undefined, linensIncluded: row.linensIncluded ?? undefined,
    allIncluded: row.allIncluded ?? undefined,
  };
}

function label(...parts: (string | undefined)[]) {
  return [...new Set(parts.filter(Boolean))].join(" · ");
}

async function propertyOptions(query: Lookup): Promise<PrefillOption[]> {
  const rows = await db.select(homeFields).from(properties).where(and(
    query.propertyId ? eq(properties.id, query.propertyId) : undefined, search(query.q, ...homeSearch),
  )).orderBy(asc(properties.address), asc(properties.id)).limit(limit);
  return rows.flatMap(row => {
    const property = home(row);
    return property.address ? [{
      ...property, party: "tenant" as const, label: property.address, name: "", person: { name: "", email: "" },
    }] : [];
  });
}

async function landlords(query: Lookup): Promise<PrefillOption[]> {
  const rows = await db.select({
    ownerId: owners.id, name: owners.name, type: owners.ownerType, contact: owners.contactPerson,
    email: owners.email, phone: owners.phone, orgNr: owners.orgNr, home: homeFields,
  }).from(owners).leftJoin(properties, eq(properties.ownerId, owners.id)).where(and(
    query.ownerId ? eq(owners.id, query.ownerId) : undefined,
    query.propertyId ? eq(properties.id, query.propertyId) : undefined,
    search(query.q, owners.name, owners.contactPerson, owners.email, ...homeSearch),
  )).orderBy(asc(owners.name), asc(properties.address), asc(properties.id)).limit(limit);
  return rows.map(row => {
    const name = safe(row.name) ?? "";
    const person = { name: safe(row.contact) || (row.type === "foretag" ? "" : name), email: email(row.email) ?? "" };
    const property = home(row.home);
    return {
      ...property, party: "landlord", ownerId: row.ownerId, name, person, phone: phone(row.phone),
      orgNr: row.type === "foretag" ? organization(row.orgNr) : undefined,
      label: label(name, person.name || person.email, property.address),
    };
  });
}

const customerFields = {
  companyId: companies.id, name: companies.name, orgNr: companies.orgNr, invoiceEmail: companies.invoiceEmail,
  street: companies.street, postalCode: companies.postalCode, city: companies.city, country: companies.country,
  contactId: contacts.id, contact: contacts.name, email: contacts.email, phone: contacts.phone,
};
const customerSearch = [companies.name, contacts.name, contacts.email];

function customer(row: { [K in keyof typeof customerFields]: string | null }): PrefillOption {
  const person = { name: safe(row.contact) ?? "", email: email(row.email) ?? "" };
  const name = isGeneratedCompanyLabel(row.name) || isPlaceholderCompanyName(row.name) ? "" : safe(row.name) ?? "";
  return {
    party: "tenant", companyId: row.companyId, contactId: row.contactId ?? undefined,
    label: label(name, person.name || person.email), name, person, phone: phone(row.phone),
    orgNr: organization(row.orgNr), invoiceEmail: email(row.invoiceEmail),
    postalAddress: address(row.street, row.postalCode, row.city, row.country),
  };
}

function customerFilter(query: Lookup) {
  return and(
    query.companyId ? eq(companies.id, query.companyId) : undefined,
    query.contactId ? eq(contacts.id, query.contactId) : undefined,
  );
}

async function customers(query: Lookup) {
  const rows = await db.select(customerFields).from(companies)
    .leftJoin(contacts, eq(contacts.companyId, companies.id))
    .where(and(customerFilter(query), search(query.q, ...customerSearch)))
    .orderBy(asc(companies.name), desc(contacts.isPrimary), asc(contacts.name), asc(contacts.id)).limit(limit);
  return rows.map(customer);
}

async function rentals(query: Lookup): Promise<PrefillOption[]> {
  // Repeat the billing plan's booking checks at read time. A booking may have
  // changed status, contact or property since the plan was originally saved.
  const booking = and(
    eq(requests.companyId, companies.id), inArray(requests.status, ["won", "invoiced"]),
    isNull(requests.moveOutDoneAt), or(isNull(requests.contactId), eq(requests.contactId, contacts.id)),
    or(eq(requests.wonPropertyId, properties.id), exists(db.select({ id: matches.id }).from(matches).where(and(
      eq(matches.requestId, requests.id), eq(matches.propertyId, properties.id), eq(matches.status, "accepted"),
    )))),
  );
  // Prices come only from an explicitly selected rental. No property prices,
  // estimates, historical offers, billing references or notes in the projection.
  const rows = await db.select({
    ...customerFields, home: homeFields, planId: billingPlans.id,
    startDate: billingPlans.startDate, endDate: billingPlans.endDate,
    monthlyAmountMinor: query.planId ? billingPlans.monthlyAmountMinor : sql<number>`null`,
    vatRate: billingPlans.vatRate, vatIncluded: billingPlans.vatIncluded, paymentTermsDays: billingPlans.paymentTermsDays,
  }).from(billingPlans)
    .innerJoin(companies, eq(companies.id, billingPlans.companyId))
    .innerJoin(properties, eq(properties.id, billingPlans.propertyId))
    .leftJoin(contacts, eq(contacts.companyId, companies.id))
    .leftJoin(requests, eq(requests.id, billingPlans.requestId))
    .where(and(
      eq(billingPlans.active, true), or(isNull(billingPlans.requestId), booking),
      or(isNull(companies.customerNumber), eq(companies.customerNumber, ""), eq(companies.customerNumber, billingPlans.customerNumber)),
      customerFilter(query), search(query.q, ...customerSearch, ...homeSearch),
      query.propertyId ? eq(properties.id, query.propertyId) : undefined,
      query.planId ? eq(billingPlans.id, query.planId) : undefined,
    )).orderBy(desc(billingPlans.startDate), asc(billingPlans.id), asc(contacts.id)).limit(limit);

  const today = billingToday();
  const options: PrefillOption[] = [];
  for (const row of rows) {
    const property = home(row.home);
    const { planId, startDate, endDate, monthlyAmountMinor, vatRate, vatIncluded, paymentTermsDays } = row;
    if (!property.address || !isBillingDate(startDate) ||
        (endDate !== null && (!isBillingDate(endDate) || endDate < startDate || endDate < today))) continue;
    const tenant = customer(row);
    const option: PrefillOption = {
      ...tenant, ...property, planId, startDate, endDate: endDate ?? undefined,
      label: label(tenant.label, property.address, endDate ? startDate + " – " + endDate : "Från " + startDate),
    };
    if (query.planId && Number.isSafeInteger(monthlyAmountMinor) && monthlyAmountMinor > 0 &&
        monthlyAmountMinor <= 100_000_000_00 && [0, 6, 12, 25].includes(vatRate) && typeof vatIncluded === "boolean") {
      Object.assign(option, { monthlyAmountMinor, vatRate, vatIncluded });
      if (Number.isInteger(paymentTermsDays) && paymentTermsDays >= 0 && paymentTermsDays <= 365) {
        option.paymentTermsDays = paymentTermsDays;
      }
    }
    options.push(option);
  }
  return options;
}

export async function contractPrefill(params: URLSearchParams) {
  const fields = Object.fromEntries(params);
  if (Object.keys(fields).length !== Array.from(params.keys()).length) throw badSelection();
  const query = input.parse(fields);
  const { prefill, q, ownerId, contactId, companyId, propertyId, planId, properties: onlyHomes } = query;
  if (!prefill) {
    // Older links expect just a signer, even when there are multiple properties.
    if (Object.keys(fields).length !== 1 || !(ownerId || contactId)) throw badSelection();
    const [option] = ownerId ? await landlords(query) : await customers(query);
    if (!option) throw new ContractError(404, "Kontakten hittades inte. Kontrollera mottagaren i CRM.");
    return { person: option.person };
  }
  if (prefill === "landlord") {
    if (companyId || contactId || planId || onlyHomes || !(ownerId || q || propertyId)) throw badSelection();
    return { options: await landlords(query) };
  }
  if (ownerId || !(companyId || contactId || planId || propertyId || q)) throw badSelection();
  if (onlyHomes) {
    if (companyId || contactId || planId) throw badSelection();
    return { options: await propertyOptions(query) };
  }
  const parties = planId || propertyId ? [] : await customers(query);
  return { options: [...parties, ...await rentals(query)] };
}
