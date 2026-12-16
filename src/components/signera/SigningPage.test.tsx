import { createHash, webcrypto } from "node:crypto";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptanceText, type SigningView } from "@/lib/crm/contracts/types";
import { SigningPage } from "./SigningPage";

vi.mock("./PdfPages", () => ({
  PdfPages: ({ file }: { file: Blob }) => <div data-testid="pages">{file.type}</div>,
}));

const token = "Test_1-".repeat(6) + "0";
const pdf = "%PDF-1.7\n...\n%%EOF";
const signedPdf = "%PDF-1.7\n...\nsigning certificate\n%%EOF";
const signedHash = createHash("sha256").update(signedPdf).digest("hex");
const view: SigningView = {
  session: "test-session",
  language: "sv",
  title: "Testavtal",
  filename: "original.pdf",
  sha256: createHash("sha256").update(pdf).digest("hex"),
  signedHash: undefined,
  name: "Åsa Andersson",
  expiresAt: "2030-01-01T10:00:00Z",
  signed: false,
  completed: false,
};
const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const revoke = vi.fn();
const create = vi.fn();

function open(lang = "sv", hash = token) {
  history.replaceState(null, "", `/signera?lang=${lang}#${hash}`);
  render(<StrictMode><SigningPage /></StrictMode>);
}

function serve(overrides: Partial<SigningView> = {}, receipt = signedPdf) {
  request.mockImplementation(async (url, init) => {
    const { action, file } = JSON.parse(String(init.body));
    if (action === "verify") return Response.json({ ...view, ...overrides });
    if (action === "file") return new Response(file === "original" ? pdf : receipt, { headers: { "content-type": "application/pdf" } });
    if (action === "sign") return Response.json({ ...view, signed: true, completed: true, signedHash });
    return Response.json({ ok: true, reused: false, retryAfter: 60 });
  });
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

async function verify() {
  open();
  await screen.findByRole("button", { name: "Skicka ny kod (60 s)" });
  const input = await screen.findByLabelText("Sexsiffrig engångskod");
  expect(screen.getByRole("button", { name: /Skicka ny kod/ })).toBeDisabled();
  fireEvent.change(input, { target: { value: "000012" } });
  click("Öppna avtalet");
}

const actions = () => request.mock.calls.map(([, request]) => JSON.parse(String(request.body)));

beforeEach(() => {
  // input-otp uses hit testing to avoid password manager badges in browsers.
  document.elementFromPoint = vi.fn(() => null);
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = create.mockReturnValue("blob:testing");
    static revokeObjectURL = revoke;
  });
  serve();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  history.replaceState(null, "", "/");
});

describe("personal signing link", () => {
  it("removes the fragment and requests one code for a visible link in Strict Mode", async () => {
    open("en");
    const input = await screen.findByLabelText("Six-digit code");
    expect(input).toHaveAttribute("autocomplete", "one-time-code");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(await screen.findByText(/We sent the code in a separate email/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Open agreement" })).toBeDisabled();
    expect(location.hash).toBe("");
    expect(screen.queryByText(view.title)).toBeNull();
    expect(screen.queryByText(view.name)).toBeNull();
    expect(screen.getByText(/Save the email with your personal link/)).toBeVisible();
    expect(screen.getByRole("link", { name: "+46 76-249 84 86" })).toHaveAttribute("href", "tel:+46762498486");
    expect(screen.getByRole("link", { name: "kajsa@stayonsite.se" })).toHaveAttribute("href", "mailto:kajsa@stayonsite.se");
    fireEvent(document, new Event("visibilitychange"));
    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith("/api/signera", expect.objectContaining({
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
      body: JSON.stringify({ action: "request", token, automatic: true }),
    }));
  });

  it("waits for visibility and prerender activation before requesting a code", async () => {
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    open();
    expect(location.hash).toBe("");
    expect(request).not.toHaveBeenCalled();
    Object.defineProperty(document, "prerendering", { value: true, configurable: true });
    try {
      visibility.mockReturnValue("visible");
      fireEvent(document, new Event("visibilitychange"));
      expect(request).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(document, "prerendering");
    }
    fireEvent(document, new Event("prerenderingchange"));
    fireEvent(document, new Event("visibilitychange"));
    await screen.findByRole("button", { name: "Skicka ny kod (60 s)" });
    expect(actions()).toEqual([{ action: "request", token, automatic: true }]);
  });

  it("uses the current code, accepts a pasted code with leading zeros and waits for confirmation", async () => {
    request.mockResolvedValueOnce(Response.json({ ok: true, reused: true, retryAfter: 0 }));
    open();
    expect(await screen.findByText(/gäller fortfarande/)).toBeVisible();
    const input = screen.getByLabelText("Sexsiffrig engångskod");
    fireEvent.paste(input, { clipboardData: { getData: () => "000 012" } });
    expect(input).toHaveValue("000012");
    expect(screen.getByRole("button", { name: "Skicka ny kod" })).toBeEnabled();
    expect(request).toHaveBeenCalledOnce();
    click("Öppna avtalet");
    await screen.findByRole("region", { name: "Din underskrift" });
    expect(actions()[1]).toEqual({ action: "verify", token, code: "000012" });
  });

  it("uses the server's cooldown and only requests a replacement code manually", async () => {
    request.mockResolvedValueOnce(Response.json({ ok: true, reused: true, retryAfter: 17 }));
    open();
    const resend = await screen.findByRole("button", { name: "Skicka ny kod (17 s)" });
    expect(resend).toBeDisabled();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 18_000);
    fireEvent(document, new Event("visibilitychange"));
    expect(resend).toBeEnabled();
    expect(request).toHaveBeenCalledOnce();
    click("Skicka ny kod");
    expect(await screen.findByRole("button", { name: "Skicka ny kod (60 s)" })).toBeDisabled();
    expect(actions()).toEqual([{ action: "request", token, automatic: true }, { action: "request", token }]);
  });

  it.each([
    ["sv", 17, "Skicka ny kod", "17 s", "Du behöver en ny engångskod", "Sexsiffrig engångskod"],
    ["en", 126, "Send new code", "2 min 6 s", "You need a new one-time code", "Six-digit code"],
  ] as const)("waits for a manual request when no usable code remains (%s)", async (lang, delay, label, clock, help, input) => {
    request.mockResolvedValueOnce(Response.json({ needsNewCode: true, retryAfter: delay }, { status: 429 }));
    open(lang);
    const send = await screen.findByRole("button", { name: label + " (" + clock + ")" });
    expect(send).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(help);
    expect(screen.queryByLabelText(input)).toBeNull();
    expect(screen.queryByText(view.title)).toBeNull();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + delay * 1000);
    fireEvent(document, new Event("visibilitychange"));
    expect(send).toBeEnabled();
    expect(request).toHaveBeenCalledOnce();
    click(label);
    expect(await screen.findByLabelText(input)).toBeEnabled();
    expect(await screen.findByRole("button", { name: label + " (60 s)" })).toBeDisabled();
    expect(actions()).toEqual([{ action: "request", token, automatic: true }, { action: "request", token }]);
  });

  it("does not infer code availability from a generic rate limit", async () => {
    request.mockResolvedValueOnce(Response.json({ error: "Försök senare", retryAfter: 17 }, { status: 429 }));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Försök senare");
    expect(screen.queryByText(/Du behöver en ny engångskod/)).toBeNull();
    expect(request).toHaveBeenCalledOnce();
  });

  it("allows a manual retry if the automatic email request fails", async () => {
    request.mockRejectedValueOnce(new Error("offline"));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Kontrollera din uppkoppling");
    fireEvent(document, new Event("visibilitychange"));
    expect(request).toHaveBeenCalledOnce();
    click("Skicka ny kod");
    await screen.findByRole("button", { name: "Skicka ny kod (60 s)" });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(actions()[1]).toEqual({ action: "request", token });
  });

  it("guides recipients to a new link instead of allowing retries on a revoked link", async () => {
    request.mockResolvedValueOnce(Response.json({ error: "Ogiltig länk" }, { status: 410 }));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent("Behöver du en ny länk");
    expect(screen.queryByLabelText("Sexsiffrig engångskod")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(request).toHaveBeenCalledOnce();
  });

  it.each(["", "not-a-token"])("does not submit missing or malformed tokens (%s)", async hash => {
    open("sv", hash);
    expect(await screen.findByText("Öppna din personliga länk")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("shows a bilingual API error without exposing any agreement details", async () => {
    open("en");
    await screen.findByRole("button", { name: "Send new code (60 s)" });
    request.mockResolvedValueOnce(Response.json({ error: "Fel kod", errorEn: "Invalid code" }, { status: 400 }));
    const input = await screen.findByLabelText("Six-digit code");
    fireEvent.change(input, { target: { value: "000001" } });
    click("Open agreement");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid code");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.getByRole("button", { name: "Open agreement" })).toBeDisabled();
    expect(screen.queryByText(view.title)).toBeNull();
    expect(actions()).toEqual([{ action: "request", token, automatic: true }, { action: "verify", token, code: "000001" }]);
  });

  it("reads the complete text and checks the original without leaving the signing page", async () => {
    const readingText = "Parter\nLina och StayOnSite\n\nHyrestid\nMars till maj\n\nHyra\nBelopp enligt bilaga";
    serve({ readingText });
    await verify();
    await screen.findByRole("region", { name: "Din underskrift" });
    const article = screen.getByRole("article");
    expect(screen.getByText("Avtal till Åsa Andersson från Kajsa på StayOnSite")).toBeVisible();
    expect(screen.getByText("1 jan").parentElement).toHaveTextContent("Signera senast 1 jan");
    for (const control of [screen.getByRole("button", { name: "Visa PDF" }), screen.getByRole("link", { name: "Hämta PDF" })]) {
      expect(control.compareDocumentPosition(article) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(article.querySelectorAll("section")).toHaveLength(3);
    expect(screen.getByText("Mars till maj")).toBeVisible();
    expect(screen.queryByText("Hitta i avtalet")).toBeNull();
    expect(screen.getByRole("heading", { name: "Hyrestid" })).toBeVisible();
    click("Visa PDF");
    expect(screen.getByTestId("pages")).toHaveTextContent("application/pdf");
    expect(screen.queryByRole("article")).toBeNull();
    click("Läs som webbsida");
    expect(screen.getByText("Belopp enligt bilaga")).toBeVisible();
    expect(screen.getByText(view.name)).toBeVisible();
    expect(document.querySelector('iframe, a[target="_blank"]')).toBeNull();
    expect(actions().map(i => i.action)).toEqual(["request", "verify", "file"]);
  });

  it("keeps the verified formatting after one person signs while other signatures are pending", async () => {
    const readingText = "Hyra\nBelopp";
    serve({ readingText, format: [
      { kind: "heading", from: 0, to: 4 }, { kind: "italic", from: 5, to: 11 }, { kind: "bold", from: 5, to: 11 },
    ] });
    await verify();
    await screen.findByRole("region", { name: "Din underskrift" });
    const article = screen.getByRole("article");
    expect(article.textContent).toBe(readingText);
    expect(article.querySelector("h2")?.textContent).toBe("Hyra");
    expect(article.querySelector("strong em")?.textContent).toBe("Belopp");
    fireEvent.click(screen.getByRole("checkbox", { name: acceptanceText("sv") }));
    request.mockResolvedValueOnce(Response.json({ ...view, signed: true }));
    click("Signera avtalet");
    expect(await screen.findByText("Du har signerat")).toBeVisible();
    expect(screen.getByText("Det här händer nu")).toBeVisible();
    expect(screen.queryByRole("article")).toBeNull();
    click("Visa avtalet");
    expect(screen.getByRole("article").querySelector("strong em")?.textContent).toBe("Belopp");
  });

  it("shows only verified names and signing status with a safe way to report mistakes", async () => {
    serve({ participants: [{ name: "Bo Lind", signed: true }, { name: "Lina Lund", signed: false }] });
    await verify();
    const card = within(await screen.findByRole("region", { name: "Din underskrift" }));
    expect(card.getByText(view.name)).toBeVisible();
    expect(card.queryByRole("textbox")).toBeNull();
    expect(card.getByRole("link", { name: /Mejla Kajsa/ })).toHaveAttribute("href", "mailto:kajsa@stayonsite.se");
    const others = screen.getByRole("list", { name: "Övriga undertecknare" });
    expect(within(others).getByText("Bo Lind").closest("li")).toHaveTextContent("Signerat");
    expect(within(others).getByText("Lina Lund").closest("li")).toHaveTextContent("Väntar på underskrift");
    expect(card.getByText(/När alla har signerat/)).toBeVisible();
    click("Gå till underskrift");
    expect(screen.getByRole("region", { name: "Din underskrift" })).toHaveFocus();
    expect(location.hash).toBe("");
    expect(actions().map(i => i.action)).toEqual(["request", "verify", "file"]);
  });

  it("signs exactly once with the verified name and consent without a second dialog", async () => {
    await verify();
    const sign = await screen.findByRole("button", { name: "Signera avtalet" });
    expect(sign).toBeEnabled();
    const consent = screen.getByRole("checkbox", { name: acceptanceText("sv") });
    fireEvent.click(sign);
    expect(consent).toHaveFocus();
    expect(consent).toHaveAccessibleDescription(/Kryssa i rutan/);
    expect(screen.getByRole("alert")).toBeVisible();
    fireEvent.click(consent);
    expect(consent).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(actions().find(item => item.action === "sign")).toBeUndefined();
    fireEvent.click(sign);
    fireEvent.click(sign);
    expect(sign).toBeDisabled();
    expect(sign).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    const link = await screen.findByRole("link", { name: "Hämta signerat avtal" }, { timeout: 8000 });
    expect(link).toHaveAttribute("download", "original-signerat.pdf");
    expect(screen.queryByTestId("pages")).toBeNull();
    click("Visa PDF");
    expect(screen.getByTestId("pages")).toBeVisible();
    const technical = screen.getByText("Teknisk information");
    expect(technical.closest("details")).not.toHaveAttribute("open");
    fireEvent.click(technical);
    expect(within(technical.closest("details")!).getByText(signedHash)).toBeVisible();
    expect(within(technical.closest("details")!).getByText(view.sha256)).toBeVisible();
    expect(screen.getByText("Alla har signerat")).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(actions().filter(item => item.action === "sign")).toEqual([{
      action: "sign", session: view.session, name: view.name, accepted: true, sha256: view.sha256,
    }]);
    expect(actions().at(-1)).toEqual({ action: "file", file: "signed", session: view.session });
    expect(revoke).toHaveBeenCalledWith("blob:testing");
  });

  it("hides the signature controls and the link when PDF bytes differ from the expected digest", async () => {
    serve({ sha256: "0".repeat(64), readingText: "Ska aldrig visas" });
    await verify();
    expect(await screen.findByRole("alert")).toHaveTextContent("Filen stämmer inte");
    expect(screen.queryByText("Ska aldrig visas")).toBeNull();
    expect(screen.queryByRole("button", { name: "Gå till underskrift" })).toBeNull();
    expect(document.querySelector("a[download]")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(create).not.toHaveBeenCalled();
    const calls = request.mock.calls.length;
    click("Försök igen");
    await waitFor(() => expect(request).toHaveBeenCalledTimes(calls + 1));
  });

  it("uses the verified language and never offers to sign twice", async () => {
    serve({ signed: true, language: "en" });
    await verify();
    expect(await screen.findByText("You have signed")).toBeVisible();
    expect(screen.getByText("What happens next")).toBeVisible();
    expect(screen.getByText(/Save the email so you can download/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Go to signature" })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(await screen.findByRole("link", { name: "Download PDF" })).toHaveAttribute("download", "original.pdf");
  });

  it("only fetches a completed agreement's original on explicit request and retries a failed download", async () => {
    serve({ signed: true, completed: true, language: "en", signedHash });
    const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await verify();
    await screen.findByRole("link", { name: "Download signed PDF" });
    expect(actions().some(item => item.file === "original")).toBe(false);
    request.mockRejectedValueOnce(new Error("offline"));
    click("Download original");
    expect(await screen.findByRole("alert")).toHaveTextContent("Check your connection");
    expect(download).not.toHaveBeenCalled();
    click("Download original");
    const original = await screen.findByRole("link", { name: "Download original" });
    expect(original).toHaveAttribute("download", view.filename);
    expect(download).toHaveBeenCalledOnce();
    expect(actions().at(-1)).toEqual({ action: "file", file: "original", session: view.session });
  });

  it("refuses a completed agreement's original if its checksum differs", async () => {
    serve({ signed: true, completed: true, signedHash, sha256: "0".repeat(64) });
    const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await verify();
    await screen.findByRole("link", { name: "Hämta signerat avtal" });
    click("Hämta original");
    expect(await screen.findByRole("alert")).toHaveTextContent("Filen stämmer inte");
    expect(screen.queryByText("Ska aldrig visas")).toBeNull();
    expect(screen.queryByRole("button", { name: "Gå till underskrift" })).toBeNull();
    expect(download).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: "Hämta original" })).toBeNull();
  });

  it.each([
    ["the original instead of the completed PDF", signedHash, pdf],
    ["a changed certificate", signedHash, signedPdf + "changed"],
    ["a missing receipt digest", null, signedPdf],
    ["the original and its digest as a completed PDF", view.sha256, pdf],
  ] as const)("blocks previews and downloads for %s", async (_, digest, bytes) => {
    serve({ signed: true, completed: true, signedHash: digest }, bytes);
    await verify();
    expect(await screen.findByRole("alert")).toHaveTextContent("Det signerade avtalet kunde inte verifieras");
    expect(document.querySelector("a[download]")).toBeNull();
    expect(screen.queryByTitle(view.title)).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("clears the PDF and asks for a fresh code when a suspended tab returns after 20 minutes", async () => {
    await verify();
    await screen.findByRole("region", { name: "Din underskrift" });
    const calls = request.mock.calls.length;
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 21 * 60_000);
    fireEvent(document, new Event("visibilitychange"));
    expect(screen.getByText(/Din session har gått ut/)).toBeInTheDocument();
    expect(screen.queryByText(view.title)).toBeNull();
    expect(revoke).toHaveBeenCalledWith("blob:testing");
    fireEvent(document, new Event("visibilitychange"));
    expect(request).toHaveBeenCalledTimes(calls);
    click("Skicka engångskod");
    await screen.findByRole("button", { name: "Skicka ny kod (60 s)" });
    expect(actions().at(-1)).toEqual({ action: "request", token });
  });

  it("shows the English decline warning and sends an optional reason only after confirmation", async () => {
    serve({ language: "en", participants: [{ name: "Bo Lind", signed: true }] });
    await verify();
    await screen.findByRole("region", { name: "Your signature" });
    expect(screen.getByText("Agreement for Åsa Andersson from Kajsa at StayOnSite")).toBeVisible();
    expect(screen.getByRole("list", { name: "Other signers" })).toHaveTextContent("Signed");
    click("Decline to sign");
    const modal = screen.getByRole("alertdialog");
    expect(modal).toHaveTextContent("for all parties");
    const input = within(modal).getByRole("textbox", { name: /optional/ });
    expect(input).toHaveAttribute("maxlength", "500");
    fireEvent.change(input, { target: { value: "  Please correct the date.  " } });
    expect(actions().find(item => item.action === "decline")).toBeUndefined();
    click("Yes, decline");
    expect(await screen.findByText("You declined to sign")).toBeVisible();
    expect(actions().at(-1)).toEqual({ action: "decline", session: view.session, reason: "Please correct the date." });
    expect(screen.queryByText("Bo Lind")).toBeNull();
  });

  it("requires an explicit decline and then removes the PDF", async () => {
    await verify();
    await screen.findByRole("region", { name: "Din underskrift" });
    click("Avstå från att signera");
    expect(screen.getByRole("alertdialog")).toHaveTextContent("för alla parter");
    fireEvent.change(screen.getByRole("textbox", { name: /valfritt/ }), { target: { value: "Inte nu" } });
    click("Gå tillbaka");
    expect(actions().find(item => item.action === "decline")).toBeUndefined();
    click("Avstå från att signera");
    expect(screen.getByRole("textbox", { name: /valfritt/ })).toHaveValue("");
    click("Ja, avstå");
    expect(await screen.findByText("Du har avstått från att signera")).toBeVisible();
    expect(screen.queryByText(view.title)).toBeNull();
    expect(actions().at(-1)).toEqual({ action: "decline", session: view.session });
    expect(revoke).toHaveBeenCalledWith("blob:testing");
  });
});
