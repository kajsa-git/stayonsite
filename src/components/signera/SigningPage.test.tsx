import { createHash, webcrypto } from "node:crypto";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    await screen.findByLabelText("Ditt fullständiga namn");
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

  it("reads the complete text, navigates and checks the original without leaving the signing page", async () => {
    const readingText = "Parter\nLina och StayOnSite\n\nHyrestid\nMars till maj\n\nHyra\nBelopp enligt bilaga";
    serve({ readingText });
    await verify();
    const name = await screen.findByLabelText("Ditt fullständiga namn");
    const article = screen.getByRole("article");
    expect(article.querySelectorAll("section")).toHaveLength(3);
    expect(screen.getByText("Mars till maj")).toBeVisible();
    fireEvent.change(name, { target: { value: view.name } });
    fireEvent.click(screen.getByText("Hitta i avtalet"));
    click("Hyrestid");
    expect(document.activeElement).toHaveTextContent("Mars till maj");
    expect(location.hash).toBe("");
    click("Visa PDF");
    expect(screen.getByTestId("pages")).toHaveTextContent("application/pdf");
    expect(screen.queryByRole("article")).toBeNull();
    click("Läs som webbsida");
    expect(screen.getByText("Belopp enligt bilaga")).toBeVisible();
    expect(name).toHaveValue(view.name);
    expect(document.querySelector('iframe, a[target="_blank"]')).toBeNull();
    expect(actions().map(i => i.action)).toEqual(["request", "verify", "file"]);
  });

  it("keeps the verified formatting after one person signs while other signatures are pending", async () => {
    const readingText = "Hyra\nBelopp";
    serve({ readingText, format: [
      { kind: "heading", from: 0, to: 4 }, { kind: "italic", from: 5, to: 11 }, { kind: "bold", from: 5, to: 11 },
    ] });
    await verify();
    const name = await screen.findByLabelText("Ditt fullständiga namn");
    const article = screen.getByRole("article");
    expect(article.textContent).toBe(readingText);
    expect(article.querySelector("h2")?.textContent).toBe("Hyra");
    expect(article.querySelector("strong em")?.textContent).toBe("Belopp");
    fireEvent.change(name, { target: { value: view.name } });
    fireEvent.click(screen.getByRole("checkbox", { name: acceptanceText("sv") }));
    click("Signera avtalet");
    request.mockResolvedValueOnce(Response.json({ ...view, signed: true }));
    click("Ja, signera avtalet");
    expect(await screen.findByText("Du har signerat")).toBeVisible();
    expect(screen.getByRole("article").querySelector("strong em")?.textContent).toBe("Belopp");
  });

  it("shows a name error below the consent target without moving it during a tap", async () => {
    await verify();
    const name = await screen.findByLabelText("Ditt fullständiga namn");
    const consent = screen.getByRole("checkbox", { name: acceptanceText("sv") });
    fireEvent.change(name, { target: { value: "Fel namn" } });
    fireEvent.blur(name);
    const error = screen.getByRole("alert");
    expect(consent.compareDocumentPosition(error) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(name.getAttribute("aria-describedby")?.split(" ")).toContain(error.id);
    fireEvent.click(consent);
    expect(consent).toBeChecked();
    expect(screen.getByRole("button", { name: "Signera avtalet" })).toBeDisabled();
    fireEvent.change(name, { target: { value: view.name } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Signera avtalet" })).toBeEnabled();
  });

  it("requires a matching name, checkbox, and final confirmation before signing the verified PDF", async () => {
    await verify();
    const name = await screen.findByLabelText("Ditt fullständiga namn");
    const sign = screen.getByRole("button", { name: "Signera avtalet" });
    fireEvent.change(name, { target: { value: "Åsa Annan" } });
    fireEvent.click(screen.getByRole("checkbox", { name: acceptanceText("sv") }));
    expect(sign).toBeDisabled();
    fireEvent.change(name, { target: { value: "åsa  Andersson" } });
    fireEvent.click(sign);
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Testavtal");
    expect(actions().find(item => item.action === "sign")).toBeUndefined();
    click("Ja, signera avtalet");
    const link = await screen.findByRole("link", { name: "Hämta signerat avtal" }, { timeout: 8000 });
    expect(link).toHaveAttribute("download", "original-signerat.pdf");
    expect(screen.getByText(signedHash)).toBeInTheDocument();
    expect(screen.getByText(view.sha256)).toBeInTheDocument();
    expect(screen.getByText("Alla har signerat")).toBeVisible();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(actions().filter(item => item.action === "sign")).toEqual([{
      action: "sign", session: view.session, name: "åsa  Andersson", accepted: true, sha256: view.sha256,
    }]);
    expect(actions().at(-1)).toEqual({ action: "file", file: "signed", session: view.session });
    expect(revoke).toHaveBeenCalledWith("blob:testing");
  });

  it("hides the signature controls and the link when PDF bytes differ from the expected digest", async () => {
    serve({ sha256: "0".repeat(64), readingText: "Ska aldrig visas" });
    await verify();
    expect(await screen.findByRole("alert")).toHaveTextContent("Filen stämmer inte");
    expect(screen.queryByText("Ska aldrig visas")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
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
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByTitle(view.title)).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("clears the PDF and asks for a fresh code when a suspended tab returns after 20 minutes", async () => {
    await verify();
    await screen.findByLabelText("Ditt fullständiga namn");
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

  it("requires an explicit decline and then removes the PDF", async () => {
    await verify();
    await screen.findByLabelText("Ditt fullständiga namn");
    click("Avstå från att signera");
    click("Gå tillbaka");
    expect(actions().find(item => item.action === "decline")).toBeUndefined();
    click("Avstå från att signera");
    click("Ja, avstå");
    expect(await screen.findByText("Du har avstått från att signera")).toBeVisible();
    expect(screen.queryByText(view.title)).toBeNull();
    expect(actions().at(-1)).toEqual({ action: "decline", session: view.session });
    expect(revoke).toHaveBeenCalledWith("blob:testing");
  });
});
