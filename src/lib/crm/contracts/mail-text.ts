import type { Contract, Language, Person } from "./types";

export function defaultSubject(language: Language, title: string) {
  return (language === "sv" ? "Avtal för signering – " : "Agreement for signature – ") + title;
}

export function defaultBody(language: Language, days: number) {
  return language === "sv"
    ? `Hej [förnamn]!\n\nHär får du ett avtal från StayOnSite. Du har ${days} ${days === 1 ? "dag" : "dagar"} på dig att läsa igenom och signera det.`
    : `Hi [förnamn],\n\nStayOnSite has sent you an agreement. You have ${days} ${days === 1 ? "day" : "days"} to review and sign it.`;
}

export function codeInstructions(language: Language) {
  return language === "sv"
    ? "När du öppnar länken får du en engångskod i ett separat mejl om du inte redan har en giltig kod. Använd den senaste koden för det här avtalet."
    : "When you open the link, we'll send you a one-time code in a separate email unless you already have a valid code. Use the latest code for this agreement.";
}

export function invitation(
  contract: Pick<Contract, "id" | "language" | "title" | "message" | "days" | "subject" | "body">,
  person: Person,
  url: string,
  reminder: boolean,
) {
  const { language, title, days, message, body, subject } = contract;
  const personalize = (s: string) => s.replaceAll("[förnamn]", () => person.name.split(" ")[0]);
  const sv = language === "sv";
  const opening = reminder
    ? sv ? "Hej [förnamn]!\n\nHär får du en ny personlig länk till avtalet. Den ersätter länken i det tidigare mejlet. Sista dagen för signering är densamma."
      : "Hi [förnamn],\n\nHere is your new personal link to the agreement. It replaces the previous link. The signing deadline stays the same."
    : body || defaultBody(language, days);
  return {
    subject: reminder ? (sv ? "Ny länk för signering – " : "New signing link – ") + title
      : personalize(subject || defaultSubject(language, title)),
    text: [
      personalize(opening),
      (sv ? "Avtalsreferens " : "Agreement reference ") + contract.id,
      !body && message ? personalize(message) : "",
      codeInstructions(language) + "\n" + url,
      sv ? "Spara mejlet så att du kan hämta din kopia när alla har signerat. Dela inte länken eller koden med någon."
        : "Keep this email to download your copy once everyone has signed. Please keep the link and code private.",
      sv ? "Har du frågor eller har mejlet kommit fel? Svara gärna på det här mejlet.\n\nVänliga hälsningar\nStayOnSite"
        : "If you have questions or received this email by mistake, please reply to let us know.\n\nBest regards,\nStayOnSite",
    ].filter(Boolean).join("\n\n"),
  };
}
