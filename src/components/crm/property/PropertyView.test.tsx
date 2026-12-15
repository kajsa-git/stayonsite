import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PropertyWithOwner } from "@/lib/crm/owners";
import { AgreementStatusPanel } from "@/components/crm/AgreementStatusPanel";
import { PropertyEditForm } from "./PropertyEditForm";
import { PropertyView } from "./PropertyView";

vi.mock("swr", () => ({ default: (key: string | null) => ({
  data: key?.startsWith("/api/crm/share-links?") ? { links: [], agreement: null } : key?.endsWith("/intake-follow-up") ? null : [],
}) }));
vi.mock("@/components/crm/ProfitCalculatorDialog", () => ({ ProfitCalculatorDialog: () => null }));
vi.mock("./MatchToRequestModal", () => ({ MatchToRequestModal: () => null }));
vi.mock("./PropertyContentReview", () => ({ PropertyContentReview: () => null }));
vi.mock("./PropertyPublicControls", () => ({ PropertyPublicControls: () => null }));
vi.mock("./PropertyImages", () => ({ PropertyImages: () => null }));
vi.mock("./PropertyHistory", () => ({ PropertyHistory: () => null }));
vi.mock("@/components/crm/email/EmailThread", () => ({ EmailThread: () => null }));
vi.mock("@/components/crm/PhoneActions", () => ({ PhoneActions: () => null }));
vi.mock("../RatingControl", () => ({ RatingControl: () => null }));
vi.mock("@/components/crm/ReviewRequestSnippet", () => ({ ReviewRequestSnippet: () => null }));
afterEach(cleanup);

describe("landlord agreement shortcuts", () => {
  it("uses only the selected home and its owner, and hides the link for an unassigned home", () => {
    const property = {
      id: "p&1", ownerId: "owner/1", address: "Testvägen 4", ownerEmail: "owner@example.test", rentIn: 12345,
    } as PropertyWithOwner;
    const { rerender } = render(<PropertyView property={property} onUpdate={vi.fn()} />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Uthyrare & historik" }), { button: 0 });
    expect(screen.getByRole("link", { name: "Nytt avtal med uthyraren" }))
      .toHaveAttribute("href", "/crm/avtal?ownerId=owner%2F1&propertyId=p%261");
    rerender(<PropertyView property={{ ...property, ownerId: null }} onUpdate={vi.fn()} />);
    expect(screen.queryByRole("link", { name: "Nytt avtal med uthyraren" })).toBeNull();
  });

  it("keeps the existing owner shortcut independent of any specific home", () => {
    render(<AgreementStatusPanel kind="owner" id="owner1" />);
    expect(screen.getByRole("link", { name: "Nytt avtal med uthyraren" }))
      .toHaveAttribute("href", "/crm/avtal?ownerId=owner1");
  });
});

describe("property editing", () => {
  const property = {
    id: "p1", address: "Exempelvägen", postalCode: "12345", notes: "Tidigare text", updatedAt: "2026-12-14 08:00:00",
  } as PropertyWithOwner;

  it("keeps the focused draft during background updates and saves only edited fields", async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    const { rerender } = render(<PropertyView property={property} onUpdate={onUpdate} startEditing />);
    const notes = screen.getByDisplayValue("Tidigare text");
    notes.focus();
    fireEvent.change(notes, { target: { value: "Eget utkast" } });

    const refreshed = { ...property, city: "Gävle", updatedAt: "2026-12-14 08:01:00" };
    rerender(<PropertyView property={refreshed} onUpdate={onUpdate} startEditing />);
    expect(notes).toHaveFocus();
    expect(notes).toHaveValue("Eget utkast");
    expect(onUpdate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("Spara", { selector: "button" }));
    await screen.findByText("Redigera", { selector: "button" });
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith({ notes: "Eget utkast" });
  });

  it("discards edits on cancel and opens the latest property data next time", () => {
    const onUpdate = vi.fn();
    const { rerender } = render(<PropertyView property={property} onUpdate={onUpdate} startEditing />);
    fireEvent.change(screen.getByDisplayValue("Tidigare text"), { target: { value: "Eget utkast" } });
    const refreshed = { ...property, notes: "Ny text", updatedAt: "2026-12-14 08:01:00" };
    rerender(<PropertyView property={refreshed} onUpdate={onUpdate} startEditing />);
    fireEvent.click(screen.getByText("Avbryt", { selector: "button" }));
    fireEvent.click(screen.getByText("Redigera", { selector: "button" }));
    expect(screen.getByDisplayValue("Ny text")).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("starts a separate draft when a dialog switches properties", () => {
    const props = { onUpdate: vi.fn(), onClose: vi.fn() };
    const { rerender } = render(<PropertyEditForm property={property} {...props} />);
    fireEvent.change(screen.getByDisplayValue("Tidigare text"), { target: { value: "Eget utkast" } });
    rerender(<PropertyEditForm property={{ ...property, id: "p2", notes: "Annan bostad" }} {...props} />);
    expect(screen.getByDisplayValue("Annan bostad")).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Eget utkast")).not.toBeInTheDocument();
  });
});

describe("property status", () => {
  it("does not show an unspecified status as available or save it without a selection", async () => {
    const onUpdate = vi.fn().mockResolvedValue(undefined);
    render(<PropertyView property={{ id: "test", address: "Exempelvägen", status: null } as PropertyWithOwner} onUpdate={onUpdate} />);
    const status = screen.getByLabelText("Status");
    expect(status).toHaveValue("");
    expect(screen.getByRole("option", { name: "Ej angiven" })).toBeInTheDocument();
    expect(onUpdate).not.toHaveBeenCalled();
    fireEvent.change(status, { target: { value: "reserved" } });
    await waitFor(() => expect(onUpdate).toHaveBeenCalledWith({ status: "reserved" }));
  });
});

describe("property rental right", () => {
  it("shows a sublet for the specific property instead of calling it direct", () => {
    const property = { id:"test", address:"Exempelvägen", ownerType:"privatperson", ownerArrangement:"direkt", rentalRight:"andrahand" } as PropertyWithOwner;
    const { rerender } = render(<PropertyView property={property} onUpdate={vi.fn()} />);
    expect(screen.getByText(/Privatperson.*Andrahandsuthyrning/)).toBeInTheDocument();
    expect(screen.queryByText(/Privatperson.*Direkt/)).not.toBeInTheDocument();
    rerender(<PropertyView property={{ ...property, rentalRight:"ager" }} onUpdate={vi.fn()} />);
    expect(screen.getByText(/Privatperson.*Äger bostaden/)).toBeInTheDocument();
  });
});
