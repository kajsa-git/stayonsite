export type MonthlyBudget = { min: number | null; max: number };

// Never strip punctuation from the whole input. A dash separates two amounts.
// Reject ambiguous long numbers like 35004000 instead of guessing where to split.
function amount(input: string): number | null {
  const value = input.trim();
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3}){1,2})$/.test(value)) return null;
  const digits = value.replace(/\s/g, "");
  return digits.length <= 7 && Number(digits) > 0 ? Number(digits) : null;
}

export function parseMonthlyBudget(input?: string | null): MonthlyBudget | null {
  if (!input || input.length > 32) return null;
  const parts = input.split(/[-‐‑‒–—−]/);
  if (parts.length > 2) return null;
  const max = amount(parts[parts.length - 1]);
  if (max == null) return null;
  if (parts.length === 1) return { min: null, max };
  const min = amount(parts[0]);
  return min != null && min <= max ? { min, max } : null;
}

export function formatMonthlyBudget({ min, max }: MonthlyBudget): string {
  return [min, max].filter(n => n != null).map(n => n.toLocaleString("sv-SE")).join("–");
}

// Web intake keeps the original range and currency in the note. A later manual
// change of the SEK ceiling takes precedence over that historical range.
export function requestBudgetLabel(request: { notes: string | null; budgetMax: number | null }) {
  const match = request.notes?.match(/^Budget per månad: ([^\r\n]{1,32}) (SEK|EUR)$/m);
  const original = parseMonthlyBudget(match?.[1]);
  const max = request.budgetMax;
  if (original && match?.[2] === "EUR" && max == null) return `${formatMonthlyBudget(original)} EUR/mån`;
  if (max == null) return undefined;
  const min = match?.[2] === "SEK" && original?.max === max ? original.min : null;
  return `${formatMonthlyBudget({ min, max })} kr/mån`;
}
