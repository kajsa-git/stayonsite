import { z } from "zod";
import { t } from "@/data/crm-translations";
import { isValidPhoneNumber } from "@/lib/contact";
import { isBillingDate } from "@/lib/crm/billing-calendar";
import type { PrefillOption } from "@/lib/crm/contracts/prefill";
import type { Party } from "@/lib/crm/contracts/terms";
import type { Person } from "@/lib/crm/contracts/types";

export type LeaseStart = {
  party: Party;
  template: string;
  options: PrefillOption[];
};

export const leaseLabels = {
  name: t("crm.lease.party"),
  identity: t("crm.lease.identity"),
  address: "Bostadens adress och typ",
  postal: "Motpartens postadress",
  phone: "Telefon",
  duration: "Hyrestid och uppsägning",
  start: "Startdatum",
  end: "Slutdatum",
  rent: "Månadshyra i SEK",
  hasDeposit: t("crm.lease.hasDeposit"),
  depositChoice: t("crm.lease.depositChoice"),
  deposit: "Deposition i SEK",
  utilities: "El, vatten, sophämtning och internet",
  excluded: "Kostnader som tillkommer och hur de beräknas",
  furniture: "Möblering",
  linen: "Sängkläder och handdukar",
  residents: "Antal personer",
  contact: "Kontakt på plats med telefon",
  invoice: "Fakturamejl",
};
export type LeaseKey = keyof typeof leaseLabels;
export type Answers = Partial<Record<LeaseKey, string>>;
export type Lease = {
  party: Party;
  answers: Answers;
  source?: PrefillOption;
};

const furniture = "Boendet är fullt möblerat med sängar, bord, stolar, förvaring samt kaffekokare, mikro, TV och nödvändiga städ- samt köksartiklar.";
const utilities = "Hyresbeloppet inkluderar samtliga löpande kostnader för el, vatten, sophantering och internet.";

function homeFields(home?: PrefillOption): Answers {
  const type = home?.propertyType === "hus" ? "Hus" : home?.propertyType === "lagenhet" ? "Lägenhet" : "";
  return {
    address: home?.address ? [type, home.address].filter(Boolean).join(" · ") : "",
    furniture: home?.furnished === true ? "Möblerat" : home?.furnished === false ? "Omöblerat" : "",
    utilities: home?.allIncluded === true ? "included" : home?.allIncluded === false ? "extra" : "",
    linen: home?.linensIncluded === true ? "included" : "",
  };
}

export function startLease(party: Party, source?: PrefillOption): Lease {
  if (source && source.party !== party) throw new Error("Välj rätt motpart för avtalet.");
  const home = homeFields(source);
  const a: Answers = {
    ...home,
    name: source?.name ?? "", identity: source?.orgNr ?? "",
    phone: source?.phone ?? "", postal: source?.postalAddress ?? "",
  };
  if (party === "landlord") {
    // These are preselected in the owner's standard, except when the home disagrees.
    a.hasDeposit = "no";
    if (source?.allIncluded === undefined) a.utilities = "included";
    if (source?.linensIncluded !== false) a.linen = "included";
    if (source?.furnished === undefined) a.furniture = "full";
  } else {
    a.invoice = source?.invoiceEmail ?? "";
    if (source?.person.name && source.phone) a.contact = source.person.name + ", " + source.phone;
    if (source?.planId) {
      a.start = source.startDate;
      a.end = source.endDate;
      if (a.start && a.end) a.duration = "fixed";
      if (source.monthlyAmountMinor && source.vatRate !== undefined && source.vatIncluded !== undefined) {
        const amount = (source.monthlyAmountMinor / 100).toLocaleString("sv-SE").replace(/\s/g, " ");
        a.rent = amount + (source.vatIncluded ? " inkl. " : " exkl. ") + source.vatRate + " % moms";
      }
    }
  }
  return { party, answers: a, source };
}

export function chooseHome(lease: Lease, home: PrefillOption): Lease {
  // A different property must never inherit the old rental's price or dates.
  if (lease.party !== "tenant" || home.party !== "tenant" || !home.propertyId) return lease;
  const { source } = lease;
  const clean = startLease("tenant", source && {
    party: "tenant", label: source.name, companyId: source.companyId, contactId: source.contactId,
    name: source.name, person: source.person, phone: source.phone, postalAddress: source.postalAddress,
    orgNr: source.orgNr, invoiceEmail: source.invoiceEmail,
  });
  const a = lease.answers;
  return { ...clean, answers: {
    ...homeFields(home), name: a.name, identity: a.identity, postal: a.postal, phone: a.phone,
    invoice: a.invoice, contact: a.contact,
  } };
}

export function leaseKeys(lease: Lease) {
  const a = lease.answers;
  const keys: LeaseKey[] = ["name", "identity", "postal", "phone", "address", "duration", "start"];
  if (a.duration === "fixed" || a.duration === "project") keys.push("end");
  keys.push("rent");
  if (a.linen === "paid" || (lease.party === "landlord" && a.linen === "included")) keys.push("residents");
  keys.push("hasDeposit");
  if (a.hasDeposit === "yes") keys.push("deposit");
  keys.push("utilities");
  if (a.utilities === "extra") keys.push("excluded");
  keys.push("furniture", "linen");
  if (lease.party === "tenant") keys.push("contact", "invoice");
  return keys;
}

export function leaseChoices(key: LeaseKey, landlord: boolean): Record<string, string> | undefined {
  switch (key) {
    case "hasDeposit": return { no: t("crm.lease.no"), yes: t("crm.lease.yes") };
    case "duration": return {
      fixed: "Fast period",
      ...(landlord ? { project: "Fast period med projektvillkor" } : {}),
      open: "Tills vidare",
    };
    case "linen": return {
      included: "Ingår",
      ...(landlord ? {} : { paid: "Tillval mot avgift" }),
      none: "Ingår inte",
    };
    case "utilities": return { included: "Allt ingår", extra: "Kostnader tillkommer" };
    case "furniture": return {
      full: "Fullt möblerat enligt mallen", Möblerat: "Möblerat", "Delvis möblerat": "Delvis möblerat", Omöblerat: "Omöblerat",
    };
  }
}

const invoiceEmail = z.string().email().max(254);

function validAmount(value: string, rent: boolean) {
  // Match the whole amount, including the optional Swedish VAT suffix on plan prices.
  const match = /^(?:sek\s+)?(\d{1,3}(?: \d{3})+|\d+)(?:[,.](\d{1,2}))?\s*(?:kr|sek|:-)?\s*(.*)$/i
    .exec(value.replace(/[\u00a0\u202f]/g, " "));
  if (!match) return false;
  const [, whole, decimals = "", suffix] = match;
  const minor = Number(whole.replace(/ /g, "") + decimals.padEnd(2, "0"));
  if (!Number.isSafeInteger(minor) || minor <= 0) return false;
  return !suffix || (rent && /^(?:inkl(?:usive)?\.?|exkl(?:usive)?\.?|\+)\s*(?:\d{1,2}(?:[,.]\d{1,2})?\s*%\s*)?moms$/i.test(suffix));
}

function validPhone(value: string) {
  return /[1-9]/.test(value) && isValidPhoneNumber(value);
}

// Missing values remain placeholders in the draft. Only reject supplied values.
export function leaseFieldError(key: LeaseKey, value: string): string | undefined {
  const input = value.trim();
  if (!input) return;
  if (/\[\[|\]\]|\{\{|\}\}/.test(input)) return "Ta bort markeringarna eller lämna fältet tomt.";
  if (input.length > (key === "excluded" ? 800 : 300)) return "Korta ner texten i fältet.";
  switch (key) {
    case "identity": {
      // Preserve leading zeros, century digits and foreign registration prefixes.
      const compact = input.replace(/[ .+/\u00a0\u2010\u2011-]/g, "");
      if (!/^[\p{L}\d]{6,32}$/u.test(compact) || compact.replace(/\D/g, "").length < 4 || !/[1-9]/.test(compact)) {
        return t("crm.lease.identityError");
      }
      break;
    }
    case "start":
    case "end":
      if (!isBillingDate(input) || input.startsWith("0000")) return "Ange ett giltigt datum i formatet ÅÅÅÅ-MM-DD.";
      break;
    case "rent":
      if (!validAmount(input, true)) return "Ange en hyra över 0 kr, till exempel 25 900 exkl. 12 % moms.";
      break;
    case "depositChoice":
      if (!/^(?:nej|ingen deposition(?: tas ut)?)\.?$/i.test(input) && !validAmount(input, false)) {
        return t("crm.lease.depositError");
      }
      break;
    case "deposit":
      if (!validAmount(input, false)) return t("crm.lease.depositError");
      break;
    case "residents":
      if (!/^[1-9]\d*$/.test(input) || !Number.isSafeInteger(Number(input))) return "Ange ett heltal på minst 1.";
      break;
    case "invoice":
      if (!invoiceEmail.safeParse(input).success) return "Ange en giltig mejladress för fakturor.";
      break;
    case "phone":
      if (!validPhone(input)) return "Ange ett fullständigt telefonnummer med riktnummer eller landskod.";
      break;
    case "contact": {
      const numbers = input.match(/\+?[\d(][\d\s().\-\u2010-\u2015\u2212]*\d/g) ?? [];
      if (!/\p{L}.*\p{L}/u.test(input) || !numbers.some(validPhone)) return "Ange både namn och telefonnummer till kontakten på plats.";
      break;
    }
    default:
      if (!/\p{L}/u.test(input) || input.length < 2) return "Fyll i uppgiften med text eller lämna fältet tomt.";
  }
}

export function leaseErrors(lease: Lease, manual: LeaseKey[] = []): Partial<Record<LeaseKey, string>> {
  const errors: Partial<Record<LeaseKey, string>> = {};
  const keys = leaseKeys(lease).filter(key => !manual.includes(key));
  for (const key of keys) {
    const value = lease.answers[key]?.trim();
    if (!value) continue;
    const error = leaseFieldError(key, value);
    const choices = leaseChoices(key, lease.party === "landlord");
    if (error) errors[key] = error;
    else if (choices && !Object.hasOwn(choices, value)) errors[key] = "Välj ett alternativ i listan.";
  }
  const start = lease.answers.start?.trim();
  const end = lease.answers.end?.trim();
  if (keys.includes("end") && start && end && !errors.start && !errors.end && end < start) {
    errors.end = "Slutdatum får inte vara före startdatum.";
  }
  return errors;
}

export function leaseTitle({ party, answers }: Lease) {
  const prefix = party === "landlord" ? "Hyresavtal med uthyrare" : "Hyresavtal med hyresgäst";
  // The title is also used in email subjects. Avoid copying identifiers,
  // payment terms or entry instructions from an edited address or party line.
  const suffix = answers.address?.trim() || answers.name?.trim();
  if (!suffix || /\[\[|\]\]|\b(?:\w*kod|code|pin|lösenord|nyckelbox|personnummer|sek|kr)\b/i.test(suffix)
    || /\d{10}/.test(suffix.replace(/[ .+/-]/g, ""))) return prefix;
  return (prefix + " – " + suffix).slice(0, 140);
}

// The tenant's security terms belong to the deposit, while the landlord's
// inspection terms stay in the agreement even when no deposit is collected.
export function depositSection(template: string, party: Party) {
  const line = leaseLabels.deposit + " • {{deposit}}";
  const from = template.indexOf(line);
  if (from < 0) return "{{deposit}}";
  if (party === "landlord") return line;
  const to = template.indexOf("\n\n", from);
  return template.slice(from, to < 0 ? undefined : to);
}

export function leaseValues(lease: Lease, recipient: Person, section: string) {
  const a = lease.answers;
  const landlord = lease.party === "landlord";
  const get = (key: LeaseKey) => a[key]?.trim() || "[[" + leaseLabels[key] + "]]";
  // Reopened drafts only have the saved text. Retain the tenant terms
  // conditionally until the editor chooses an amount or no deposit.
  const [, depositTerms] = section.split("{{deposit}}");
  const deposit = a.hasDeposit === "yes" ? section.replace("{{deposit}}", () => get("deposit"))
    : a.hasDeposit === "no" ? t("crm.lease.noDeposit")
    : "[[" + leaseLabels.depositChoice + "]]" + (depositTerms ? "\n" + t("crm.lease.depositConditional") + depositTerms : "");
  const start = "Från och med " + get("start");
  const fixed = start + " till och med " + get("end") + ".";
  const period = a.duration === "open"
    ? start + " och tills vidare med " + (landlord ? "en (1) månads" : "tre (3) månaders") + " uppsägningstid från nästkommande månadsskifte."
    : a.duration === "project" && landlord
      ? fixed + "\nOaktat vad som i övrigt avtalats om hyrestid har hyresgästen rätt att säga upp detta hyresavtal till förtida upphörande om hyresgästens arbete som föranlett boendet avslutas, avbryts eller stoppas. Vid sådan uppsägning gäller en ömsesidig uppsägningstid om tre (3) månader. Uppsägning ska ske skriftligen. Hyresavtalet upphör att gälla vid det månadsskifte som inträffar närmast efter tre månader från det att uppsägningen mottagits av motparten."
      : a.duration === "fixed" ? fixed + "\nIngen uppsägning i förtid utan skriftlig överenskommelse."
      : start + ". [[Hyrestid, eventuellt slutdatum och uppsägning]]";
  const linen = a.linen === "included"
    ? landlord ? "Sängkläder och handdukar ingår i hyran och ska tillhandahållas av hyresvärden till samtliga boende som omfattas av detta avtal, om inte annat skriftligen överenskommits mellan parterna. Hyresvärden ska tillhandahålla två (2) kompletta uppsättningar sängkläder per boende. Antal boende är " + get("residents") + "."
      : "Sängkläder och handdukar ingår."
    : a.linen === "paid" && !landlord
      ? "Tillval av sängkläder och handdukar för 600 SEK exkl. moms per person. Antal personer är " + get("residents") + "."
      : a.linen === "none" ? "Sängkläder och handdukar ingår inte." : "[[Sängkläder och handdukar]]";
  return {
    name: get("name"), identity: get("identity"), postal: get("postal"), phone: get("phone"), address: get("address"),
    email: recipient.email.trim() || "[[E-post till avtalsparten]]", period, rent: get("rent"), deposit,
    invoice: get("invoice"), contact: get("contact"), linen,
    furniture: a.furniture === "full" ? furniture : get("furniture"),
    utilities: a.utilities === "included" ? utilities : a.utilities === "extra"
      ? "Följande kostnader ingår inte i hyran och faktureras separat. " + get("excluded")
      : "[[El, vatten, sophämtning och internet]]",
  };
}

export type LeaseSlot = keyof ReturnType<typeof leaseValues>;
export type LeaseRange = { key: LeaseSlot; from: number; to: number };

export function leaseText(template: string, lease: Lease, recipient: Person, ranges?: LeaseRange[],
  section = depositSection(template, lease.party)) {
  const values = leaseValues(lease, recipient, section);
  let delta = 0;
  const source = template.replace(section, "{{deposit}}");
  return source.replace(/\{\{(\w+)\}\}/g, (marker, key: LeaseSlot, offset: number) => {
    const known = Object.hasOwn(values, key);
    const value = known ? values[key] : "[[Uppgift]]";
    const from = offset + delta;
    if (known) ranges?.push({ key, from, to: from + value.length });
    delta += value.length - marker.length;
    return value;
  });
}
