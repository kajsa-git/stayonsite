import type { FormatSpan, Person } from "@/lib/crm/contracts/types";
import { depositSection, leaseLabels, leaseText, leaseValues, type Lease, type LeaseKey, type LeaseRange, type LeaseSlot } from "./lease";
import { adjustFormat, changedRange, clauseHeadings } from "./rich-text";

// Only the rendered text and styles are saved. These ranges belong to the
// open draft and never need to be inferred from a name or a repeated amount.
export type LeaseDocument = {
  lease: Lease;
  person: Person;
  depositSection: string;
  text: string;
  format: FormatSpan[];
  ranges: LeaseRange[];
  manual: LeaseSlot[];
};

export function createLeaseDocument(template: string, lease: Lease, person: Person): LeaseDocument {
  const ranges: LeaseRange[] = [];
  const section = depositSection(template, lease.party);
  const text = leaseText(template, lease, person, ranges, section);
  return { lease, person, depositSection: section, text, format: clauseHeadings(text), ranges, manual: [] };
}

// Keep the amount editable from either side while the surrounding text still
// matches the template. A rewritten clause belongs to the editor instead.
function depositAmount(section: string, value: string) {
  const [prefix, suffix] = section.split("{{deposit}}");
  if (!value.startsWith(prefix) || !value.endsWith(suffix)) return;
  const amount = value.slice(prefix.length, value.length - suffix.length);
  if (!amount.includes("\n")) return amount;
}

// Patch only the value that changed, preserving prose and inline styles.
export function updateLeaseFields(doc: LeaseDocument, lease: Lease, person = doc.person) {
  const before = leaseValues(doc.lease, doc.person, doc.depositSection);
  const after = leaseValues(lease, person, doc.depositSection);
  let { text, format } = doc;
  let delta = 0;
  const ranges = doc.ranges.map(range => {
    const { key } = range;
    const from = range.from + delta;
    const to = range.to + delta;
    // When leaving the editor, restore a blank value's marker so that a
    // missing number, rent, etc. still prevents sending the saved draft.
    const current = text.slice(from, to);
    const value = key === "deposit" && lease.answers.hasDeposit === "yes"
      ? depositAmount(doc.depositSection, current) : current;
    if (doc.manual.includes(key) || (before[key] === after[key] && value?.trim())) {
      return { key, from, to };
    }
    const next = text.slice(0, from) + after[key] + text.slice(to);
    format = adjustFormat(text, next, format);
    delta += next.length - text.length;
    text = next;
    return { key, from, to: from + after[key].length };
  });
  return { ...doc, lease, person, text, format, ranges };
}

const groups: Partial<Record<LeaseSlot, LeaseKey[]>> = {
  deposit: ["hasDeposit", "deposit"],
  period: ["duration", "start", "end"], utilities: ["utilities", "excluded"],
  linen: ["linen", "residents"], furniture: ["furniture"], email: [],
};

export function manualFields(manual: LeaseSlot[]) {
  return manual.flatMap(key => groups[key] ?? [key as LeaseKey]);
}

export function editLeaseDocument(doc: LeaseDocument, text: string, format: FormatSpan[]): LeaseDocument {
  if (text === doc.text) return { ...doc, format };
  const { start, end, delta } = changedRange(doc.text, text);
  const answers = { ...doc.lease.answers };
  const manual = new Set(doc.manual);
  const values = leaseValues(doc.lease, doc.person, doc.depositSection);
  const ranges: LeaseRange[] = [];
  const multiline = text.slice(start, end + delta).includes("\n");
  for (const range of doc.ranges) {
    const { key, from, to } = range;
    const inside = start >= from && end <= to;
    // A newline at a boundary adds a paragraph outside the value.
    const adjacent = start === end && (start === from || start === to) && multiline;
    if (inside && !adjacent) {
      const value = text.slice(from, to + delta);
      const field = key === "deposit" && answers.hasDeposit === "yes" ? depositAmount(doc.depositSection, value)
        : !groups[key] && !value.includes("\n") ? value : undefined;
      if (key !== "email" && key !== "period" && field !== undefined) {
        answers[key] = field === "[[" + leaseLabels[key] + "]]" ? "" : field;
        manual.delete(key);
      } else if (value === values[key]) {
        // Undoing a rewrite restores the controls for this clause.
        manual.delete(key);
      } else {
        manual.add(key);
      }
      ranges.push({ key, from, to: to + delta });
    } else if (to <= start) {
      ranges.push(range);
    } else if (from >= end) {
      ranges.push({ key, from: from + delta, to: to + delta });
    } else {
      // Rewritten clauses and edits spanning several values are now free text.
      // In particular, changing the email in the document cannot redirect mail.
      manual.add(key);
      for (const field of manualFields([key])) delete answers[field];
    }
  }
  return { ...doc, text, format, ranges, manual: [...manual], lease: { ...doc.lease, answers } };
}
