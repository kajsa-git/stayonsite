import { plusDaysStockholm } from "@/lib/crm/date";
import { useCompany } from "@/hooks/crm/useCompany";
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

function CustomerDates() {
  const { company } = useCompany("c");
  return company && <p>{company.followUpDate} / {company.requests[0].reminder?.followUpDate}</p>;
}

it.each(["företag", "förfrågan"])("flyttar bara vald återkomst till Planerat och uppdaterar kundkortet innan återbesök (%s)", async scope => {
  const project = scope === "förfrågan";
  const today = plusDaysStockholm(0), tomorrow = plusDaysStockholm(1);
  const company = { id: "c", name: "Testbolaget", followUpDate: today, followUpTime: "09:00", followUpReason: "Ring företaget" };
  const reminder = { requestId: "r", followUpDate: today, followUpTime: "14:30", followUpReason: "Kolla parkering", revision: "v1", source: "manual" };
  const request = { ...queues.openWithoutFollowUp[0].openRequests[0], reminder };
  const writes: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      const body = JSON.parse(String(init.body));
      writes.push([url, body]);
      if (url === "/api/crm/requests/r/follow-up") {
        Object.assign(reminder, { followUpDate: body.reminder.date, revision: "v2" });
        return Response.json({ companyId: "c", reminder });
      }
      return Response.json(Object.assign(company, body));
    }
    if (url === "/api/crm/companies/c") return Response.json({ ...company, requests: [request] });
    if (url === "/api/crm/queues") {
      const rows = [{ ...company, openRequests: [] }, { ...company, ...reminder, openRequests: [request] }];
      return Response.json({ ...queues, openWithoutFollowUp: [],
        followUps: rows.filter(row => row.followUpDate === today), planned: rows.filter(row => row.followUpDate > today) });
    }
    if (url === "/api/crm/replies") return Response.json({ groups: [] });
    if (url === "/api/crm/move-schedule") return Response.json({ moveIns: [], moveOuts: [] });
    return Response.json([]);
  });
  const { rerender } = render(<CustomerDates />, {
    wrapper: ({ children }) => <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>{children}</SWRConfig>,
  });
  await screen.findByText(`${today} / ${today}`);
  rerender(<MyDayView />);
  const list = await screen.findByRole("navigation", { name: "Arbetslista" });
  const planned = screen.getByText("Planerat").closest("button")!;
  if (project) {
    fireEvent.click(screen.getByText(/#1 · Boden/));
    fireEvent.click(screen.getByText("Följ upp i morgon"));
  } else {
    fireEvent.click(screen.getByText("Välj datum"));
    expect(screen.getByLabelText("Klockslag")).toHaveValue("09:00");
    fireEvent.click(screen.getByText("I morgon"));
    fireEvent.click(screen.getByText("Spara återkomst"));
  }
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(planned).toHaveTextContent(/Planerat\s*1/);
    expect(planned).toBeEnabled();
  });
  expect(writes).toEqual(project
    ? [["/api/crm/requests/r/follow-up", { reminder: { date: tomorrow, time: "14:30", reason: "Kolla parkering" }, revision: "v1" }]]
    : [["/api/crm/companies/c", { followUpDate: tomorrow, followUpTime: "09:00", followUpReason: "Ring företaget" }]]);
  expect(list).toHaveTextContent(project ? "I dag 09:00" : "I dag 14:30");
  fireEvent.click(planned);
  expect(list).toHaveTextContent(project ? "I morgon 14:30" : "I morgon 09:00");
  // Synchronous assertion: a fresh GET after remount must not mask a stale first render.
  rerender(<CustomerDates />);
  expect(screen.getByText(project ? `${today} / ${tomorrow}` : `${tomorrow} / ${today}`)).toBeVisible();
});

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
