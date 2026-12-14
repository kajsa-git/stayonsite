import { Resend } from "resend";
import { codeInstructions } from "./mail-text";
import { ContractError } from "./response";
import type { Contract, Language } from "./types";

export const origin = "https://www.stayonsite.se";

export function requireMailer() {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM || !process.env.AUTH_SECRET) {
    throw new ContractError(503, "Mejltjänsten för avtal är inte konfigurerad.", "Email delivery is unavailable.");
  }
}

export async function sendMail(
  to: string, mail: { subject: string; text: string }, key: string, beforeRetry?: () => Promise<void>,
) {
  requireMailer();
  const service = new Resend(process.env.RESEND_API_KEY);
  for (let attempt = 0; attempt < 4; attempt++) {
    // A link or code can be replaced while the provider asks us to wait.
    if (attempt > 0 && beforeRetry) await beforeRetry();
    const result = await service.emails.send({
      from: process.env.RESEND_FROM!,
      to,
      replyTo: "kajsa@stayonsite.se",
      ...mail,
    }, { idempotencyKey: key });
    if (result.data?.id) return result.data.id;
    const status = result.error?.statusCode;
    if (attempt === 3 || !(status === 429 || status >= 500)) break;
    // Keep retries bounded and reuse the exact same idempotency key.
    await new Promise(resolve => setTimeout(resolve, 1100 * (attempt + 1)));
  }
  throw new Error("Contract mail failed");
}

export function codeMail(code: string, language: Language) {
  return language === "sv" ? {
    subject: "Din engångskod för avtal hos StayOnSite",
    text: `StayOnSite-kod: ${code}\n\nKoden gäller i 10 minuter. Skriv in den på sidan där du öppnade avtalet. Dela aldrig koden med någon. Om du inte har öppnat avtalslänken kan du bortse från mejlet.`,
  } : {
    subject: "Your one-time code for a StayOnSite agreement",
    text: `StayOnSite code: ${code}\n\nEnter this code on the page where you opened the agreement within 10 minutes. Never share it with anyone. If you did not open the agreement link, ignore this email.`,
  };
}

export function completedMail(doc: Contract, token: string) {
  const url = `${origin}/signera?lang=${doc.language}#${token}`;
  return doc.language === "sv" ? {
    subject: `Alla har signerat – ${doc.title}`,
    text: "Alla har nu signerat avtalet. Hämta avtalet med signeringsintyg via din personliga länk inom 30 dagar. Dela inte länken eller koden.\n\n" + codeInstructions(doc.language) + "\n\nAvtalsreferens " + doc.id + "\n" + url + "\n\nOm du behöver hjälp kan du svara på det här mejlet.\n\nVänliga hälsningar\nStayOnSite",
  } : {
    subject: `Everyone has signed – ${doc.title}`,
    text: "Everyone has now signed the agreement. Use your personal link to download the agreement with the signing record within 30 days. Keep your link and code private.\n\n" + codeInstructions(doc.language) + "\n\nAgreement reference " + doc.id + "\n" + url + "\n\nPlease reply to this email if you need help.\n\nBest regards,\nStayOnSite",
  };
}
