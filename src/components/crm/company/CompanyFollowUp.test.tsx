import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import useSWR, { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import { plusDaysStockholm } from "@/lib/crm/date";
import { swrFetcher } from "@/lib/crm/fetcher";
import { ReminderSync } from "@/lib/crm/reminder-client";
import { CompanyCard } from "./CompanyCard";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/crm/company/c",
}));
vi.mock("./DealProgress", async importOriginal => ({
  ...await importOriginal<typeof import("./DealProgress")>(), CompanyStickyBar: () => null,
}));
vi.mock("./CompanyInfo", () => ({ CompanyInfo: () => null }));
vi.mock("./RequestsList", () => ({ RequestsList: () => null }));
vi.mock("./RequestForm", () => ({ RequestForm: () => null }));
vi.mock("../AgreementStatusPanel", () => ({ AgreementStatusPanel: () => null }));
vi.mock("../email/EmailThread", () => ({ EmailThread: () => null }));
afterEach(() => vi.unstubAllGlobals());

function DaySubscribers() {
  const { data } = useSWR<{ followUps: unknown[] }>("/api/crm/queues", swrFetcher);
  return data && <p>I dag {data.followUps.length}</p>;
}

function Counter() {
  useSWR("/api/crm/queue-counts", swrFetcher);
  return null;
}

it.each(["företag", "förfrågan"])("flyttar rätt återkomst från kundkortet och uppdaterar Min dag (%s)", async scope => {
  const project = scope === "förfrågan";
  const tomorrow = plusDaysStockholm(1);
  const reminder = {
    requestId: "r", followUpDate: plusDaysStockholm(2), followUpTime: "14:30",
    followUpReason: "Följ upp förslaget", revision: "v1", source: "manual",
  };
  const company = {
    id: "c", name: "Testbolaget", contacts: [], notes: [],
    followUpDate: plusDaysStockholm(0), followUpTime: "09:00", followUpReason: "Ring företaget",
    requests: [{ id: "r", companyId: "c", requestNumber: 1, city: "Boden", status: "matching", reminder }],
  };
  const writes: unknown[] = [];
  const refreshed = new Set<string>();
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "PATCH") {
      const body = JSON.parse(String(init.body));
      writes.push([url, body]);
      if (url === "/api/crm/requests/r/follow-up") {
        reminder.followUpDate = body.reminder.date;
        reminder.revision = "v2";
        return Response.json({ companyId: "c", reminder });
      }
      Object.assign(company, body);
    } else if (writes.length) refreshed.add(url);
    if (url === "/api/crm/queues") return Response.json({ followUps: company.followUpDate < tomorrow ? [company] : [] });
    return Response.json(url === "/api/crm/companies/c" ? company : {});
  });
  const { rerender } = render(<DaySubscribers />, {
    wrapper: ({ children }) => <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <Counter />{children}
    </SWRConfig>,
  });
  await screen.findByText("I dag 1");
  rerender(<CompanyCard companyId="c" activeRequestId={project ? "r" : null} />);

  fireEvent.click(await screen.findByRole("button", { name: "Flytta återkomst" }));
  expect(screen.getByLabelText("Klockslag")).toHaveValue(project ? "14:30" : "09:00");
  expect(screen.getByLabelText(/Skäl till återkomsten/)).toHaveValue(project ? "Följ upp förslaget" : "Ring företaget");
  fireEvent.click(screen.getByText("I morgon"));
  fireEvent.click(screen.getByText("Spara återkomst"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  expect(writes).toEqual(project
    ? [["/api/crm/requests/r/follow-up", { reminder: { date: tomorrow, time: "14:30", reason: "Följ upp förslaget" }, revision: "v1" }]]
    : [["/api/crm/companies/c", { followUpDate: tomorrow, followUpTime: "09:00", followUpReason: "Ring företaget" }]]);
  expect(await screen.findByText(`${tomorrow} ${project ? "14:30" : "09:00"}`)).toBeVisible();
  await waitFor(() => {
    expect(refreshed).toContain("/api/crm/queues");
    expect(refreshed).toContain("/api/crm/queue-counts");
  });
  rerender(<DaySubscribers />);
  expect(screen.getByText(project ? "I dag 1" : "I dag 0")).toBeVisible();
});

it("visar ändringar från andra flikar och låter användaren växla mellan två bokningar", async () => {
  let notify: (event: { data: string }) => void;
  vi.stubGlobal("BroadcastChannel", class {
    set onmessage(handler: typeof notify) { notify = handler; }
    close() {}
  });
  const reminder = { followUpDate: "2027-01-11", followUpReason: "Följ upp förslaget" };
  const company = {
    id: "c", name: "Testbolaget", contacts: [], notes: [], followUpDate: null as string | null,
    requests: [{ id: "r", companyId: "c", requestNumber: 1, city: "Boden", status: "matching", reminder }],
  };
  vi.stubGlobal("fetch", async () => Response.json(company));
  render(<SWRConfig value={{ provider: () => new Map() }}>
    <ReminderSync /><CompanyCard companyId="c" />
  </SWRConfig>);
  expect(await screen.findByText("2027-01-11")).toBeVisible();
  company.followUpDate = "2027-01-13";
  await act(async () => notify({ data: "c" }));
  expect(await screen.findByText("2027-01-13")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /#1 · Boden · 2027-01-11/ }));
  expect(screen.getByText("2027-01-11")).toBeVisible();
  expect(screen.getByRole("button", { name: /Visa företagets återkomst · 2027-01-13/ })).toBeVisible();
});
