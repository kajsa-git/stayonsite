import { plusDaysStockholm } from "@/lib/crm/date";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import { MyDayView, type QueueData } from "./MyDayView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const queues: QueueData = {
  followUps: [], agreements: [], toInvoice: [], chaseLandlords: [], rentalReviews: [], renewals: [],
  openWithoutFollowUp: [{
    id: "c", name: "Testbolaget",
    openRequests: [{ id: "r", companyId: "c", requestNumber: 1, city: "Boden", status: "incoming" }],
  }],
};

afterEach(() => vi.unstubAllGlobals());

it.each(["move-schedule", "replies"])("behåller text, fokus och valt ärende när %s hämtas igen efter fel", async endpoint => {
  const retry = Promise.withResolvers<Response>();
  const moves = { moveIns: [{ requestId: "m", companyName: "Flyttbolaget", date: "2020-01-01" }], moveOuts: [] };
  let attempts = 0;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url === "/api/crm/" + endpoint) {
      if (++attempts === 1) return Response.json({}, { status: 500 });
      return retry.promise;
    }
    if (url === "/api/crm/queues") return Response.json(queues);
    if (url === "/api/crm/replies") return Response.json({ groups: [] });
    if (url === "/api/crm/move-schedule") return Response.json({ moveIns: [], moveOuts: [] });
    return Response.json([]);
  });
  render(<SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <MyDayView />
  </SWRConfig>);
  fireEvent.click(await screen.findByText("Förbered svar"));
  const input = screen.getByLabelText(/Utkast för granskning/);
  input.focus();
  fireEvent.change(input, { target: { value: "Ett halvskrivet svar" } });

  fireEvent.click(screen.getByRole("button", { name: "Försök igen" }));
  await waitFor(() => expect(attempts).toBe(2));
  expect(input).toHaveFocus();
  await act(async () => {
    retry.resolve(Response.json(endpoint === "move-schedule" ? moves : { groups: [] }));
  });
  await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  expect(screen.getByRole("heading", { name: "Boden · Testbolaget" })).toBeVisible();
  expect(input).toHaveFocus();
  expect(input).toHaveValue("Ett halvskrivet svar");
});

it.each(["owner", "property"] as const)("bokar datum på rätt uthyrarpost (%s) och behåller val vid fel", async source => {
  const row = { source, ownerId: "o", reminderId: "round", propertyId: "p", ownerName: "Anna",
    address: "Testvägen 2", earliestDate: "2020-01-02", earliestTime: "14:30", reason: "Bilder" };
  const writes: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      writes.push([url, JSON.parse(String(init.body))]);
      if (writes.length === 1) return Response.json({ error: "Försök på nytt" }, { status: 500 });
      return Response.json({});
    }
    if (url === "/api/crm/queues") return Response.json({ ...queues, openWithoutFollowUp: [], chaseLandlords: [row] });
    if (url === "/api/crm/replies") return Response.json({ groups: [] });
    if (url === "/api/crm/move-schedule") return Response.json({ moveIns: [], moveOuts: [] });
    return Response.json([]);
  });
  render(<SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}><MyDayView /></SWRConfig>);
  fireEvent.click(await screen.findByRole("button", { name: "Välj datum" }));
  expect(screen.getByLabelText("Klockslag")).toHaveValue("14:30");
  const reason = screen.getByLabelText(/Skäl till återkomsten/);
  expect(reason).toHaveValue("Bilder");
  fireEvent.change(reason, { target: { value: "Följ upp köket" } });
  fireEvent.click(screen.getByRole("button", { name: "I morgon" }));
  const save = screen.getByRole("button", { name: "Spara återkomst" });
  fireEvent.click(save);
  expect(await screen.findByText("Försök på nytt")).toBeVisible();
  fireEvent.click(save);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const date = plusDaysStockholm(1);
  const expected = source === "owner"
    ? ["/api/crm/owners/o", { followUpDate: date, followUpTime: "14:30", followUpReason: "Följ upp köket", manualFollowUp: true }]
    : ["/api/crm/outreach/round", { nextFollowUpDate: date, nextFollowUpTime: "14:30", nextFollowUpReason: "Följ upp köket", manualFollowUp: true }];
  expect(writes).toEqual([expected, expected]);
});
