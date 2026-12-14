import type { Party } from "./terms";

export type Language = "sv" | "en";
export const maxBytes = 5 * 1024 * 1024;
export const maxSigners = 8;
export type Person = { name: string; email: string };
export type Signer = Person & {
  id: string;
  sentAt: string | null;
  openedAt: string | null;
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
  party?: Party;
  days: number;
  status: ContractState;
  createdAt: string;
  revision: number;
  expiresAt: string | null;
  completedAt: string | null;
  signers: Signer[];
  events: { at: string; description: string }[];
};
export function hasUnfilledFields(doc: Pick<Contract, "title" | "content" | "body" | "message" | "subject">) {
  return [doc.title, doc.content, doc.body, doc.message, doc.subject].some(s => s?.includes("[[") || s?.includes("]]"));
}
export type SigningView = {
  language: Language;
  session: string;
  title: string;
  filename: string;
  sha256: string;
  name: string;
  expiresAt: string;
  signedHash?: string;
  signed: boolean;
  completed: boolean;
};
export function acceptanceText(language: Language) {
  return language === "sv"
    ? "Jag har läst avtalet, godkänner villkoren och intygar att jag har rätt att underteckna det."
    : "I have read the agreement, accept its terms and confirm that I am authorised to sign it.";
}
