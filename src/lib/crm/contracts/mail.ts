import { Resend } from "resend";
import { codeInstructions, contractMail, firstName, origin, swedishTime, type ContractMail } from "./mail-text";
import { ContractError } from "./response";
import type { Contract, Language, Person } from "./types";

export { origin };

export function requireMailer() {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM || !process.env.AUTH_SECRET) {
    throw new ContractError(503, "Mejltjänsten för avtal är inte konfigurerad.", "Email delivery is unavailable.");
  }
}

export async function sendMail(
  to: string, mail: ContractMail, key: string, beforeRetry?: () => Promise<void>,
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
  const sv = language === "sv";
  return contractMail({
    language,
    subject: sv ? "Din engångskod för avtal hos StayOnSite" : "Your one-time code for a StayOnSite agreement",
    // Keep the label adjacent to the code in both MIME parts. The Gmail
    // importer uses it to redact codes in quoted replies and snippets.
    opening: "",
    deadline: (sv ? "StayOnSite-kod: " : "StayOnSite code: ") + code,
    paragraphs: sv ? [
      "Koden gäller i 10 minuter. Skriv in den på sidan där du öppnade avtalet.",
      "Dela aldrig koden med någon. Om du inte har öppnat avtalslänken kan du bortse från mejlet.",
    ] : [
      "Enter this code on the page where you opened the agreement within 10 minutes.",
      "Never share it with anyone. If you did not open the agreement link, ignore this email.",
    ],
  });
}

export function completedMail(doc: Contract, token: string, person: Person, checksum: string | null): ContractMail {
  const url = `${origin}/signera?lang=${doc.language}#${token}`;
  const sv = doc.language === "sv";
  const until = swedishTime(doc.language, Date.parse(doc.completedAt!) + 30 * 86_400_000);
  return contractMail({
    language: doc.language,
    subject: (sv ? "Alla har signerat – " : "Everyone has signed – ") + doc.title,
    opening: sv
      ? `Hej ${firstName(person)},\n\nAlla har nu signerat avtalet. Här kan du hämta din kopia med signeringsintyg.`
      : `Hi ${firstName(person)},\n\nEveryone has now signed the agreement. You can download your copy with the signing record below.`,
    action: { url, label: sv ? "Hämta signerat avtal" : "Download the signed agreement" },
    deadline: (sv ? "Hämta din kopia senast den " : "Download your copy by ") + until + ".",
    paragraphs: [
      codeInstructions(doc.language),
      sv ? "Dela inte länken eller koden med någon. Svara gärna på det här mejlet om du behöver hjälp."
        : "Keep your link and code private. Please reply to this email if you need help.",
    ],
    checksum,
    reference: doc.id,
  });
}
