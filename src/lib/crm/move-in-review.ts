import { firstNameOf } from "./sms-templates";

export const REVIEW_URL = "https://g.page/r/CcBH36cXOKj8EBM/review";

export function hasReviewLink(body: string) {
  return body.split(/\s+/).includes(REVIEW_URL);
}

export function reviewDraft(
  name: string | null,
  language: "sv" | "en" | "pl",
  channel: "email" | "sms" | "whatsapp" | "messenger",
) {
  const first = firstNameOf(name);
  const person = first && /^[\p{L}’'-]+$/u.test(first) ? ` ${first}` : "";
  const email = channel === "email";
  if (language === "en") {
    return {
      subject: "How did the move-in go?",
      body: `Hi${person}!${email ? "\n\n" : " "}I hope the move-in went smoothly. Would you mind sharing a few words on Google about your experience with StayOnSite?${email ? " It helps other companies looking for accommodation for their teams." : ""}\n${REVIEW_URL}\n\nThank you!\nKajsa, StayOnSite`,
    };
  }
  if (language === "pl") {
    return {
      subject: "Jak przebiegło zakwaterowanie?",
      body: `Dzień dobry!\n\nMam nadzieję, że zakwaterowanie przebiegło sprawnie. Czy mogę prosić o krótką opinię w Google na temat współpracy ze StayOnSite?${email ? " Państwa opinia pomoże innym firmom szukającym noclegów dla swoich pracowników." : ""}\n${REVIEW_URL}\n\nDziękuję i pozdrawiam\nKajsa, StayOnSite`,
    };
  }
  return {
    subject: "Hur gick inflyttningen?",
    body: `Hej${person}!${email ? "\n\n" : " "}Hoppas att inflyttningen gick bra. Vill du skriva några rader på Google om hur du upplevde vår hjälp med boendet?${email ? " Det hjälper andra företag som letar boende till sina medarbetare." : ""}\n${REVIEW_URL}\n\nStort tack!\nKajsa, StayOnSite`,
  };
}
