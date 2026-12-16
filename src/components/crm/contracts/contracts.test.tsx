import type { Editor } from "@tiptap/react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SWRConfig } from "swr";
import type { Contract, Signer } from "@/lib/crm/contracts/types";
import { leases } from "@/lib/crm/contracts/lease-templates";
import { ReadingText } from "@/components/signera/AgreementReader";
import { editorDocument, readDocument } from "./rich-text";
import { ContractsView } from "./ContractsView";
import { ContractDetail } from "./ContractDetail";
import { DraftDialog } from "./DraftDialog";
import { ActionDialog } from "./ActionDialog";

const router = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ data: { user: { id: "staff" } } }) }));
vi.mock("sonner", () => ({ Toaster: () => null, toast: { success: vi.fn(), warning: vi.fn() } }));

const first: Signer = { id: "p1", name: "Anna A", email: "anna@example.com", sentAt: null, openedAt: null, signedAt: null, failed: false };
const second = { ...first, id: "p2", name: "Kim B", email: "kim@example.com" };
const draft: Contract = {
  status: "draft", title: "Testavtal", language: "sv", id: "a1", filename: "Avtal.pdf", sha256: "abcd",
  message: "Tack för mötet!", days: 7, revision: 3, signers: [first, second], createdAt: "2026-12-01T10:00:00Z",
  expiresAt: null, completedAt: null, events: [],
};

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("visar öppningar direkt i listan utan att ersätta signeringsstatus eller varningar", async () => {
  const sent = { ...first, sentAt: draft.createdAt };
  const opened = { ...sent, openedAt: "2026-12-01T10:42:00Z" };
  const pending = { ...draft, status: "pending" };
  const contracts = [
    draft,
    { ...pending, id: "b", title: "Skickat avtal", signers: [sent] },
    { ...pending, id: "c", title: "Lästest", signers: [opened] },
    { ...pending, id: "d", title: "Flera parter", signers: [{ ...opened, signedAt: draft.createdAt }, second] },
    { ...pending, id: "e", title: "Påminnelse", signers: [{ ...first, failed: true, firstOpenedAt: opened.openedAt }] },
    { ...pending, id: "f", title: "Äldre", status: "expired", signers: [opened] },
  ];
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ contracts })));
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView /></SWRConfig>);
  await screen.findByText("Skickat avtal");
  const row = (title: string) => within(screen.getByText(title).closest("a")!);
  expect(row(draft.title).queryByText(/öppn/i)).toBeNull();
  expect(row("Skickat avtal").getByText("Ingen öppning registrerad")).toBeInTheDocument();
  expect(row("Lästest").getByText("Öppnat")).toHaveTextContent("11:42");
  expect(row("Lästest").getByText("Väntar på signering")).toBeInTheDocument();
  expect(row("Flera parter").getByText("1 av 2 har öppnat")).toBeInTheDocument();
  expect(row("Flera parter").getByText("1 av 2 har signerat")).toBeInTheDocument();
  expect(row("Påminnelse").getByText("Kontrollera utskick")).toBeInTheDocument();
  expect(row("Påminnelse").getByText("Öppnat")).toHaveTextContent("11:42");
  expect(row("Äldre").getByText("Öppnat")).toHaveTextContent("11:42");
});

it("visar första öppning i svensk tid per person även efter påminnelse och signering", () => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  const firstOpenedAt = "2026-06-02T11:24:00.000Z";
  const signers = [
    { ...first, firstOpenedAt, openedAt: "2026-06-02T12:15:00Z", signedAt: "2026-06-02T12:21:00Z" },
    { ...second, sentAt: draft.createdAt },
  ];
  render(<ContractDetail contract={{ ...draft, status: "pending", signers }} onChange={vi.fn()}
    onCopy={vi.fn()} onEdit={vi.fn()} refresh={vi.fn()} />);
  const anna = within(screen.getByText(first.email).closest("li")!);
  expect(anna.getByText("Öppnat")).toHaveTextContent("13:24");
  expect(anna.getByText(/Signerat/)).toHaveTextContent("14:21");
  const kim = within(screen.getByText(second.email).closest("li")!);
  expect(kim.getByText("Ingen öppning registrerad")).toBeInTheDocument();
  expect(kim.getByText(/Skickat/)).toBeInTheDocument();
});

it("visar bara signerade avtal i sökurvalet och väntar på att användaren väljer mapp", async () => {
  const completed = { ...draft, status: "completed", completedAt: draft.createdAt, id: "c".repeat(21), title: "Linden" };
  const other = { ...completed, id: "b".repeat(21), title: "Björken" };
  const request = vi.fn(async () => Response.json({ contracts: [draft, completed, other] }));
  vi.stubGlobal("fetch", request);
  const picker = vi.fn().mockRejectedValue(new DOMException("cancel", "AbortError"));
  vi.stubGlobal("showDirectoryPicker", picker);
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView /></SWRConfig>);
  await screen.findByRole("button", { name: "Spara säkerhetskopior (2)" });
  const search = screen.getByRole("searchbox", { name: "Sök avtal" });
  fireEvent.change(search, { target: { value: draft.title } });
  expect(screen.queryByText(/Spara säkerhetskopior/)).not.toBeInTheDocument();
  fireEvent.change(search, { target: { value: "Björk" } });
  fireEvent.click(screen.getByRole("button", { name: "Spara säkerhetskopior (1)" }));
  const dialog = within(screen.getByRole("alertdialog"));
  expect(dialog.getByText("Björken")).toBeInTheDocument();
  expect(dialog.queryByText("Linden")).not.toBeInTheDocument();
  expect(picker).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByText("Välj mapp och spara"));
  await dialog.findByText("Välj mapp och spara");
  expect(picker).toHaveBeenCalledWith({ mode: "readwrite" });
  expect(dialog.queryByRole("alert")).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

it("visar alternativet för enstaka ZIP när mappval saknas", async () => {
  const doc = { ...draft, status: "completed", completedAt: draft.createdAt };
  const request = vi.fn(async () => Response.json({ contracts: [doc] }));
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("showDirectoryPicker", undefined);
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView /></SWRConfig>);
  fireEvent.click(await screen.findByRole("button", { name: "Spara säkerhetskopior (1)" }));
  const dialog = within(screen.getByRole("alertdialog"));
  expect(dialog.getByText(/Hämta avtalsmapp/)).toBeInTheDocument();
  expect(dialog.queryByText("Välj mapp och spara")).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole("button", { name: "Stäng" }));
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

it.each(["ownerId", "contactId"])("förifyller enbart via %s och stänger utan att spara eller skicka", async key => {
  const party = key === "ownerId" ? "landlord" : "tenant";
  const option = { party, [key]: "123", name: "Test", person: first, label: "Test" };
  const request = vi.fn(async (url: string, _init?: RequestInit) => Response.json(
    url.endsWith("/templates") ? leases : url.includes("?") ? { options: [option] } : { contracts: [] },
  ));
  vi.stubGlobal("fetch", request);
  const prefill = key === "ownerId" ? { ownerId: "123" } : { contactId: "123" };
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView prefill={prefill} /></SWRConfig>);
  expect(await screen.findByLabelText("E-post 1")).toHaveValue(first.email);
  expect(screen.getByLabelText("För- och efternamn 1")).toHaveValue(first.name);
  fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
  expect(router.replace).toHaveBeenCalledWith("/crm/avtal");
  expect(request.mock.calls.some(([url]) => url === "/api/crm/contracts?prefill=" + party + "&" + key + "=123")).toBe(true);
  expect(request.mock.calls.every(([, options]) => !options?.method || options.method === "GET")).toBe(true);
});

it("visar hämtfel för kontakt utan att skapa något avtal", async () => {
  const request = vi.fn(async (url: string) => url.includes("?")
    ? Response.json({ error: "Kontakten saknas." }, { status: 404 }) : Response.json({ contracts: [] }));
  vi.stubGlobal("fetch", request);
  render(<SWRConfig value={{ provider: () => new Map() }}><ContractsView prefill={{ contactId: "missing" }} /></SWRConfig>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Kontakten saknas.");
  expect(screen.queryByRole("dialog")).toBeNull();
});

function go(label: "Mottagare" | "Avtal" | "Granska och skicka") {
  const button = within(screen.getByRole("navigation", { name: "Steg för avtalet" })).getByRole("button", { name: label });
  fireEvent.click(button);
  expect(button).toHaveAttribute("aria-current", "step");
}

it("leder tillbaka till en saknad mottagare och behåller utskicket när utkastet sparas där", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog copyFrom={{ ...draft, content: "Hyra [[belopp]]" }} onClose={vi.fn()} onSaved={onSaved} />);
  fireEvent.change(screen.getByLabelText("För- och efternamn 1"), { target: { value: first.name } });
  go("Granska och skicka");
  fireEvent.change(screen.getByLabelText(/Dagar att signera/), { target: { value: "9" } });
  fireEvent.change(screen.getByLabelText(/Personligt meddelande/), { target: { value: "Tack för idag." } });
  fireEvent.click(screen.getByRole("button", { name: "Spara och granska utskick" }));
  await waitFor(() => expect(screen.getByLabelText("E-post 1")).toHaveFocus());
  expect(request).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("E-post 1"), { target: { value: first.email } });
  fireEvent.click(screen.getByRole("button", { name: "Spara utkast" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(onSaved).toHaveBeenCalledWith(draft);
  expect(request).toHaveBeenCalledOnce();
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("POST");
  expect(body.get("days")).toBe("9");
  expect(body.get("message")).toBe("Tack för idag.");
  expect(body.get("content")).toBe("Hyra [[belopp]]");
});

it("behåller uppgifterna tills användaren bekräftar att utkastet ska stängas", () => {
  const onClose = vi.fn();
  render(<DraftDialog onClose={onClose} onSaved={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("E-post 1"), { target: { value: first.email } });
  fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Avbryt" }));
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByLabelText("E-post 1")).toHaveValue(first.email);
  fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
  fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Stäng utan att spara" }));
  expect(onClose).toHaveBeenCalledOnce();
});

it("låter ett tomt mottagarfält för avtalsparten vara kvar när jag också ska signera", () => {
  render(<DraftDialog user={first} leaseStart={{ party: "landlord", template: leases.landlord, options: [] }}
    onClose={vi.fn()} onSaved={vi.fn()} />);
  fireEvent.click(screen.getByText("Fyll i själv"));
  fireEvent.click(screen.getByText("Lägg till mig"));
  expect(screen.getByLabelText("E-post 1")).toHaveValue("");
  expect(screen.getByLabelText("E-post 2")).toHaveValue(first.email);
  expect(screen.getByText("Lägg till mig")).toBeDisabled();
});

it.each(["landlord", "tenant"] as const)("redigerar %s direkt i dokumentet och sparar den text som mottagaren läser", async party => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  const option = { party, name: "Testbolaget AB", orgNr: "556016-0680", person: first, label: "Testbolaget AB",
    address: "Gatan 1, Gävle", postalAddress: "Box 2, Umeå", propertyId: "home" };
  const { unmount } = render(<DraftDialog leaseStart={{ party, template: leases[party], options: [option] }}
    onClose={vi.fn()} onSaved={onSaved} />);
  expect(screen.getByText("Hyresobjekt", { selector: "dt" }).nextElementSibling).toHaveTextContent(option.address);
  expect(screen.getByText(party === "landlord" ? "Uthyrare" : "Hyresgäst", { selector: "dt" }).nextElementSibling)
    .toHaveTextContent(option.name);
  go("Avtal");
  expect(screen.getByLabelText("Avtalspart")).toHaveValue(option.name);
  expect(screen.getByLabelText("Person- eller organisationsnummer")).toHaveValue(option.orgNr);
  expect(screen.getByLabelText("Motpartens postadress")).toHaveValue(option.postalAddress);
  expect(screen.queryByText(/Hitta i avtalet|Öppna texteditorn|Visa eller ändra avtalstexten/)).toBeNull();
  const editor = screen.getByLabelText<HTMLElement & { editor: Editor }>("Avtalstext").editor;
  const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change("Avtalets namn", "Avtal för Gatan 1");
  change("Person- eller organisationsnummer", "19800101-1234");
  const original = readDocument(editor.getJSON());
  expect(original.text).toContain("Testbolaget AB\n19800101-1234\nBox 2, Umeå");
  const extra = "Egen formulering.";
  act(() => { editor.commands.setContent(editorDocument(original.text + "\n" + extra,
    [...original.format, { kind: "bold", from: original.text.length + 1, to: original.text.length + 1 + extra.length }])); });
  fireEvent.keyDown(screen.getByLabelText("Hyrestid och uppsägning"), { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: "Fast period" }));
  change("Startdatum", "2027-01-03");
  change("Slutdatum", "2027-02-28");
  change("Månadshyra i SEK", "15000");
  const no = screen.getByRole("radio", { name: "Nej" });
  const yes = screen.getByRole("radio", { name: "Ja" });
  expect(no).toHaveAttribute("aria-checked", String(party === "landlord"));
  expect(screen.queryByLabelText("Deposition i SEK")).toBeNull();
  fireEvent.click(yes);
  change("Deposition i SEK", "0");
  expect(screen.getByLabelText("Deposition i SEK")).toHaveAttribute("aria-invalid", "true");
  change("Deposition i SEK", "3500");
  expect(readDocument(editor.getJSON()).text).toContain("Deposition i SEK • 3500");
  fireEvent.click(no);
  expect(screen.queryByLabelText("Deposition i SEK")).toBeNull();
  expect(readDocument(editor.getJSON()).text).toContain("Ingen deposition tas ut.");
  expect(readDocument(editor.getJSON()).text).not.toContain("3500");
  fireEvent.click(yes);
  expect(screen.getByLabelText("Deposition i SEK")).toHaveValue("");
  change("Deposition i SEK", "5200");
  go("Mottagare");
  change("E-post 1", "mottagare@example.test");
  go("Avtal");
  const shown = readDocument(editor.getJSON());
  const keyRows = (element: HTMLElement) => Array.from(element.querySelectorAll("[data-agreement-key]"), row => row.textContent);
  const highlights = keyRows(editor.view.dom);
  expect(highlights).toEqual([
    option.address,
    "Från och med 2027-01-03 till och med 2027-02-28.",
    "Månadshyra i SEK • 15000",
    "Deposition i SEK • 5200",
  ]);
  expect(shown.text).toContain("2027-01-03 till och med 2027-02-28");
  expect(shown.text).toContain("Månadshyra i SEK • 15000");
  expect(shown.text).toContain("Deposition i SEK • 5200");
  expect(shown.text).toContain("mottagare@example.test");
  go("Granska och skicka");
  expect(screen.getByRole("article").textContent).toBe(shown.text);
  expect(keyRows(screen.getByRole("article"))).toEqual(highlights);
  expect(screen.getByRole("article").querySelector("strong")).toHaveTextContent(extra);
  expect(screen.getByText("Tomma fält")).toBeVisible();
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Spara och granska utskick" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(onSaved).toHaveBeenCalledWith(draft, true);
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("POST");
  expect(request).toHaveBeenCalledOnce();
  expect(body.get("title")).toBe("Avtal för Gatan 1");
  expect(body.get("content")).toBe(shown.text);
  expect(JSON.parse(body.get("format"))).toEqual(shown.format);
  expect(JSON.parse(body.get("signers"))).toEqual([{ name: first.name, email: "mottagare@example.test" }]);
  unmount();
  render(<ReadingText language="sv" text={body.get("content")} format={JSON.parse(body.get("format"))} />);
  expect(screen.getByRole("article").textContent).toBe(shown.text);
  expect(keyRows(screen.getByRole("article"))).toEqual(highlights);
  expect(screen.getByRole("article").querySelector("strong")).toHaveTextContent(extra);
  expect(screen.getByRole("heading", { name: "Hyresobjekt" })).toBeVisible();
});

it("visar fel intill respektive fält och stoppar felaktiga värden innan de sparas", async () => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  render(<DraftDialog person={first} onClose={vi.fn()} onSaved={vi.fn()} />);
  go("Avtal");
  fireEvent.click(screen.getByText("Skriv eller klistra in"));
  const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  change("Avtalets namn", "   ");
  go("Mottagare");
  change("E-post 1", "anna@");
  go("Granska och skicka");
  fireEvent.click(screen.getByRole("checkbox"));
  change("Dagar att signera (1–30)", "31");
  change("Ämne", " ");
  change("Mejltext", " ");
  fireEvent.click(screen.getByText("Spara och granska utskick"));
  for (const label of ["Dagar att signera (1–30)", "Ämne", "Mejltext"]) {
    expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
  }
  go("Avtal");
  for (const label of ["Avtalets namn", "Avtalstext"]) {
    expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true");
  }
  go("Mottagare");
  expect(screen.getByLabelText("E-post 1")).toHaveAttribute("aria-invalid", "true");
  change("E-post 1", first.email);
  expect(screen.getByLabelText("E-post 1")).toHaveAttribute("aria-invalid", "false");
  fireEvent.click(screen.getByText("Lägg till mottagare"));
  change("E-post 2", first.email.toUpperCase());
  expect(screen.getByLabelText("E-post 2")).toHaveAccessibleDescription("Varje person behöver en egen e-postadress.");
  expect(screen.getByText("Spara utkast")).toBeDisabled();
  expect(request).not.toHaveBeenCalled();
});

it("sparar fritext med radbrytningar och redigerbar mejltext utan PDF-bilaga", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog person={first} onClose={vi.fn()} onSaved={onSaved} />);
  go("Avtal");
  fireEvent.click(screen.getByText("Skriv eller klistra in"));
  fireEvent.change(screen.getByLabelText("Avtalets namn"), { target: { value: draft.title } });
  const editor = screen.getByLabelText<HTMLElement & { editor: Editor }>("Avtalstext").editor;
  act(() => { editor.commands.setContent("<h2>Ett</h2><p><strong><em>Två</em></strong></p>"); });
  go("Granska och skicka");
  fireEvent.click(screen.getByRole("checkbox"));
  expect((screen.getByLabelText("Mejltext") as HTMLTextAreaElement).value).toContain("[förnamn]");
  fireEvent.change(screen.getByLabelText("Ämne"), { target: { value: "Vårt avtal" } });
  fireEvent.change(screen.getByLabelText("Mejltext"), { target: { value: "Hej [förnamn]!" } });
  fireEvent.click(screen.getByRole("button", { name: "Spara och granska utskick" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(draft, true));
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("POST");
  expect(body.has("file")).toBe(false);
  expect(body.has("message")).toBe(false);
  expect(body.get("content")).toBe("Ett\nTvå");
  expect(JSON.parse(body.get("format"))).toEqual(expect.arrayContaining([
    { kind: "heading", from: 0, to: 3 }, { kind: "bold", from: 4, to: 7 }, { kind: "italic", from: 4, to: 7 },
  ]));
  expect(body.get("subject")).toBe("Vårt avtal");
  expect(body.get("body")).toBe("Hej [förnamn]!");
});

it("kopierar avtalstexten utan att ta med tidigare mottagare eller mejl", () => {
  const original = { ...draft, content: "Kopierad text", format: [{ kind: "italic" as const, from: 0, to: 8 }], subject: "Privat", body: "Hej!" };
  render(<DraftDialog copyFrom={original} onClose={vi.fn()} onSaved={vi.fn()} />);
  expect(screen.getByLabelText("E-post 1")).toHaveValue("");
  go("Avtal");
  expect(screen.getByLabelText("Avtalstext")).toHaveTextContent(original.content);
  expect(screen.getByLabelText("Avtalstext").querySelector("em")).toHaveTextContent("Kopierad");
  expect(screen.getByLabelText("Avtalets namn")).toHaveValue(original.title);
  go("Granska och skicka");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.getByLabelText(/Personligt meddelande/)).toHaveValue("");
  go("Avtal");
  fireEvent.click(screen.getByText("Ladda upp PDF"));
  expect(screen.getByLabelText("Avtal som PDF")).toBeRequired();
  expect(screen.queryByLabelText("Avtalstext")).toBeNull();
});

it.each([
  { fields: { title: "Avtal [[adress]]", content: "Hyra [[belopp]] per [[period]]" }, labels: "Avtalets namn och Avtalstext" },
  { fields: { language: "en", subject: "Agreement [[", body: "Hi [förnamn]!" }, labels: "Ämne" },
  { fields: { subject: "Avtal", body: "Hej [förnamn], se bilagan ]]" }, labels: "Mejltext" },
  { fields: { message: "Tack för mötet [[dag]]!" }, labels: "Personligt meddelande" },
] as const)("spärrar utskick och visar exakt vilka fält som återstår i $labels", ({ fields, labels }) => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  const handlers = { onEdit: vi.fn(), onCopy: vi.fn(), onChange: vi.fn(), refresh: vi.fn() };
  render(<ContractDetail contract={{ ...draft, ...fields }} {...handlers} />);
  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Välj Redigera");
  expect(within(alert).getByText(labels)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Granska utskick" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Redigera" }));
  expect(handlers.onEdit).toHaveBeenCalledOnce();
});

it.each([["sv", "Hej"], ["en", "Hi"]] as const)("tillåter [förnamn] och visar personliga mejl på %s", (language, greeting) => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  const contract = { ...draft, language, subject: "[förnamn]", body: greeting + " [förnamn]!", message: "" };
  render(<ContractDetail contract={contract} onEdit={vi.fn()} onCopy={vi.fn()} onChange={vi.fn()} refresh={vi.fn()} />);
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Granska utskick" }));
  const review = screen.getByRole("alertdialog");
  expect(review).toHaveTextContent(greeting + " Anna!");
  expect(review).toHaveTextContent(greeting + " Kim!");
  expect(review).not.toHaveTextContent("[förnamn]");
});

it("visar hämtning av avtalsmappen enbart för ett färdigsignerat avtal", () => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
  const handlers = { onEdit: vi.fn(), onCopy: vi.fn(), onChange: vi.fn(), refresh: vi.fn() };
  const { rerender } = render(<ContractDetail contract={draft} {...handlers} />);
  expect(screen.queryByRole("link", { name: /Hämta avtalsmapp/ })).toBeNull();
  rerender(<ContractDetail contract={{ ...draft, status: "completed", completedAt: draft.createdAt }} {...handlers} />);
  expect(screen.getByRole("link", { name: /Hämta avtalsmapp/ })).toHaveAttribute("href", "/api/crm/contracts?id=a1&file=archive");
});

it("lägger till användaren, stoppar dubbla adresser och sparar enbart ett utkast", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog user={second} onClose={vi.fn()} onSaved={onSaved} />);
  go("Avtal");
  const file = new File(["%PDF"], "Testavtal.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText("Avtal som PDF"), { target: { files: [file] } });
  go("Mottagare");
  fireEvent.change(screen.getByLabelText("För- och efternamn 1"), { target: { value: first.name } });
  fireEvent.change(screen.getByLabelText("E-post 1"), { target: { value: first.email } });
  fireEvent.click(screen.getByRole("button", { name: "Lägg till mig" }));
  expect(screen.getByLabelText("E-post 2")).toHaveValue(second.email);
  const save = screen.getByRole("button", { name: "Spara utkast" });
  fireEvent.change(screen.getByLabelText("E-post 1"), { target: { value: second.email.toUpperCase() } });
  expect(save).toBeDisabled();
  expect(request).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("E-post 1"), { target: { value: first.email } });
  // jsdom's file input validity flag ignores a FileList assigned by fireEvent.change.
  fireEvent.submit(save.closest("form")!);
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(draft));
  expect(request).toHaveBeenCalledTimes(1);
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("POST");
  expect(body.get("title")).toBe("Testavtal");
  expect(body.get("file").name).toBe("Testavtal.pdf");
  expect(body.get("days")).toBe("14");
  expect(JSON.parse(body.get("signers"))).toEqual([first, second].map(({ name, email }) => ({ name, email })));
});

it("behåller PDF vid redigering och skickar med utkastets revision", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog draft={draft} onClose={vi.fn()} onSaved={onSaved} />);
  fireEvent.click(screen.getByRole("button", { name: "Spara utkast" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(draft));
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("PUT");
  expect(body.has("file")).toBe(false);
  expect(body.get("revision")).toBe("3");
});

it("visar varje mejl och inväntar ett uttryckligt godkännande av utskicket", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: { ...draft, status: "pending" } }));
  vi.stubGlobal("fetch", request);
  const onChange = vi.fn();
  render(<ActionDialog contract={draft} action={{ type: "send" }} onChange={onChange} refresh={vi.fn()} onClose={vi.fn()} />);
  expect(screen.getByText(first.email)).toBeInTheDocument();
  expect(screen.getByText(second.email)).toBeInTheDocument();
  expect(screen.getByText(/Hej Anna,/)).toHaveTextContent(draft.message);
  expect(screen.getByText(/Hej Kim,/)).toHaveTextContent(draft.message);
  const send = screen.getByRole("button", { name: "Skicka för signering" });
  expect(send).toBeDisabled();
  expect(request).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(send);
  await waitFor(() => expect(onChange).toHaveBeenCalled());
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ id: "a1", revision: 3, action: "send", autoRemind: true });
});

it("påminner bara den valda mottagaren och behåller den granskade versionen vid en ny serverläsning", async () => {
  const request = vi.fn().mockImplementation((_url, init) => init.method === "PATCH"
    ? Response.json({ error: "Avtalet har uppdaterats" }, { status: 409 }) : new Promise(() => {}));
  vi.stubGlobal("fetch", request);
  const contract: Contract = { ...draft, status: "pending", signers: [{ ...first, signedAt: draft.createdAt }, { ...second, failed: true }] };
  const handlers = { onEdit: vi.fn(), onCopy: vi.fn(), onChange: vi.fn(), refresh: vi.fn() };
  const { rerender } = render(<ContractDetail contract={contract} {...handlers} />);
  expect(screen.queryByRole("button", { name: /Påminn Anna/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Försök igen för Kim/ }));
  const review = within(screen.getByRole("alertdialog"));
  expect(review.queryByText(first.email)).toBeNull();
  expect(review.getByText(/Hej Kim,/)).toHaveTextContent("Avtalet väntar på din underskrift");
  rerender(<ContractDetail contract={{ ...contract, revision: 4 }} {...handlers} />);
  fireEvent.click(review.getByRole("checkbox"));
  fireEvent.click(review.getByRole("button", { name: "Skicka påminnelse" }));
  await waitFor(() => expect(handlers.refresh).toHaveBeenCalled());
  expect(handlers.onChange).not.toHaveBeenCalled();
  expect(review.getByRole("alert")).toHaveTextContent("Avtalet har uppdaterats");
  expect(JSON.parse(request.mock.calls[1][1].body)).toEqual({ id: "a1", revision: 3, action: "remind", signerId: "p2" });
});

it.each(["revoke", "discard"] as const)("låter användaren avbryta %s utan att ändra avtalet", type => {
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  const onClose = vi.fn();
  render(<ActionDialog contract={draft} action={{ type }} onChange={vi.fn()} refresh={vi.fn()} onClose={onClose} />);
  fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
  expect(request).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
});
