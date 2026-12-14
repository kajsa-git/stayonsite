import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import type { RequestFollowUp } from "@/lib/crm/request-follow-ups";
import { DayAgenda } from "./DayAgenda";
import type { QueueData } from "./MyDayView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => vi.unstubAllGlobals());

const request = { id: "a", companyId: "c", requestNumber: 1, city: "Boden", status: "matching" };
const reminder = {
  requestId: "b", followUpDate: "2026-12-18", followUpTime: "14:30",
  followUpReason: "Ring om parkering", revision: "v1", source: "manual" as const,
};
function booked(reminder: RequestFollowUp) {
  return {
    id: "c", name: "Testbolaget", followUpDate: reminder.followUpDate,
    followUpTime: reminder.followUpTime, followUpReason: reminder.followUpReason,
    openRequests: [{ ...request, id: reminder.requestId, requestNumber: 2, city: "Gävle", reminder }],
  };
}
const queues: QueueData = {
  followUps: [], agreements: [], toInvoice: [], chaseLandlords: [], rentalReviews: [], renewals: [],
  openWithoutFollowUp: [{ id: "c", name: "Testbolaget", openRequests: [request] }],
  planned: [booked(reminder)],
};

const clear = { name: "Ta bort återkomst" };
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const removal = ["/api/crm/requests/b/follow-up", "PATCH", { reminder: null, revision: "v1" }];

function setup(data: QueueData = queues) {
  const writes: unknown[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.startsWith("/api/crm/day-history?")) return Response.json([]);
    const body = JSON.parse(String(init?.body));
    writes.push([url, init?.method, body]);
    if (body.action) return Response.json({ companyId: "c", dismissalRevision: body.action === "dismiss" ? "rev" : null });
    return Response.json({ companyId: "c", reminder: body.reminder ? { ...reminder, revision: "v2" } : null });
  });
  render(<SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <DayAgenda today="2026-12-14" queues={data} replies={[]} loading={false} actions={() => null} onSchedule={vi.fn()} />
  </SWRConfig>);
  return writes;
}

it("börjar utan datum och tid och rensar ett osparat val utan att ändra kundens återkomster", async () => {
  const writes = setup();
  await screen.findByText("Ingen kontakt loggad här ännu");
  expect(within(screen.getByRole("article")).getByText("Ingen återkomst bokad")).toBeVisible();
  expect(screen.queryByRole("button", clear)).toBeNull();
  click("Välj datum");
  const dialog = within(screen.getByRole("dialog"));
  const tomorrow = dialog.getByRole("button", { name: "I morgon" });
  const remove = dialog.getByRole("button", clear);
  const save = dialog.getByRole("button", { name: "Spara återkomst" });
  const time = dialog.getByLabelText("Klockslag");
  expect(tomorrow.nextElementSibling).toBe(remove);
  expect(remove).toBeVisible();
  function expectUnscheduled() {
    expect(dialog.getByText(/Automatisk påminnelse/)).toBeVisible();
    expect(dialog.queryByRole("gridcell", { selected: true })).toBeNull();
    expect(time).toHaveValue("");
    expect(save).toBeDisabled();
    expect(dialog.getByRole("button", clear)).toBeEnabled();
  }
  expectUnscheduled();
  fireEvent.click(tomorrow);
  expect(time).toHaveValue("08:00");
  expect(save).toBeEnabled();
  fireEvent.click(dialog.getByRole("button", { name: "Rensa valt datum och tid" }));
  expectUnscheduled();
  expect(writes).toEqual([]);
});

it.each(["matching", "incoming"])("kan ta bort en automatisk påminnelse för %s och ångra utan att boka tid", async status => {
  const writes = setup({ ...queues, openWithoutFollowUp: [
    { id: "c", name: "Testbolaget", openRequests: [{ ...request, status }] },
  ] });
  if (status === "matching") expect(screen.getByRole("link", { name: "Matcha bostäder" })).toHaveAttribute("href", "/crm/matching/a");
  click("Välj datum");
  click(clear.name);
  expect(screen.getByText(/Förfrågan ligger kvar som öppen/)).toBeVisible();
  click("Avbryt");
  expect(writes).toEqual([]);

  click("Välj datum");
  click(clear.name);
  click("Ta bort från Min dag");
  expect(await screen.findByText(/#1 .*Påminnelsen borttagen från Min dag/)).toBeVisible();
  expect(screen.queryByRole("dialog")).toBeNull();
  click("Ångra");
  await waitFor(() => expect(screen.queryByRole("button", { name: "Ångra" })).toBeNull());
  expect(writes).toEqual([
    ["/api/crm/requests/a/follow-up", "PATCH", { action: "dismiss", status }],
    ["/api/crm/requests/a/follow-up", "PATCH", { action: "restore", revision: "rev" }],
  ]);
});

it("erbjuder inte borttagning av en avtalsuppgift utan bokad tid", async () => {
  setup({ ...queues, openWithoutFollowUp: [], agreements: [
    { id: "c", name: "Testbolaget", openRequests: [{ ...request, status: "won" }] },
  ] });
  await screen.findByText("Ingen kontakt loggad här ännu");
  click("Välj datum");
  expect(screen.queryByRole("button", clear)).toBeNull();
});

it("låter en ny bokning i en annan flik gå före borttagning av en automatisk uppgift", async () => {
  setup();
  click("Välj datum");
  click(clear.name);
  vi.stubGlobal("fetch", async () => Response.json({ error: "Återkomsten har ändrats." }, { status: 409 }));
  click("Ta bort från Min dag");
  expect(await screen.findByRole("alert")).toHaveTextContent("Återkomsten har ändrats.");
  expect(screen.queryByRole("button", { name: "Ångra" })).toBeNull();
});

it("tar bort återkomsten via Välj datum i Planerat och återställer datum, tid och skäl med Ångra", async () => {
  const writes = setup();
  click(/Planerat/);
  expect(screen.queryByRole("button", clear)).toBeNull();
  click("Välj datum");
  const dialog = within(screen.getByRole("dialog"));
  const button = dialog.getByRole("button", clear);
  expect(button).toBeVisible();
  expect(dialog.getByRole("button", { name: "I morgon" }).nextElementSibling).toBe(button);
  fireEvent.click(button);
  await screen.findByRole("button", { name: "Ångra" });
  expect(await screen.findByText("#2 · Gävle · Testbolaget · Återkomst borttagen")).toHaveAttribute("role", "status");
  click("Ångra");
  await waitFor(() => expect(screen.queryByRole("button", { name: "Ångra" })).toBeNull());
  expect(writes).toEqual([removal, ["/api/crm/requests/b/follow-up", "PATCH", {
    reminder: { date: "2026-12-18", time: "14:30", reason: "Ring om parkering" }, revision: null,
  }]]);
});

it("visar dagens bokade datum utan klockslag och kan ta bort återkomsten även med tomt skäl", async () => {
  const due = { ...reminder, followUpDate: "2026-12-14", followUpTime: null };
  const writes = setup({ ...queues, planned: [], followUps: [booked(due)] });
  click("Välj datum");
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByRole("gridcell", { selected: true })).toHaveTextContent(/^14$/);
  expect(dialog.getByLabelText("Klockslag")).toHaveValue("");
  fireEvent.change(dialog.getByLabelText(/Skäl till återkomsten/), { target: { value: "" } });
  expect(dialog.getByRole("button", { name: "Spara återkomst" })).toBeDisabled();
  fireEvent.click(dialog.getByRole("button", clear));
  await screen.findByRole("button", { name: "Ångra" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(writes).toEqual([removal]);
});

it("behåller datumdialogen öppen vid en ändring i en annan flik", async () => {
  setup();
  click(/Planerat/);
  click("Välj datum");
  vi.stubGlobal("fetch", async () => Response.json({ error: "Återkomsten har ändrats." }, { status: 409 }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", clear));
  expect(await dialog.findByRole("alert")).toHaveTextContent("Återkomsten har ändrats.");
  expect(dialog.getByRole("button", clear)).toBeEnabled();
});
