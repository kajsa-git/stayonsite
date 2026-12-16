import type { Party } from "./terms";

export type Language = "sv" | "en";
export type FormatSpan = { from: number; to: number; kind: "bold" | "italic" | "heading" };
export const maxBytes = 5 * 1024 * 1024;
export const maxSigners = 8;
export type Person = { name: string; email: string };
export type Signer = Person & {
  id: string;
  sentAt: string | null;
  openedAt: string | null;
  /** First verified opening, including openings before a reminder. */
  firstOpenedAt?: string | null;
  autoRemindedAt?: string;
  inviteRevision?: number;
  signedAt: string | null;
  failed: boolean;
};
export type ContractState = "draft" | "pending" | "completed" | "revoked" | "expired" | "declined";
export type Contract = {
  id: string;
  title: string;
  filename: string;
  sha256: string;
  language: Language;
  message: string;
  subject?: string;
  body?: string;
  content?: string;
  format?: FormatSpan[];
  party?: Party;
  days: number;
  autoRemind?: boolean;
  expiryNoticeAt?: string;
  expiredNoticeAt?: string;
  status: ContractState;
  createdAt: string;
  revision: number;
  expiresAt: string | null;
  completedAt: string | null;
  signers: Signer[];
  events: { at: string; description: string }[];
};

type DraftFields = Pick<Contract, "title" | "content" | "body" | "message" | "subject">;

export function unfilledSections(doc: DraftFields): string[] {
  const sections = {
    "Avtalets namn": doc.title,
    Avtalstext: doc.content,
    Ämne: doc.subject,
    Mejltext: doc.body,
    "Personligt meddelande": doc.message,
  };
  return Object.entries(sections)
    .filter(([, text]) => text?.includes("[[") || text?.includes("]]"))
    .map(([label]) => label);
}

export function hasUnfilledFields(doc: DraftFields) {
  return unfilledSections(doc).length > 0;
}

export type SigningView = {
  // Included only when the text can reproduce the exact original PDF.
  readingText?: string;
  format?: FormatSpan[];
  language: Language;
  session: string;
  title: string;
  filename: string;
  sha256: string;
  name: string;
  expiresAt: string;
  signedHash?: string;
  signed: boolean;
  participants?: { name: string; signed: boolean }[];
  completed: boolean;
};
export function acceptanceText(language: Language) {
  return language === "sv"
    ? "Jag har läst avtalet, godkänner villkoren och intygar att jag har rätt att underteckna det."
    : "I have read the agreement, accept its terms and confirm that I am authorised to sign it.";
}

export function validFormatSpan(text: string, span: FormatSpan) {
  if (!span || typeof span !== "object" || Object.keys(span).length !== 3) return false;
  const { from, to, kind } = span;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= to || to > text.length) return false;
  // Offsets are UTF-16 boundaries. Never split the two units of a surrogate pair.
  const low = /[\uDC00-\uDFFF]/;
  if (low.test(text[from]) || low.test(text[to])) return false;
  if (kind === "bold" || kind === "italic") return true;
  const newline = /[\r\n\u2028\u2029]/;
  return kind === "heading" && (from === 0 || newline.test(text[from - 1])) &&
    (to === text.length || newline.test(text[to])) && !newline.test(text.slice(from, to));
}

// One byte per UTF-16 unit. Difference counts preserve intersecting ranges
// without scanning a 40,000 character document once for each selection.
export function formatFlags(text: string, format: FormatSpan[] = []): Uint8Array {
  const flags = new Uint8Array(text.length);
  if (!Array.isArray(format) || !format.length || format.length > 1000) return flags;
  const spans = format.filter(span => validFormatSpan(text, span));
  const edges = new Int16Array(text.length + 1);
  for (const [kind, bit] of [["bold", 1], ["italic", 2], ["heading", 4]] as const) {
    edges.fill(0);
    for (const span of spans) {
      if (span.kind !== kind) continue;
      edges[span.from]++;
      edges[span.to]--;
    }
    let count = 0;
    for (let i = 0; i < flags.length; i++) {
      count += edges[i];
      if (count) flags[i] |= bit;
    }
  }
  return flags;
}
