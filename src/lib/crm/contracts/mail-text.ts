import type { Contract, Language, Person } from "./types";

export const origin = "https://www.stayonsite.se";
export type ContractMail = { subject: string; text: string; html?: string };

export function defaultSubject(language: Language, title: string) {
  return (language === "sv" ? "Avtal för signering – " : "Agreement for signature – ") + title;
}

export function defaultBody(language: Language, days: number) {
  return language === "sv"
    ? `Hej [förnamn],\n\nHär kommer avtalet från StayOnSite. Du har ${days} ${days === 1 ? "dag" : "dagar"} på dig att läsa igenom och signera det.`
    : `Hi [förnamn],\n\nHere’s your agreement from StayOnSite. You have ${days} ${days === 1 ? "day" : "days"} to review and sign it.`;
}

export function codeInstructions(language: Language) {
  return language === "sv"
    ? "När du öppnar länken får du en engångskod i ett separat mejl om du inte redan har en giltig kod. Använd den senaste koden för det här avtalet."
    : "When you open the link, we'll send you a one-time code in a separate email unless you already have a valid code. Use the latest code for this agreement.";
}

export function swedishTime(language: Language, timestamp: number) {
  return new Intl.DateTimeFormat(language === "sv" ? "sv-SE" : "en-GB", {
    timeZone: "Europe/Stockholm", dateStyle: "long", timeStyle: "short",
  }).format(timestamp) + (language === "sv" ? " (svensk tid)" : " (Swedish time)");
}

export function firstName(person: Person) {
  return person.name.trim().split(/\s+/)[0];
}

function escapeHtml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;").replace(/\r\n?|\n/g, "<br>");
}

type Message = {
  language: Language;
  subject: string;
  opening: string;
  action?: { url: string; label: string };
  deadline?: string;
  paragraphs?: string[];
  checksum?: string | null;
  reference?: string;
};

// Keep the review, plain text fallback and HTML based on the same content.
// Only our own absolute HTTPS links become buttons. Draft previews use a marker.
export function contractMail({ language, subject, opening, action, deadline, paragraphs = [], checksum, reference }: Message) {
  const sv = language === "sv";
  const closing = sv ? "Vänliga hälsningar\nKajsa Sihlén\nStayOnSite" : "Best regards,\nKajsa Sihlén\nStayOnSite";
  const footer = [
    checksum && (sv ? "Kontrollsumma för den färdiga PDF-filen med signeringsintyg" : "Checksum of the completed PDF including the signing record") + ` (SHA-256)\n${checksum}`,
    reference && (sv ? "Avtalsreferens " : "Agreement reference ") + reference,
  ].filter(Boolean).join("\n\n");
  const button = action && action.url.startsWith(origin + "/") && !/\s/.test(action.url)
    ? `<a href="${escapeHtml(action.url)}" style="display:inline-block;background:#0b3047;color:#fff;text-decoration:none;padding:13px 22px;border-radius:6px;font-weight:bold">${escapeHtml(action.label)}</a>`
    : action ? escapeHtml(action.url) : "";
  const paragraph = (s: string) => `<p style="margin:0 0 16px">${escapeHtml(s)}</p>`;
  return {
    subject: subject.replace(/[\r\n]+/g, " "),
    text: [opening, action && `${action.label}\n${action.url}`, deadline, ...paragraphs, closing, footer].filter(Boolean).join("\n\n"),
    html: `<!doctype html><html lang="${sv ? "sv" : "en"}"><body style="margin:0;background:#fff">
      <div style="max-width:560px;margin:0 auto;padding:24px 18px;font:16px/1.5 Arial,sans-serif;color:#142f40;overflow-wrap:anywhere">
        ${opening ? paragraph(opening) : ""}
        ${button ? `<p style="margin:0 0 16px">${button}</p>` : ""}
        ${deadline ? `<p style="margin:0 0 16px"><strong>${escapeHtml(deadline)}</strong></p>` : ""}
        ${paragraphs.filter(Boolean).map(paragraph).join("")}
        ${paragraph(closing)}
        ${footer ? `<p style="margin:24px 0 0;color:#526777;font-size:13px;word-break:break-word">${escapeHtml(footer)}</p>` : ""}
      </div></body></html>`,
  };
}

export function invitation(
  contract: Pick<Contract, "id" | "language" | "title" | "message" | "days" | "subject" | "body" | "expiresAt">,
  person: Person,
  url: string,
  reminder: boolean,
) {
  const { language, title, days, message, body, subject } = contract;
  const personalize = (s: string) => s.replaceAll("[förnamn]", () => firstName(person));
  const sv = language === "sv";
  const copy = reminder
    ? sv ? "Hej [förnamn],\n\nAvtalet väntar på din underskrift. Här kan du läsa igenom och signera det."
      : "Hi [förnamn],\n\nYour agreement is waiting for your signature. You can review and sign it below."
    : body || defaultBody(language, days);
  // Keep the action high even if the sender added a long personal message.
  const content = personalize(copy).replace(/\r\n?/g, "\n");
  const split = content.length > 280 ? Math.max(0, content.lastIndexOf("\n\n", 280)) : content.length;
  const expires = contract.expiresAt ? Date.parse(contract.expiresAt) : Date.now() + days * 86_400_000;
  return contractMail({
    language,
    subject: reminder ? (sv ? "Avtalet väntar på din underskrift – " : "Your agreement is waiting for your signature – ") + title
      : personalize(subject || defaultSubject(language, title)),
    opening: content.slice(0, split),
    action: { label: sv ? "Läs och signera avtalet" : "Review and sign the agreement", url },
    deadline: (sv ? "Signera senast den " : "Please sign by ") + swedishTime(language, expires) + ".",
    paragraphs: [
      content.slice(split).trimStart(),
      !reminder && !body && message ? personalize(message) : "",
      codeInstructions(language),
      sv ? "Länken och koden är personliga. Dela dem inte med någon."
        : "Your link and code are personal. Please keep them private.",
      sv ? "Har du frågor eller har mejlet kommit fel? Svara gärna på det här mejlet."
        : "If you have questions or received this email by mistake, please reply to let me know.",
    ],
    reference: contract.id,
  });
}
