import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { BillingView } from "./BillingView";

vi.mock("next/navigation", () => ({ usePathname: () => "/crm/uthyrningar" }));
vi.mock("swr", () => ({ default: () => ({
  data: {
    connection: { connected: true },
    periods: [],
    candidates: [{ sourceKey: "r3:p3", requestId: "r3", companyName: "Exempel AB", accommodation: "Storgatan 3" }],
    plans: ["plan&1", "plan/2", "missing-property", "paused"].map((id, index) => ({
      id, companyId: "c1", companyName: "Exempel AB", accommodation: "Parkvägen " + (index + 1),
      propertyId: id === "missing-property" ? null : "p" + index, active: id !== "paused",
      firstBillingMonth: "2020-01", startDate: "2020-01-01", monthlyAmountMinor: 1200000, vatRate: 0,
    })),
  },
}) }));

afterEach(cleanup);

it("links each accommodation to its own saved plan without including prices or customer details", () => {
  render(<LanguageProvider><BillingView /></LanguageProvider>);
  fireEvent.click(screen.getByRole("checkbox", { name: /Visa även pausade/ }));
  expect(screen.getByText("Parkvägen 3")).toBeVisible();
  expect(screen.getByText("Parkvägen 4")).toBeVisible();
  const links = screen.getAllByRole("link", { name: /Nytt kundavtal/ });
  expect(links).toHaveLength(2);
  expect(links[0]).toHaveAccessibleName(/Parkvägen 1/);
  expect(links[0]).toHaveAttribute("href", "/crm/avtal?planId=plan%261");
  expect(links[1]).toHaveAccessibleName(/Parkvägen 2/);
  expect(links[1]).toHaveAttribute("href", "/crm/avtal?planId=plan%2F2");
});
