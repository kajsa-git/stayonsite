// Skapa och uppdatera allt i CRM:et utom raderingar — registreras BARA med skriv-
// token (CRM_MCP_WRITE_TOKEN / CRM_MCP_AGENT_TOKEN). Varje verktyg anropar samma
// funktion som CRM:ets API-route (entity-write, property-write, match-update,
// request-update), så whitelists, grindar och sidoeffekter är identiska med UI:t.
// Utåtriktade steg (publicera en bostad, skicka ett erbjudande, statusbyten) godkänns
// av Kajsa i agenten innan anropet körs, se eve/agent/connections/crm.ts.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db as defaultDb } from "../db";
import { createCompany, createContact, createMatch, createRequest, updateCompany, updateContact, updateOwner, type WriteOutcome } from "../entity-write";
import { applyMatchUpdate, MATCH_STATUSES } from "../match-update";
import { VALID_PROPERTY_STATUSES } from "../owners";
import { applyPropertyUpdate, createProperty } from "../property-write";
import { matches } from "../schema";
import { applyRequestUpdate } from "../request-update";
import { BASE_URL_NOTE, crmRoute, errorContent, jsonContent, type DB, type ToolResult } from "./shape";

const text = (max = 500) => z.string().max(max).nullable().optional();
const date = () => z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().describe("YYYY-MM-DD");
const int = () => z.number().int().min(0).nullable().optional();
const num = () => z.number().min(0).nullable().optional();
const bool = () => z.boolean().nullable().optional();

// Bara de fält anroparen faktiskt skickade, så att utelämnade fält aldrig nollas.
function given(args: Record<string, unknown>, skip: string[] = []): Record<string, unknown> {
  return Object.fromEntries(Object.entries(args).filter(([k, v]) => v !== undefined && !skip.includes(k)));
}

function respond<T extends { id: string }>(result: WriteOutcome<T>, link?: (row: T) => string): ToolResult {
  if (result.ok === false) {
    const existing = result.existing ? ` Befintlig: ${JSON.stringify(result.existing)}` : "";
    return errorContent(`${result.status}: ${result.error}${existing}`);
  }
  return jsonContent({ ...result.row, ...(link ? { crmUrl: link(result.row) } : {}) });
}

const COMPANY_SHAPE = {
  name: z.string().min(1).max(200).optional(),
  orgNr: text(20),
  category: text(80),
  website: text(300),
  leadSource: text(120),
  rating: z.number().int().min(0).max(5).nullable().optional(),
  invoiceEmail: text(200),
  customerNumber: text(40),
  street: text(200),
  postalCode: text(12),
  city: text(80),
  country: text(80),
  followUpDate: date(),
  followUpTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable().optional().describe("HH:MM"),
  followUpReason: text(300),
};

const CONTACT_SHAPE = {
  name: text(120),
  phone: text(40),
  email: text(200),
  isPrimary: z.boolean().optional(),
};

const OWNER_SHAPE = {
  name: z.string().min(1).max(120).optional(),
  ownerType: z.enum(["privatperson", "foretag"]).nullable().optional(),
  ownerArrangement: text(80),
  orgNr: text(20),
  contactPerson: text(120),
  phone: text(40),
  email: text(200),
  rating: z.number().int().min(0).max(5).nullable().optional(),
  followUpDate: date(),
  followUpTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable().optional().describe("HH:MM"),
  followUpReason: text(300),
  followUpNote: text(1000),
  notes: text(5000).describe("Internal notes about the landlord. Replaces the whole field: read it first and keep what should stay."),
};

const REQUEST_SHAPE = {
  contactId: text(40),
  city: text(80),
  postalCode: text(12),
  street: text(200),
  persons: int(),
  bedroomsFrom: int(),
  bedroomsTo: int(),
  bedsFrom: int(),
  bedsTo: int(),
  startDate: date(),
  endDate: date(),
  endDateOngoing: bool(),
  projectDurationMonths: int(),
  budgetMax: num(),
  accommodationType: text(80),
  parkingRequired: bool(),
  kitchenRequired: bool(),
  laundryRequired: bool(),
  furnishedRequired: bool(),
  garageRequired: bool(),
  monthlyValue: num(),
  wonPropertyId: text(40),
  lostReason: text(300),
  notes: text(5000).describe("Replaces the whole notes field: read it first and keep what should stay."),
};

const PROPERTY_SHAPE = {
  ownerId: text(40).describe("The landlord (uthyrare) id"),
  address: text(200),
  postalCode: z.string().min(5).max(12).optional().describe("Required when creating; can never be emptied"),
  city: text(80),
  country: text(80).describe("Leave empty for Sweden"),
  squareMeters: num(),
  bedrooms: int(),
  beds: int(),
  bathrooms: int(),
  furnished: bool(),
  kitchen: bool(),
  garage: bool(),
  broadband: bool(),
  egetBoende: bool().describe("Not shared with others"),
  washingMachines: int(),
  dryers: int(),
  dishwasher: bool(),
  propertyType: z.enum(["hus", "lagenhet", "annat"]).nullable().optional(),
  sharedLaundry: bool(),
  smokeAlarm: bool(),
  fireExtinguisher: bool(),
  burglarAlarm: bool(),
  fireplace: bool(),
  parkingSpaces: int(),
  allIncluded: bool(),
  excludedNote: text(500),
  linensIncluded: bool(),
  heatWaterIncluded: bool(),
  specialNote: text(1000),
  rentalRight: z.enum(["ager", "andrahand", "okand"]).nullable().optional(),
  skick: text(1000),
  rentIn: num().describe("Rent StayOnSite pays the landlord, kr/month (internal)"),
  rentOut: num().describe("Rent charged to the customer, kr/month (internal)"),
  availability: text(300),
  moveInFrom: date(),
  availableTo: date(),
  notes: text(5000).describe("Internal description, never public. Replaces the whole field."),
  publicName: text(120),
  publicDescription: text(5000).describe("Public description in Swedish; English and Polish are translated automatically"),
  inclusions: z.array(z.string().max(120)).max(30).nullable().optional(),
  links: z.array(z.string().max(500)).max(20).nullable().optional(),
  status: z.enum(VALID_PROPERTY_STATUSES).optional(),
  published: z.boolean().optional().describe("Show on stayonsite.se. Needs the landlord's publishing consent. Kajsa approves."),
  prospektPublished: z.boolean().optional().describe("Activate the shareable /prospekt link. Kajsa approves."),
};

const MATCH_SHAPE = {
  status: z.enum(MATCH_STATUSES).optional().describe(
    "sent = show the offer to the customer on their link (needs the landlord's mediation terms); suggested on a sent " +
      "offer = withdraw it. Kajsa approves every status change.",
  ),
  matchScore: num(),
  followUpDate: date(),
  followUpReason: text(300),
  notes: text(2000),
  offerRentOut: num().describe("Price to the customer, kr/month. Only together with status sent, or on an already sent offer"),
  offerStartDate: date(),
  offerEndDate: date(),
  offerOngoing: bool(),
  offerNote: text(1000).describe("External note shown to the customer in the offer link"),
  promisedRentIn: num().describe("Rent promised to the landlord, kr/month"),
  promisedStartDate: date(),
  promisedEndDate: date(),
  promisedConditions: text(1000),
};

export function registerEditTools(server: McpServer, opts?: { db?: DB }) {
  const db = opts?.db;

  server.registerTool(
    "crm_create_company",
    {
      title: "Create a customer company",
      description: `Creates a customer (kund). Search with crm_search first so you don't create a duplicate. ${BASE_URL_NOTE}`,
      inputSchema: { ...COMPANY_SHAPE, name: z.string().min(1).max(200) },
    },
    async (args) => respond(await createCompany(given(args), { db }), (r) => crmRoute.company(r.id)),
  );

  server.registerTool(
    "crm_update_company",
    {
      title: "Update a customer company",
      description: "Updates the given fields on a customer. Omitted fields are left as they are; null clears a field.",
      inputSchema: { id: z.string().min(1), ...COMPANY_SHAPE },
    },
    async (args) => respond(await updateCompany(args.id, given(args, ["id"]), { db }), (r) => crmRoute.company(r.id)),
  );

  server.registerTool(
    "crm_create_contact",
    {
      title: "Add a contact person to a customer",
      description: "Adds a contact person to a customer. isPrimary makes them the main contact (and unsets the previous one).",
      inputSchema: { companyId: z.string().min(1), ...CONTACT_SHAPE, name: z.string().min(1).max(120) },
    },
    async (args) => respond(await createContact(given(args), { db }), (r) => crmRoute.company(r.companyId ?? "")),
  );

  server.registerTool(
    "crm_update_contact",
    {
      title: "Update a contact person",
      description: "Updates name, phone, email or primary flag on a customer's contact person. A contact can't be moved to another customer.",
      inputSchema: { id: z.string().min(1), ...CONTACT_SHAPE },
    },
    async (args) => respond(await updateContact(args.id, given(args, ["id"]), { db }), (r) => crmRoute.company(r.companyId ?? "")),
  );

  server.registerTool(
    "crm_update_owner",
    {
      title: "Update a landlord (uthyrare)",
      description: "Updates the given fields on a landlord. Use crm_create_owner to add a new one.",
      inputSchema: { id: z.string().min(1), ...OWNER_SHAPE },
    },
    async (args) => respond(await updateOwner(args.id, given(args, ["id"]), { db }), (r) => crmRoute.owner(r.id)),
  );

  server.registerTool(
    "crm_create_request",
    {
      title: "Create a housing request (förfrågan)",
      description:
        "Creates a new request on an existing customer (create the customer first if needed). Gets the next request " +
        "number. Status starts as incoming.",
      inputSchema: { companyId: z.string().min(1), ...REQUEST_SHAPE },
    },
    async (args) => respond(await createRequest(given(args), { db }), (r) => crmRoute.company(r.companyId)),
  );

  server.registerTool(
    "crm_update_request",
    {
      title: "Update a request's details",
      description:
        "Updates the details of a request: place, period, people, beds, needs, notes, won property, lost reason. " +
        "Use crm_update_request_status to change the status.",
      inputSchema: { id: z.string().min(1), ...REQUEST_SHAPE },
    },
    async (args) => {
      // Status byts bara med crm_update_request_status (godkänns av Kajsa).
      const result = await applyRequestUpdate(args.id, given(args, ["id", "status"]), { db });
      if (result.ok === false) return errorContent(`${result.status}: ${result.body.message ?? result.body.error}`);
      return jsonContent({ ...result.row, crmUrl: crmRoute.company(result.row.companyId) });
    },
  );

  server.registerTool(
    "crm_create_property",
    {
      title: "Create a property (bostad/objekt)",
      description:
        "Creates a property, normally linked to a landlord with ownerId. postalCode is required. An address that " +
        "already exists in the same city is refused with the existing property; set forceDuplicate only if it really " +
        "is a different property. New properties are not published.",
      inputSchema: {
        ...PROPERTY_SHAPE,
        postalCode: z.string().min(5).max(12),
        forceDuplicate: z.boolean().optional(),
        published: z.never().optional(),
        prospektPublished: z.never().optional(),
      },
    },
    // En ny bostad publiceras aldrig direkt; det görs med crm_update_property efter granskning.
    async (args) => respond(await createProperty(given(args, ["published", "prospektPublished"]), { db }), (r) => crmRoute.property(r.id)),
  );

  server.registerTool(
    "crm_update_property",
    {
      title: "Update a property (bostad/objekt)",
      description:
        "Updates the given fields on a property, with the same rules as the CRM: changed text or images need a new " +
        "content review, publishing needs the landlord's consent, HUS properties need an approved review. " +
        "published/prospektPublished and status changes are approved by Kajsa.",
      inputSchema: { id: z.string().min(1), ...PROPERTY_SHAPE },
    },
    async (args) => respond(await applyPropertyUpdate(args.id, given(args, ["id"]), { db }), (r) => crmRoute.property(r.id)),
  );

  server.registerTool(
    "crm_create_match",
    {
      title: "Suggest a property for a request",
      description: "Adds a property as a suggestion (match) on a request. The same property can't be suggested twice on one request.",
      inputSchema: {
        requestId: z.string().min(1),
        propertyId: z.string().min(1),
        matchScore: num(),
        notes: text(2000),
      },
    },
    async (args) => respond(await createMatch(given(args), { db })),
  );

  server.registerTool(
    "crm_update_match",
    {
      title: "Update a suggestion/offer (match)",
      description:
        "Updates a match: the offer to the customer (price, period, note), what was promised to the landlord, notes " +
        "and follow-up. Changing status sends or withdraws the offer on the customer's link and is approved by Kajsa.",
      inputSchema: { id: z.string().min(1), ...MATCH_SHAPE },
    },
    async (args) => {
      // Ett förslag med pris men utan skickdatum visas som "Tillbakadraget" i CRM:et.
      // Gränssnittet sätter därför priset bara i samma steg som det skickas; samma här.
      if (args.offerRentOut !== undefined && args.status !== "sent") {
        const [current] = await (db ?? defaultDb)
          .select({ status: matches.status })
          .from(matches)
          .where(eq(matches.id, args.id));
        if (current && current.status !== "sent") {
          return errorContent(
            "409: Priset till kunden sätts när erbjudandet skickas. Skicka offerRentOut tillsammans med status sent, " +
              "eller lägg priset i notes tills Kajsa vill skicka.",
          );
        }
      }
      return respond(await applyMatchUpdate(args.id, given(args, ["id"]), { db }));
    },
  );
}
