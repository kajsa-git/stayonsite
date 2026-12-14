import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import { toast } from "@/components/ui/use-toast";
import { DayAgenda } from "./DayAgenda";
import type { QueueData } from "./MyDayView";
import { dayRecord, type DayItem } from "./day-items";
import type { ReplyGroup } from "@/lib/crm/reply-inbox";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/components/ui/use-toast", () => ({ toast: vi.fn() }));

const today = "2026-12-14";
const customer = { id: "c", name: "Testbolaget", openRequests: [], followUpDate: today };
const request = { id: "r", companyId: "c", requestNumber: 1, city: "Boden", status: "matching" };
const queues: QueueData = {
  followUps: [customer],
  planned: [{ ...customer, openRequests: [request], followUpDate: "2026-12-15" }],
  agreements: [], toInvoice: [], openWithoutFollowUp: [], rentalReviews: [], renewals: [],
  chaseLandlords: [
    { source: "property", propertyId: "p", ownerId: "o", address: "Gatan 1", reminderId: "round",
      ownerName: "Anna", ownerPhone: null, earliestDate: today, earliestTime: null, reason: null },
    { source: "owner", propertyId: null, ownerId: "o", address: null, ownerName: "Anna",
      ownerPhone: null, earliestDate: today, earliestTime: null, reason: null },
  ],
};

function setup(write = async () => Response.json({ id: "n" }, { status: 201 })) {
  const writes: unknown[] = [];
  let latest = "";
  const schedule = vi.fn();
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method) {
      const body = JSON.parse(String(init.body));
      writes.push([url, init.method, body]);
      const response = await write();
      if (response.ok) latest = body.content || body.appendNote;
      return response;
    }
    if (url === "/api/crm/owners/o") return Response.json({ notes: "Tidigare text\n" + latest });
    if (url.startsWith("/api/crm/day-history?")) return Response.json(latest
      ? [{ label: "anteckning", text: latest, at: "2026-12-14T11:00:00Z" }] : []);
    throw new Error(url);
  });
  render(<SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    <DayAgenda today={today} queues={queues} replies={[]} loading={false} actions={() => null} onSchedule={schedule} />
  </SWRConfig>);
  return { writes, schedule };
}

afterEach(() => vi.unstubAllGlobals());
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const field = () => screen.getByRole("textbox", { name: /Anteckning på/ });
const type = (value: string) => fireEvent.change(field(), { target: { value } });

it("sparar i kundkortets historik och behåller företagets återkomst och valt ärende", async () => {
  const { writes, schedule } = setup();
  expect(field()).toHaveValue("");
  type("   ");
  expect(screen.getByRole("button", { name: "Spara anteckning" })).toBeDisabled();
  type("  Ej svar.  ");
  click("Spara anteckning");
  expect(await screen.findByText("Ej svar.")).toBeVisible();
  expect(field()).toHaveValue("");
  expect(screen.getByRole("heading")).toHaveTextContent("Testbolaget");
  expect(schedule).not.toHaveBeenCalled();
  expect(writes).toEqual([["/api/crm/notes", "POST", { companyId: "c", channel: "anteckning", content: "Ej svar." }]]);
});

it("håller isär utkast och sena svar för företag och planerad förfrågan hos samma kund", async () => {
  const response = Promise.withResolvers<Response>();
  const { writes } = setup(() => response.promise);
  type("Utkast för företaget");
  click(/Planerat/);
  expect(field()).toHaveValue("");
  type("Ring i morgon");
  fireEvent.keyDown(field(), { key: "Enter" });
  expect(writes).toHaveLength(0);
  fireEvent.keyDown(field(), { key: "Enter", metaKey: true });
  fireEvent.keyDown(field(), { key: "Enter", ctrlKey: true });
  expect(field()).toHaveAttribute("readonly");
  click(/^I dag/);
  await act(async () => response.resolve(Response.json({ id: "note" })));
  expect(field()).toHaveValue("Utkast för företaget");
  click(/Planerat/);
  expect(field()).toHaveValue("");
  expect(await screen.findByText("Ring i morgon")).toBeVisible();
  expect(writes).toEqual([["/api/crm/notes", "POST", { companyId: "c", channel: "anteckning", content: "Ring i morgon" }]]);
});

it("visar vilket ärende som fick ett sparfel även om nästa ärende redan är öppet", async () => {
  const response = Promise.withResolvers<Response>();
  setup(() => response.promise);
  type("Ring igen");
  click("Spara anteckning");
  click("Nästa ärende");
  await act(async () => response.resolve(Response.json({ error: "Fel" }, { status: 500 })));
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: expect.stringContaining("Testbolaget") }));
  expect(field()).toHaveValue("");
  click(/Återkomst för hela företaget/);
  expect(field()).toHaveValue("Ring igen");
  expect(screen.getByRole("alert")).toHaveTextContent("Fel");
});

it("behåller texten vid fel och uppdaterar förfrågans historik när ett nytt försök lyckas", async () => {
  const { writes } = setup(vi.fn()
    .mockResolvedValueOnce(Response.json({ error: "Kunde inte spara" }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ id: "n" })));
  click(/Planerat/);
  type("Ring igen");
  click("Spara anteckning");
  expect(await screen.findByRole("alert")).toHaveTextContent("Kunde inte spara");
  expect(field()).toHaveValue("Ring igen");
  fireEvent.keyDown(field(), { key: "Enter", ctrlKey: true });
  expect(await screen.findByText("Ring igen")).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(writes).toHaveLength(2);
});

it("använder bostadens logg respektive uthyrarens anteckningar utan att ändra uppföljningen", async () => {
  const { writes } = setup();
  click("Nästa ärende");
  type("Fotona kommer");
  click("Spara anteckning");
  await screen.findByText("Fotona kommer");
  click("Nästa ärende");
  type("Ring efter lunch");
  click("Spara anteckning");
  fireEvent.click(await screen.findByText("Visa uthyrarens anteckningar"));
  await waitFor(() => expect(screen.getByText(/Tidigare text/)).toHaveTextContent("Ring efter lunch"));
  expect(writes).toEqual([
    ["/api/crm/properties/p/notes", "POST", { channel: "anteckning", content: "Fotona kommer" }],
    ["/api/crm/owners/o", "PATCH", { appendNote: "Ring efter lunch" }],
  ]);
});

it("gissar inte vilket kort en sms-tråd tillhör", () => {
  const target = (sms: Partial<ReplyGroup>) => dayRecord({ sms } as DayItem);
  expect(target({ companyId: "c", sms: [] })).toEqual({ kind: "company", id: "c" });
  expect(target({ ownerId: "o", sms: [] })).toEqual({ kind: "owner", id: "o" });
  expect(target({ companyId: "c", ownerId: "o", sms: [] })).toBeNull();
  expect(target({ companyId: "c", sms: [{ companyId: "other" }] as ReplyGroup["sms"] })).toBeNull();
  expect(target({ sms: [] })).toBeNull();
});
