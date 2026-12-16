import { describe, expect, it } from "vitest";
import { codeMail, completedMail, origin } from "./mail";
import { invitation } from "./mail-text";
import type { Contract, Person } from "./types";

const person: Person = { name: "Åsa Andersson", email: "asa@example.test" };
const doc: Contract = {
  id: "contract-1", title: "Testavtal", language: "sv", days: 14, revision: 1, signers: [], events: [],
  message: "", filename: "avtal.pdf", sha256: "", status: "pending", content: "Får inte visas i mejl",
  createdAt: "2026-03-17T14:37:00.000Z", expiresAt: "2026-03-31T14:37:00.000Z", completedAt: null,
};
const link = `${origin}/signera?lang=sv#${"A".repeat(43)}`;

describe.each(["sv", "en"] as const)("contract mail in %s", language => {
  const sv = language === "sv";
  const greeting = sv ? "Hej Åsa," : "Hi Åsa,";
  const reference = (sv ? "Avtalsreferens " : "Agreement reference ") + doc.id;
  const url = link.replace("lang=sv", "lang=" + language);

  it.each([false, true])("personalises invitation or reminder %s in both formats", reminder => {
    const mail = invitation({ ...doc, language }, person, url, reminder);
    for (const body of [mail.html, mail.text]) {
      expect(body).toContain(greeting);
      expect(body).toContain(url);
      expect(body).toContain(sv ? "31 mars 2026 kl. 16:37 (svensk tid)" : "31 March 2026 at 16:37 (Swedish time)");
      expect(body).toContain("Kajsa Sihlén");
      expect(body).toContain(reference);
      expect(body.indexOf(url)).toBeLessThan(body.indexOf("16:37"));
      expect(body.indexOf(reference)).toBeGreaterThan(body.indexOf("Kajsa Sihlén"));
      expect(body).not.toContain(doc.content);
      if (reminder) {
        expect(body).toContain(sv ? "Avtalet väntar på din underskrift" : "Your agreement is waiting for your signature");
        expect(body).not.toMatch(/ersätter|replaces/);
      }
    }
    expect(mail.html).toContain(`href="${url}"`);
    expect(mail.text.endsWith(reference)).toBe(true);
  });

  it("uses the final 30-day download window and preserves the checksum", () => {
    const mail = completedMail({ ...doc, language, status: "completed", completedAt: "2026-10-01T22:15:00Z" },
      "B".repeat(43), person, "abc".repeat(20));
    for (const body of [mail.html!, mail.text]) {
      expect(body).toContain(greeting);
      expect(body).toContain(sv ? "31 oktober 2026 kl. 23:15" : "31 October 2026 at 23:15");
      expect(body).toContain("abc".repeat(20));
      expect(body).toContain("#" + "B".repeat(43));
      expect(body).not.toContain(doc.content);
    }
    expect(mail.text.endsWith(reference)).toBe(true);
  });

  it("includes the one-time code and does not include a link", () => {
    const mail = codeMail("005621", language);
    for (const body of [mail.html, mail.text]) {
      expect(body).toContain("005621");
      expect(body).toContain(sv ? "10 minuter" : "10 minutes");
      expect(body).not.toContain("href=");
    }
  });
});

it("escapes all sender and recipient copy and keeps the button above long messages", () => {
  const hostile = {
    ...doc, body: `Hej [förnamn],\r\n\r\n<img src=x onerror=alert(1)> & "text" '${"r".repeat(400)}'`,
    subject: "Ditt [förnamn]\r\nBcc: surprise", id: "</p><script>1</script>",
  };
  const mail = invitation(hostile, { ...person, name: "<Åsa$&> Andersson" }, link, false);
  expect(mail.subject).not.toMatch(/[\r\n]/);
  expect(mail.html).not.toMatch(/<img|<script|<Åsa/);
  expect(mail.html).toContain("&lt;Åsa$&amp;&gt;");
  expect(mail.html).toContain("&amp; &quot;text&quot; &#39;");
  expect(mail.html.indexOf("href=")).toBeLessThan(mail.html.indexOf("&lt;img"));
  expect(mail.text).toContain("<Åsa$&>");
  expect(mail.text).toContain("r".repeat(400));
  expect(invitation(doc, person, "javascript:alert(1)", false).html).not.toContain("href=");
  expect(invitation(doc, person, "[personlig länk]", false).text).toContain("[personlig länk]");
});
