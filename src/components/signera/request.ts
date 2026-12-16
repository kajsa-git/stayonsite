import type { Language } from "@/lib/crm/contracts/types";
import { copy } from "./copy";

type SigningAction =
  | { action: "request"; token: string; automatic?: true }
  | { action: "verify"; token: string; code: string }
  | { action: "file"; session: string; file: "original" | "signed" }
  | { action: "sign"; session: string; name: string; sha256: string; accepted: true }
  | { action: "decline"; session: string; reason?: string };

export class SigningError extends Error {
  constructor(message: string, public readonly status?: number, public readonly retryAfter?: number) {
    super(message);
  }
}

export async function post(lang: Language, data: SigningAction, signal?: AbortSignal) {
  const response = await fetch("/api/signera", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "same-origin",
    body: JSON.stringify(data),
    signal,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const retryAfter = response.status === 429 && body?.needsNewCode === true &&
      Number.isInteger(body.retryAfter) && body.retryAfter > 0 && body.retryAfter <= 3600 ? body.retryAfter : undefined;
    throw new SigningError((lang === "en" ? body?.errorEn : body?.error) || copy[lang].network, response.status, retryAfter);
  }
  return response;
}

export function message(lang: Language, error: unknown) {
  return error instanceof SigningError ? error.message : copy[lang].network;
}
