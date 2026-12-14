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
