import type { Editor } from "@tiptap/react";
import { editorDocument, readDocument } from "./rich-text";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { terms } from "@/lib/crm/contracts/terms";
import { hasUnfilledFields, type Contract } from "@/lib/crm/contracts/types";
import { DraftDialog } from "./DraftDialog";

const project = terms.find(t => t.title === "Projektstart och avbokning")!;
const cleaning = terms.find(t => t.title === "Städning och utflyttning")!;
const utilities = terms.find(t => t.title === "El och driftskostnader")!;
const draft: Contract = {
  status: "draft", title: "Testavtal", language: "sv", party: "tenant", id: "a1", filename: "Avtal.pdf",
  sha256: "abcd", message: "", days: 7, revision: 3, createdAt: "2026-12-01T10:00:00Z",
  expiresAt: null, completedAt: null, events: [],
  signers: [{ id: "s1", name: "Kim Test", email: "kim@example.test", sentAt: null, openedAt: null, signedAt: null, failed: false }],
};
const add = "Lägg till och fyll i";
const save = "Spara utkast";

beforeEach(() => {
  // jsdom has no layout engine. ProseMirror measures the range on scroll.
  Object.assign(Range.prototype, { getClientRects: () => [], getBoundingClientRect: () => new DOMRect() });
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function click(label: string) {
  fireEvent.click(screen.getByText(label));
}

function currentEditor() {
  return screen.getByLabelText<HTMLElement & { editor: Editor }>("Avtalstext").editor;
}

function editorText() {
  return readDocument(currentEditor().getJSON()).text;
}

function change(label: string, value: string) {
  if (label === "Avtalstext") {
    act(() => { currentEditor().commands.setContent(editorDocument(value, [])); });
    return;
  }
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function openSuggestion(title: string, group = "Grundvillkor") {
  click("Villkorsförslag");
  fireEvent.mouseDown(screen.getByRole("tab", { name: group }));
  fireEvent.click(within(screen.getByRole("tabpanel")).getByText(title));
}

it("visar gemensamma villkor och rätt motparts villkor i PDF-läget utan att erbjuda infogning", () => {
  render(<DraftDialog prefillParty="landlord" onClose={vi.fn()} onSaved={vi.fn()} />);
  click("Avtal");
  click("Villkor att kontrollera");
  expect(screen.getByText("Hyrestid och uppsägning")).toBeInTheDocument();
  expect(screen.queryByText(project.title)).toBeNull();
  click("Tillträde och leverans");
  expect(screen.getByText("Textförslag på svenska")).toBeInTheDocument();
  expect(screen.getByText("inventarielista och datum")).toBeInTheDocument();
  expect(screen.queryByText(add)).toBeNull();
  click("Kund (hyresgäst)");
  expect(screen.queryByText("Tillträde och leverans")).toBeNull();
  click(project.title);
  expect(screen.getByText(project.check)).toBeInTheDocument();
  expect(screen.queryByText(add)).toBeNull();
  expect(screen.queryByLabelText("Avtalstext")).toBeNull();
});

it("sparar valt engelskt kundvillkor med befintliga radbrytningar och hindrar dubletter även efter ändring", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog person={draft.signers[0]} onClose={vi.fn()} onSaved={onSaved} />);
  click("Avtal");
  click("Skriv eller klistra in");
  change("Avtalets namn", draft.title);
  const intro = "Project agreement\nExisting terms\n\nSee Project period";
  change("Avtalstext", intro);
  click("Granska och skicka");
  click("Engelska");
  click("Avtal");
  click("Villkorsförslag");
  expect(screen.queryByText(project.title)).toBeNull();
  click("Kund (hyresgäst)");
  expect(screen.queryByText("Tillträde och leverans")).toBeNull();
  click(project.title);
  expect(screen.getByText("Textförslag på engelska")).toBeInTheDocument();
  expect(editorText()).toBe(intro);
  click(add);
  expect(editorText()).toBe(intro + "\n\n" + project.en);
  const answers = ["Test Street 1", "on signature", "1 June at 12", "the agreed deadlines", "credit for re-let days"];
  project.labels.forEach((label, index) => change(label, answers[index]));
  expect(screen.getByText("Alla fält ifyllda")).toBeInTheDocument();
  expect(screen.queryByText("Tomma fält")).toBeNull();
  let slot = 0;
  const expected = intro + "\n\n" + project.en.replace(/\[\[.*?\]\]/g, () => answers[slot++]);
  expect(editorText()).toBe(expected);
  openSuggestion(project.title);
  expect(screen.queryByText(add)).toBeNull();
  click("Visa i avtalstexten");
  const { doc, selection } = currentEditor().state;
  expect(doc.textBetween(selection.from, selection.to)).toBe("Project period");
  expect(request).not.toHaveBeenCalled();
  click(save);
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(request).toHaveBeenCalledOnce();
  const [url, { method, body }] = request.mock.calls[0];
  expect(url).toBe("/api/crm/contracts");
  expect(method).toBe("POST");
  expect(body.get("content")).toBe(expected);
  expect(body.get("party")).toBe("tenant");
  expect(body.get("language")).toBe("en");
  expect(body.has("file")).toBe(false);
  expect(hasUnfilledFields({ ...draft, content: body.get("content") })).toBe(false);
});

it("varnar vid byte av språk eller part utan att byta ut tidigare villkor", () => {
  render(<DraftDialog draft={{ ...draft, content: project.sv }} onClose={vi.fn()} onSaved={vi.fn()} />);
  const warning = /en annan motpart eller på ett annat språk/;
  expect(screen.queryByText(warning)).toBeNull();
  click("Granska och skicka");
  click("Engelska");
  click("Avtal");
  expect(screen.getByText(warning)).toBeInTheDocument();
  click("Granska och skicka");
  click("Svenska");
  click("Avtal");
  expect(screen.queryByText(warning)).toBeNull();
  click("Villkorsförslag");
  click("Uthyrare");
  expect(screen.getByText(warning)).toBeInTheDocument();
  expect(editorText()).toBe(project.sv);
  click("Ladda upp PDF");
  expect(screen.queryByText(warning)).toBeNull();
  expect(screen.queryByText("Tomma fält")).toBeNull();
  click("Skriv eller klistra in");
  expect(editorText()).toBe(project.sv);
});

it("skiljer på två [[Ansvarig]] även när ett delvis ifyllt utkast öppnas igen", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: draft }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  const original = "Fritext\n\n" + cleaning.sv;
  const dialog = render(<DraftDialog draft={{ ...draft, content: original }} onClose={vi.fn()} onSaved={onSaved} />);
  change("Vem som ordnar slutstädningen", "Städfirman");
  change("Vem som kontrollerar slutstädningen", "Uthyraren");
  expect(editorText()).toContain("Städfirman ordnar slutstädning");
  expect(editorText()).toContain("Uthyraren kontrollerar resultatet");
  change("Vem som kontrollerar slutstädningen", "");
  expect(screen.getByText("Tomma fält")).toBeInTheDocument();
  click(save);
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  const [, { method, body }] = request.mock.calls[0];
  expect(method).toBe("PUT");
  expect(body.get("revision")).toBe(String(draft.revision));
  const content = body.get("content");
  expect(content).toBe(original.replace("[[Ansvarig]]", "Städfirman"));
  expect(hasUnfilledFields({ ...draft, content })).toBe(true);
  dialog.unmount();
  render(<DraftDialog draft={{ ...draft, content }} onClose={vi.fn()} onSaved={vi.fn()} />);
  expect(screen.queryByLabelText("Vem som ordnar slutstädningen")).toBeNull();
  change("Vem som kontrollerar slutstädningen", "Besiktningspersonen");
  expect(editorText()).toBe(content.replace("[[Ansvarig]]", "Besiktningspersonen"));
  expect(screen.queryByText("Ta bort villkoret")).toBeNull();
});

it("tar bort bara det tillagda villkoret och inväntar bekräftelse även efter ifyllning", () => {
  const intro = "Fritext\nEgen rad\n\nEget stycke";
  render(<DraftDialog draft={{ ...draft, content: intro }} onClose={vi.fn()} onSaved={vi.fn()} />);
  openSuggestion(utilities.title, "Bostaden");
  click(add);
  change(utilities.labels[0], "vatten");
  click("Ta bort villkoret");
  fireEvent.click(within(screen.getByRole("alertdialog")).getByText("Avbryt"));
  expect(editorText()).toBe(intro + "\n\n" + utilities.sv.replace("[[driftsposter]]", "vatten"));
  click("Ta bort villkoret");
  fireEvent.click(within(screen.getByRole("alertdialog")).getByText("Ta bort"));
  expect(editorText()).toBe(intro);
  expect(screen.queryByText("Uppgifter i avtalet")).toBeNull();
});

it("räknar med styckebrytningen vid 40 000 tecken och kontrollerar längden igen efter ifyllning", () => {
  const fits = "x".repeat(40_000 - project.sv.length - 2);
  render(<DraftDialog draft={{ ...draft, content: fits + "x" }} onClose={vi.fn()} onSaved={vi.fn()} />);
  openSuggestion(project.title);
  expect(screen.getByText(add)).toBeDisabled();
  expect(editorText()).toBe(fits + "x");
  change("Avtalstext", fits);
  expect(screen.getByText(add)).toBeEnabled();
  click(add);
  expect(editorText()).toBe(fits + "\n\n" + project.sv);
  expect(screen.getByText(save)).toBeEnabled();
  change(project.labels[0], "x".repeat(100));
  expect(screen.getByText(save)).toBeDisabled();
  change(project.labels[0], "Testgatan 1");
  expect(screen.getByText(save)).toBeEnabled();
});

it("varnar för dubbla hakparenteser i fälten och lös markering i fritext men tillåter enstaka hakparenteser", () => {
  render(<DraftDialog draft={{ ...draft, content: "Kontakt [[namn]]" }} onClose={vi.fn()} onSaved={vi.fn()} />);
  change("namn", "[[nytt namn]]");
  expect(screen.getByLabelText("namn")).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByText("1 tomt fält")).toBeInTheDocument();
  change("namn", "Kim [kontaktperson]");
  expect(screen.getByText("Alla fält ifyllda")).toBeInTheDocument();
  expect(screen.queryByText("Tomma fält")).toBeNull();
  for (const content of ["Kontakt [[namn", "Kontakt namn]]"]) {
    change("Avtalstext", content);
    expect(screen.getByText(/Kontrollera tomma fält i avtalstexten/)).toBeInTheDocument();
    expect(screen.getByText("Tomma fält")).toBeInTheDocument();
    expect(screen.getByText(save)).toBeEnabled();
  }
  change("Avtalstext", "Kontakt Kim [kontaktperson]");
  expect(screen.queryByText("Tomma fält")).toBeNull();
  expect(screen.queryByText(/Kontrollera tomma fält i avtalstexten/)).toBeNull();
});
