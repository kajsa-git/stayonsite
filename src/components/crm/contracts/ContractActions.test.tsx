import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SWRConfig } from "swr";
import type { Contract } from "@/lib/crm/contracts/types";
import { ActionDialog } from "./ActionDialog";
import { ContractDetail } from "./ContractDetail";
import { ContractsView } from "./ContractsView";
import { Status, WaitingFor } from "./presentation";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }) }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ data: { user: { id: "staff" } } }) }));

const person = { id: "p1", name: "Anna A", email: "anna@example.test", openedAt: null, signedAt: null, failed: false, sentAt: null };
const contract: Contract = {
  id: "e1", status: "pending", language: "sv", title: "Test", filename: "test.pdf", message: "", sha256: "abc",
  days: 7, signers: [person], expiresAt: null, completedAt: null, revision: 3, events: [], createdAt: "2026-03-01T10:00:00Z",
};
const handlers = { onEdit: vi.fn(), onCopy: vi.fn(), onChange: vi.fn(), refresh: vi.fn(), onClose: vi.fn() };
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it("visar bara väntande undertecknare och använder svensk dag för öppning och tidsfrist", () => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-07-07T22:30:00Z"));
  const signers = [{ ...person, openedAt: "2026-07-07T21:59:00Z" }, { ...person, id: "p2", name: "Bo B", signedAt: "2026-07-06T09:00:00Z" }];
  render(<><WaitingFor signers={signers} /><Status contract={{ ...contract, expiresAt: "2026-07-11T21:59:00Z" }} /></>);
  expect(screen.getByText(/Väntar på Anna A/)).toHaveTextContent("öppnat i går");
  expect(screen.queryByText(/Bo B/)).toBeNull();
  expect(screen.getByText(/Går ut snart/)).toBeInTheDocument();
});

it("går direkt från sparat steg tre till granskning av rätt version utan att skicka", async () => {
  let draft = { ...contract, status: "draft" };
  const request = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === "PUT") {
      draft = { ...draft, revision: 4, title: "Sparad version" };
      return Response.json({ contract: draft });
    }
    if (url.includes("file=")) return new Promise<Response>(() => {});
    return Response.json({ contracts: [draft] });
  });
  vi.stubGlobal("fetch", request);
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView id={draft.id} /></SWRConfig>);
  fireEvent.click(await screen.findByRole("button", { name: "Redigera" }));
  fireEvent.click(screen.getByRole("button", { name: "Granska och skicka" }));
  fireEvent.click(screen.getByRole("button", { name: "Spara och granska utskick" }));
  expect(await screen.findByRole("alertdialog")).toHaveTextContent("Granska innan du skickar");
  expect(screen.getByRole("button", { name: "Skicka för signering" })).toBeDisabled();
  expect(request.mock.calls.filter(([, init]) => init?.method === "PUT")).toHaveLength(1);
  expect(request.mock.calls.some(([, init]) => init?.method === "PATCH")).toBe(false);
  expect(screen.getByRole("alertdialog")).toHaveTextContent("Sparad version");
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Avbryt" })); });
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(screen.getByRole("heading", { name: "Sparad version" })).toBeVisible();
});

it("öppnar bara ett nytt utkast när ett avtal skickas igen", async () => {
  const draft = { ...contract, id: "e2", status: "draft" };
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  render(<ActionDialog {...handlers} action={{ type: "renew" }} contract={{ ...contract, status: "expired" }} />);
  expect(screen.getByText(/Anna A/)).toHaveTextContent(person.email);
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Skapa utkast och granska"));
  await waitFor(() => expect(handlers.onChange).toHaveBeenCalledWith(draft));
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ action: "renew", id: "e1", revision: 3 });
  expect(request).toHaveBeenCalledOnce();
});

it("låter skaparen slå av påminnelser och kräver en ny bekräftelse när valet ändras", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract }));
  vi.stubGlobal("fetch", request);
  render(<ActionDialog {...handlers} action={{ type: "send" }} contract={{ ...contract, status: "draft" }} />);
  const send = screen.getByRole("button", { name: "Skicka för signering" });
  fireEvent.click(screen.getByRole("checkbox"));
  expect(send).toBeEnabled();
  fireEvent.click(screen.getByRole("switch"));
  expect(send).toBeDisabled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(send);
  await waitFor(() => expect(handlers.onChange).toHaveBeenCalled());
  expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({ autoRemind: false });
});

it("samlar åtgärder i menyer och visar Signera min del för den egna adressen", async () => {
  render(<ContractDetail {...handlers} userEmail={person.email} contract={contract} />);
  expect(screen.getByRole("button", { name: "Signera min del" })).toBeVisible();
  expect(screen.queryByText("Återkalla signering")).toBeNull();
  fireEvent.keyDown(screen.getByRole("button", { name: "Åtgärder" }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitem", { name: "Återkalla signering" }));
  expect(await screen.findByRole("alertdialog")).toHaveTextContent("Alla länkar stängs");
  fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
  fireEvent.keyDown(screen.getByRole("button", { name: "Fler alternativ för Anna A" }), { key: "Enter" });
  expect(await screen.findByRole("menuitem", { name: "Länk (SMS)" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Påminn" })).toBeInTheDocument();
});

it("låter användaren kopiera SMS-länken manuellt om urklipp inte fungerar", async () => {
  const signingUrl = "https://www.stayonsite.se/signera?lang=sv#fake";
  const request = vi.fn().mockResolvedValue(Response.json({ contract, signingUrl }));
  vi.stubGlobal("fetch", request);
  render(<ActionDialog {...handlers} contract={contract} action={{ type: "copy_link", signer: person }} />);
  fireEvent.click(screen.getByRole("button", { name: "Skapa länk" }));
  expect(await screen.findByRole("textbox")).toHaveValue(signingUrl);
  fireEvent.click(screen.getByRole("button", { name: "Kopiera länk" }));
  expect(await screen.findByRole("status")).toHaveTextContent("kopiera den manuellt");
  expect(request).toHaveBeenCalledOnce();
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ id: "e1", revision: 3, action: "copy_link", signerId: "p1" });
});
