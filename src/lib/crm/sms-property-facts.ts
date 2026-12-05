import { z } from "zod";
import type { Property } from "./schema";

export const smsFieldLabels = {
  address: "Gatuadress", postalCode: "Postnummer", city: "Ort", availability: "Tillgänglighetsnotis",
  squareMeters: "Boyta (m²)", bedrooms: "Sovrum", beds: "Separata sängplatser", bathrooms: "Badrum",
  furnished: "Möblerad", kitchen: "Kök", garage: "Garage", broadband: "Bredband", egetBoende: "Eget boende",
  washingMachines: "Tvättmaskiner", dryers: "Torktumlare", dishwasher: "Diskmaskin", parkingSpaces: "Parkeringsplatser",
  sharedLaundry: "Gemensam tvättstuga", smokeAlarm: "Brandvarnare", fireExtinguisher: "Brandsläckare",
  burglarAlarm: "Inbrottslarm", fireplace: "Eldstad", allIncluded: "Allt ingår i hyran",
  linensIncluded: "Sängkläder och handdukar ingår", heatWaterIncluded: "Värme och varmvatten ingår",
  rentIn: "Uthyrarens månadshyra (kr)", moveInFrom: "Tidigaste inflyttning", availableTo: "Tillgänglig till",
  notes: "Lägg till i interna anteckningar",
} satisfies Partial<Record<keyof Property, string>>;

export type SmsField = keyof typeof smsFieldLabels;
export const smsFields = Object.keys(smsFieldLabels) as [SmsField, ...SmsField[]];
export const sourceFact = z.object({
  field: z.enum(smsFields), value: z.string().min(1).max(1000),
  messageId: z.string().min(1).max(200), quote: z.string().trim().min(1).max(1000),
}).strict();
export type SourceFact = z.infer<typeof sourceFact>;
export interface SourceSms {
  id: string;
  body: string;
  sentAt: string;
  question: string | null;
}

const scalar = z.union([z.number(), z.boolean(), z.string()]);
export const reviewedChange = z.object({
  field: z.enum(smsFields), before: scalar.nullable(), after: scalar,
  messageId: z.string().min(1).max(200), quote: z.string().min(1).max(1000),
}).strict();
export type SmsChange = z.infer<typeof reviewedChange>;
export interface SmsPreview {
  changes: SmsChange[];
  signature: string;
  publicationProof?: string;
  reviewFields: SmsField[];
  husReview: boolean;
  objection?: string | null;
  consentMessageId?: string;
}

function parseValue(fact: SourceFact) {
  const { field, value, quote } = fact;
  if (field === "notes" || field === "availability") return quote;
  if (field === "city" || field === "address" || field === "postalCode") {
    return value.length <= 160 && quote.includes(value) ? value : null;
  }
  if (field === "moveInFrom" || field === "availableTo") {
    const date = new Date(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
  }
  if (field === "rentIn" || field === "squareMeters") {
    const max = field === "rentIn" ? 10000000 : 10000;
    return /^\d+(?:\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= max ? Number(value) : null;
  }
  if (["bedrooms", "beds", "bathrooms", "washingMachines", "dryers", "parkingSpaces"].includes(field)) {
    return /^\d{1,3}$/.test(value) ? Number(value) : null;
  }
  return value === "true" ? true : value === "false" ? false : null;
}

export function changesFromSms(facts: SourceFact[], sms: SourceSms[], property: Property): SmsChange[] {
  const changes: SmsChange[] = [];
  for (const fact of facts) {
    const source = sms.find((message) => message.id === fact.messageId);
    if (!source?.body.includes(fact.quote)) continue;
    // Multiple competing claims about the same field need clarification.
    if (facts.some((other) => other !== fact && other.field === fact.field && other.value !== fact.value)) continue;
    if (changes.some((change) => change.field === fact.field)) continue;
    const after = parseValue(fact);
    const before = property[fact.field];
    if (after === null || after === before || (fact.field === "notes" && property.notes?.includes(fact.quote))) continue;
    changes.push({ field: fact.field, before: fact.field === "notes" ? null : before, after, messageId: fact.messageId, quote: fact.quote });
  }
  return changes;
}
