import { createHash, webcrypto } from "node:crypto";
import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptanceText, type SigningView } from "@/lib/crm/contracts/types";
import { SigningPage } from "./SigningPage";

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
    return Response.json({ ok: true });
  });
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

async function verify() {
  open();
  click("Skicka engångskod");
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
  it("removes the fragment and sends nothing until a person explicitly requests a code", async () => {
    open("en");
    expect(await screen.findByRole("button", { name: "Send one-time code" })).toBeEnabled();
    expect(location.hash).toBe("");
    expect(request).not.toHaveBeenCalled();
    expect(screen.queryByText(view.title)).toBeNull();
    click("Send one-time code");
    await screen.findByLabelText("Six-digit code");
    expect(request).toHaveBeenCalledOnce();
    expect(request).toHaveBeenCalledWith("/api/signera", expect.objectContaining({
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error",
      body: JSON.stringify({ action: "request", token }),
    }));
  });

  it("does not submit missing or malformed tokens", async () => {
    open("sv", "not-a-token");
    expect(await screen.findByText("Öppna din personliga länk")).toBeInTheDocument();
    expect(request).not.toHaveBeenCalled();
  });

  it("shows a bilingual API error without exposing any agreement details", async () => {
    request.mockResolvedValueOnce(Response.json({ error: "Fel kod", errorEn: "Invalid code" }, { status: 400 }));
    open("en");
    click("I already have a code");
    const input = await screen.findByLabelText("Six-digit code");
    fireEvent.change(input, { target: { value: "000001" } });
    click("Open agreement");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid code");
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.getByRole("button", { name: "Open agreement" })).toBeDisabled();
    expect(screen.queryByText(view.title)).toBeNull();
    expect(actions()).toEqual([{ action: "verify", token, code: "000001" }]);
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
    serve({ sha256: "0".repeat(64) });
    await verify();
    expect(await screen.findByRole("alert")).toHaveTextContent("Filen stämmer inte");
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
    expect(await screen.findByRole("link", { name: "Download" })).toHaveAttribute("download", "original.pdf");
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
    expect(request).toHaveBeenCalledTimes(calls);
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
