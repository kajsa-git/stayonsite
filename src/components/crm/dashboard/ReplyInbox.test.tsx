import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReplyGroup, ReplyInbox as ReplyInboxData } from "@/lib/crm/reply-inbox";
import { ReplyInbox } from "./ReplyInbox";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
const fetchJson = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => ({})));
vi.mock("@/lib/crm/fetcher", () => ({ crmFetchJson: fetchJson, crmErrorMessage: () => "fel" }));

function group(i: number, over: Partial<ReplyGroup> = {}): ReplyGroup {
  const phone = `+4670111111${i}`;
  const sentAt = `2026-11-07T0${i}:00:00Z`;
  return {
    key: phone, name: `Person ${i}`, context: `Bolag ${i}`, companyName: `Bolag ${i}`, companyId: `co${i}`, contactId: `c${i}`,
    ownerId: null, phone, latestAt: sentAt, preview: `Meddelande ${i}`, openRequests: 1,
    sms: [{ id: `i${i}`, fromPhone: phone, body: `Meddelande ${i}`, service: "SMS", sentAt, directSms: true,
      ownerId: null, contactId: `c${i}`, companyId: `co${i}`, ownerName: null, contactName: `Person ${i}`,
      companyName: `Bolag ${i}`, repliedTo: null, replyStatus: null }],
    ...over,
  };
}

function data(groups: ReplyGroup[]): ReplyInboxData {
  return { groups };
}

function props(over: Partial<Parameters<typeof ReplyInbox>[0]> = {}) {
  return {
    data: data([group(1)]),
    openSms: vi.fn(),
    onChanged: vi.fn(),
    onRefresh: vi.fn(async () => {}),
    canMarkWon: () => false,
    onMarkWon: vi.fn(),
    onCompanyFollowUp: vi.fn(async () => {}),
    onOwnerFollowUp: vi.fn(async () => {}),
    onCreateRequest: vi.fn(async () => {}),
    ...over,
  };
}

afterEach(() => fetchJson.mockClear());

describe("Att svara på", () => {
  it("öppnar bara direkta sms i svarsfönstret även när samma nummer finns i en grupp", () => {
    const row = group(1);
    row.sms.unshift({ ...row.sms[0], id: "group", directSms: false, body: "Gruppmeddelande" });
    const p = props({ data: data([row]) });
    render(<ReplyInbox {...p} focused />);
    fireEvent.click(screen.getByRole("button", { name: /Besvara sms · 070-111 11 11/ }));
    expect(p.openSms).toHaveBeenCalledWith(expect.objectContaining({
      phone: row.phone, contactId: "c1", replyToInboxIds: ["i1"], preview: "Meddelande 1",
    }));
    expect(fetchJson).not.toHaveBeenCalled();
  });

  it("is hidden when nothing is waiting", () => {
    const { container } = render(<ReplyInbox {...props({ data: data([]) })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows a refresh error even without cached rows and can retry", async () => {
    const p = props({ data: undefined, error: new Error("Offline") });
    render(<ReplyInbox {...p} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Kunde inte uppdatera SMS-listan");
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Uppdatera" })); });
    expect(p.onRefresh).toHaveBeenCalledOnce();
  });

  it("shows one compact row per SMS conversation, five at a time", () => {
    render(<ReplyInbox {...props({ data: data([1, 2, 3, 4, 5, 6, 7].map((i) => group(i))) })} />);
    expect(screen.getAllByText(/^Person \d$/)).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Visa alla 7" }));
    expect(screen.getAllByText(/^Person \d$/)).toHaveLength(7);
  });

  it("books a follow-up and marks the person's messages handled", async () => {
    const p = props();
    render(<ReplyInbox {...p} />);
    fireEvent.click(screen.getByText("Person 1"));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Återkomst om 3 d" })); });
    expect(p.onCompanyFollowUp).toHaveBeenCalledWith("co1", 3);
    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(fetchJson).toHaveBeenCalledWith("/api/crm/inbox/i1", expect.objectContaining({ method: "PATCH" }));
    expect(p.onChanged).toHaveBeenCalled();
  });

  it("requires a project for a shared SMS thread before scheduling and handles it only after saving", async () => {
    const p = props({ data: data([group(1, { openRequests: 2 })]) });
    render(<ReplyInbox {...p} focused projects={[
      { id: "p1", requestNumber: 11, city: "Boden" }, { id: "p2", requestNumber: 12, city: "Gävle" },
    ]} />);
    const book = screen.getByRole("button", { name: "Återkomst imorgon" });
    expect(book).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Välj förfrågan"), { target: { value: "p2" } });
    expect(book).toBeEnabled();
    await act(async () => { fireEvent.click(book); });
    expect(p.onCompanyFollowUp).toHaveBeenCalledWith("co1", 1, "p2");
    expect(fetchJson).toHaveBeenCalledOnce();
    expect(vi.mocked(p.onCompanyFollowUp).mock.invocationCallOrder[0]).toBeLessThan(fetchJson.mock.invocationCallOrder[0]);
  });

  it("leaves a reply unread if scheduling conflicts with another edit", async () => {
    const p = props({ onCompanyFollowUp: vi.fn().mockRejectedValue(new Error("conflict")) });
    render(<ReplyInbox {...p} focused projects={[{ id: "p1", requestNumber: 11 }]} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Återkomst imorgon" })); });
    expect(fetchJson).not.toHaveBeenCalled();
    expect(p.onChanged).not.toHaveBeenCalled();
  });

  it("offers Till avtal only when the funnel allows it, and a new request only without open ones", async () => {
    const p = props({ data: data([group(1), group(2, { openRequests: 0 })]), canMarkWon: (id: string) => id === "co1" });
    render(<ReplyInbox {...p} />);
    fireEvent.click(screen.getByText("Person 1"));
    expect(screen.queryByRole("button", { name: /Ny förfrågan/ })).not.toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Till avtal/ })); });
    expect(p.onMarkWon).toHaveBeenCalledWith("co1");

    fireEvent.click(screen.getByText("Person 2"));
    expect(screen.queryByRole("button", { name: /Till avtal/ })).not.toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Ny förfrågan/ })); });
    expect(p.onCreateRequest).toHaveBeenCalledWith("co2");
  });
});
