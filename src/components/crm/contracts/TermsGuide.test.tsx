import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DraftDialog } from "./DraftDialog";
import { TermsGuide } from "./TermsGuide";

vi.mock("@/lib/crm/contracts/terms", () => ({
  terms: [
    { title: "Gemensamt", check: "A", sv: "SV [[A]]", en: "EN [[A]]" },
    { title: "För kund", party: "tenant", check: "B", sv: "SV [[B]]", en: "EN [[B]]" },
    { title: "För uthyrare", party: "landlord", check: "C", sv: "SV [[C]]", en: "EN [[C]]" },
  ],
}));

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("visar bara gemensamma och relevanta villkor i PDF-läget och erbjuder ingen infogning", () => {
  render(<TermsGuide party="landlord" language="sv" onParty={vi.fn()} onAppend={vi.fn()} />);
  fireEvent.click(screen.getByText("Villkor att kontrollera"));
  expect(screen.queryByText("För kund")).toBeNull();
  expect(screen.getByText("Gemensamt")).toBeInTheDocument();
  fireEvent.click(screen.getByText("För uthyrare"));
  expect(screen.getByText("SV [[C]]")).toBeInTheDocument();
  expect(screen.queryByText("Lägg till sist i avtalet")).toBeNull();
});

it("behåller den skrivna texten, använder valt språk och bifogar endast valt förslag en gång", async () => {
  const request = vi.fn().mockResolvedValue(Response.json({ contract: {} }));
  vi.stubGlobal("fetch", request);
  const onSaved = vi.fn();
  render(<DraftDialog person={{ name: "Anna A", email: "anna@example.com" }} prefillParty="tenant"
    onClose={vi.fn()} onSaved={onSaved} />);
  fireEvent.click(screen.getByText("Skriv eller klistra in"));
  fireEvent.change(screen.getByLabelText("Avtalets namn"), { target: { value: "Test" } });
  const input = screen.getByLabelText("Avtalstext");
  fireEvent.change(input, { target: { value: "Text" } });
  fireEvent.click(screen.getByText("Engelska"));
  fireEvent.click(screen.getByText("Villkor att kontrollera"));
  expect(screen.queryByText("För uthyrare")).toBeNull();
  fireEvent.click(screen.getByText("För kund"));
  expect(input).toHaveValue("Text");
  fireEvent.click(screen.getByText("Lägg till sist i avtalet"));
  expect(input).toHaveValue("Text\n\nEN [[B]]");
  expect(screen.getByText("Finns i avtalet")).toBeDisabled();
  expect(request).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: "Text\n\nEN B" } });
  fireEvent.click(screen.getByText("Spara utkast och granska"));
  await waitFor(() => expect(onSaved).toHaveBeenCalled());
  const form = request.mock.calls[0][1].body;
  expect(form.get("content")).toBe("Text\n\nEN B");
  expect(form.get("party")).toBe("tenant");
});

it("skriver inte över tidigare text när utrymmet är slut", () => {
  render(<TermsGuide party="tenant" language="sv" content={"a".repeat(39999)} onParty={vi.fn()} onAppend={vi.fn()} />);
  fireEvent.click(screen.getByText("Villkor att kontrollera"));
  fireEvent.click(screen.getByText("För kund"));
  expect(screen.getByText("Lägg till sist i avtalet")).toBeDisabled();
});
