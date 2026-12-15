import { terms } from "@/lib/crm/contracts/terms";
import { leaseFieldError, leaseLabels, type LeaseKey } from "./lease";

const templates = terms.flatMap(term => (["sv", "en"] as const).map(language => {
  const text = term[language];
  return { term, language, text, heading: text.split("\n")[0] };
}));
const marker = /\[\[([^\[\]\n]*)\]\]/g;

// Reconstruct the controls from the markers still
// present after manual edits or reopening, without inferring completed values.
export function parseBlock(source: string) {
  const template = templates.find(t => source.startsWith(t.heading + "\n"));
  const slots = template ? Array.from(template.text.matchAll(marker)) : [];
  const fields = Array.from(source.matchAll(marker), match => {
    // Identical markers can refer to different people or dates. Match the fixed
    // wording immediately before this occurrence, never the entered answers.
    const slot = slots.findIndex((s, i) => {
      if (!template || s[0] !== match[0]) return false;
      const previous = slots[i - 1];
      const prefix = template.text.slice(previous ? previous.index + previous[0].length : 0, s.index);
      return source.slice(0, match.index).endsWith(prefix);
    });
    const label = template?.term.labels[slot] ?? (match[1].trim() || "Uppgift");
    return { label, start: match.index, end: match.index + match[0].length, value: "" };
  });
  return { source, fields, template };
}

export type TextBlock = ReturnType<typeof parseBlock>;

export function parseText(text: string) {
  return text.replace(/\r\n?/g, "\n").split("\n\n").map(parseBlock);
}

export function termErrors(blocks: TextBlock[]) {
  const errors: Record<string, string> = {};
  const fields = blocks.flatMap((b, i) => b.fields.map(({ label, value }, j) => {
    const key = (Object.keys(leaseLabels) as LeaseKey[]).find(k => leaseLabels[k] === label);
    const id = "term-" + i + "-" + j;
    const error = value.trim() && !filled(value) ? "Skriv uppgiften utan dubbla hakparenteser."
      : label === "E-post till avtalsparten" && leaseFieldError("invoice", value) ? "Ange avtalspartens e-postadress."
      : key && leaseFieldError(key, value);
    if (error) errors[id] = error;
    return { key, id, value: value.trim() };
  }));
  const start = fields.find(f => f.key === "start");
  const end = fields.find(f => f.key === "end");
  if (start?.value && end?.value && !errors[start.id] && !errors[end.id] && end.value < start.value) {
    errors[end.id] = "Slutdatumet får inte ligga före startdatumet.";
  }
  return errors;
}

export function filled(value: string) {
  return !!value.trim() && !value.includes("[[") && !value.includes("]]");
}

export function blockText({ source, fields }: TextBlock) {
  let index = 0;
  return source.replace(marker, original => fields[index++].value.trim() || original);
}

export function documentText(blocks: TextBlock[]) {
  return blocks.map(blockText).join("\n\n");
}
