import { describe, expect, it } from "vitest";
import { codeMail, origin } from "./contracts/mail";
import { invitation } from "./contracts/mail-text";
import { parseGmailMessage } from "./gmail";

const token = "A_z-1".repeat(8) + "bC2";
const code = "001928";

function message(text: string, html: string, subject = "", snippet = "") {
  const part = (mimeType: string, content: string) => ({
    mimeType, body: { data: Buffer.from(content).toString("base64url") },
  });
  return parseGmailMessage({
    id: "message", threadId: "thread", snippet,
    payload: {
      headers: [{ name: "Subject", value: subject }],
      parts: [part("text/plain", text), part("text/html", html)],
    },
  });
}

describe("signeringsuppgifter i Gmail-synken", () => {
  it.each(["sv", "en"] as const)("döljer personliga länkar och engångskoder även i citerade svar (%s)", language => {
    const url = `${origin}/signera?lang=${language}#${token}`;
    const invite = invitation({ id: "demo", language, title: "Test", message: "", days: 7, expiresAt: null },
      { name: "Exempel", email: "signer@example.com" }, url, false);
    const otp = codeMail(code, language);
    const line = otp.text.split("\n")[0];
    const parsed = message(
      `Tack!\r\n> ${invite.text}\r\n> ${otp.text}`,
      `<p>Tack!</p><blockquote><a href="${url}">${url}</a> ${line}</blockquote>`,
      `Re: ${line} · ${url}`,
      `Tack! ${line} ${url.replace("#", "&#35;")}`,
    );
    for (const field of [parsed.text, parsed.html, parsed.subject, parsed.snippet]) {
      expect(field).not.toContain(token);
      expect(field).not.toContain(code);
      expect(field).toContain("[signeringslänk dold]");
      expect(field).toContain("[kod dold]");
    }
    expect(parsed.text).toContain("Tack!");
    expect(parsed.html).toContain("<p>Tack!</p>");
    const quoted = message("", `<blockquote>${invite.html}${otp.html}</blockquote>`);
    expect(quoted.html).not.toContain(code);
    expect(quoted.html).not.toContain(token);
    expect(quoted.html).toContain("[kod dold]");
    expect(quoted.html).toContain("[signeringslänk dold]");
  });

  it("tar bort länkfragment även vid radbrytning, HTML-kodning och länkomskrivning", () => {
    const url = `${origin}/signera?lang=sv#${token}`;
    const parsed = message(
      `> ${url.slice(0, -9)}\r\n> ${url.slice(-9)}\r\n> StayOnSite-kod:\r\n> ${code}`,
      `<a href="https://example.com/?target=${encodeURIComponent(url)}">${url.replace("#", "&#x23;")}<br>${url.slice(0, -8)}<wbr>${url.slice(-8)}</a>
      <b>StayOnSite&nbsp;code:</b>&nbsp;<strong>${code}</strong>`,
    );
    expect(parsed.text).not.toContain(token.slice(-9));
    expect(parsed.html).not.toContain(token.slice(-8));
    expect(parsed.text).not.toContain(code);
    expect(parsed.html).not.toContain(code);
  });

  it("rensar även metadata utan mejlkropp", () => {
    const msg = parseGmailMessage({
      id: "metadata", threadId: "thread",
      snippet: `StayOnSite-kod: ${code} /signera?lang=en#${token}`,
    });
    expect(msg.snippet).toBe("StayOnSite-kod: [kod dold] [signeringslänk dold]");
    expect(msg.text).toBe("");
    expect(msg.html).toBeNull();
  });

  it("döljer även avklippta förhandsvisningar från Gmail", () => {
    expect(message("", "", "", "/signera?lang=en#" + token.slice(0, 40) + "…").snippet)
      .toBe("[signeringslänk dold]…");
    expect(message("", "", "", "StayOnSite code: 00192...").snippet)
      .toBe("StayOnSite code: [kod dold]...");
  });

  it("bevarar andra koder, referensnummer och länkar oförändrade", () => {
    const text = `Kod: ${code}. StayOnSite-kod: 1234567. Referens ${code}. https://example.com/signera?lang=sv#${token} ${origin}/erbjudande/${token}`;
    const html = `<p>${text}</p>`;
    expect(message(text, html, text, text)).toMatchObject({ text, html, subject: text, snippet: text });
  });
});
