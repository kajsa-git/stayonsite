import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, expect, it, vi } from "vitest";
import { PhoneActions } from "./PhoneActions";
import { HistoryPanel } from "./dashboard/CaseHistory";
import type { SmsThreadMessage } from "@/lib/crm/sms-thread";

const phone = "+46701111111";
const inbound: SmsThreadMessage = {
  id: "inbox:1", inboxId: "1", direction: "in", body: "Har ni plats?", at: "2026-12-14T08:01:00Z", status: null, error: null,
};
const newer = { ...inbound, id: "inbox:2", inboxId: "2", body: "Ny fråga" };
const reply: SmsThreadMessage = {
  id: "outbox:3", direction: "out", body: "Tack!", at: "2026-12-14T08:02:00Z", status: "queued", error: null, replyToInboxIds: ["1"],
};

function setup(messages: SmsThreadMessage[], status = 201, fromPhone = false) {
  const posts: Record<string, unknown>[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      posts.push(JSON.parse(String(init.body)));
      return Response.json(status === 201 ? { id: "new" } : { error: "Redan köat" }, { status });
    }
    if (url.startsWith("/api/crm/day-history?")) return Response.json([
      { direction: "in", label: "SMS", at: inbound.at, text: inbound.body, smsReply: { phone, replyToInboxIds: ["1"], contactId: "contact" } },
      { direction: "in", label: "Mejl", at: inbound.at, text: "Annat meddelande" },
    ]);
    if (url === "/api/crm/messages?thread=1&phone=%2B46701111111") return Response.json({ messages });
    throw new Error("Oväntat anrop " + url);
  });
  render(<SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
    {fromPhone ? <PhoneActions phone={phone} /> : <HistoryPanel kind="company" id="company" />}
  </SWRConfig>);
  return posts;
}

afterEach(() => vi.unstubAllGlobals());

it("visar rätt nummer och köar bara det valda svaret efter ett uttryckligt klick", async () => {
  const posts = setup([inbound, newer]);
  fireEvent.click(await screen.findByRole("button", { name: "Besvara sms" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByRole("heading")).toHaveTextContent("070-111 11 11");
  const button = dialog.getByRole("button", { name: "Skicka via Mac" });
  expect(button).toBeDisabled();
  const field = dialog.getByRole("textbox");
  await dialog.findByRole("log");
  fireEvent.change(field, { target: { value: "x".repeat(1601) } });
  expect(button).toBeDisabled();
  fireEvent.change(field, { target: { value: " Tack! " } });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(posts).toHaveLength(0);
  fireEvent.click(button);
  await waitFor(() => expect(field).toHaveValue(""));
  expect(posts).toEqual([{ toPhone: phone, contactId: "contact", body: "Tack!", replyToInboxIds: ["1"] }]);
});

it("behåller texten vid köfel och öppnar inte en ny sändning automatiskt", async () => {
  const posts = setup([inbound], 409, true);
  fireEvent.click(screen.getByRole("button", { name: "SMS i CRM" }));
  await screen.findByRole("log");
  const field = screen.getByRole("textbox");
  fireEvent.change(field, { target: { value: "Nej tack" } });
  fireEvent.click(screen.getByRole("button", { name: "Skicka via Mac" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Redan köat");
  expect(field).toHaveValue("Nej tack");
  expect(posts).toEqual([{ toPhone: phone, body: "Nej tack", replyToInboxIds: ["1"] }]);
});

it("spärrar en dubblett när ett köat svar öppnas på nytt från telefonknappen", async () => {
  const posts = setup([inbound, reply], 201, true);
  fireEvent.click(screen.getByRole("button", { name: "SMS i CRM" }));
  await screen.findByText("Köat för Macen");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Tack!" } });
  expect(screen.getByRole("button", { name: "Skicka via Mac" })).toBeDisabled();
  expect(posts).toHaveLength(0);
});

it("ett nytt försök behåller den ursprungliga kopplingen även när nästa sms har kommit", async () => {
  const posts = setup([inbound, { ...reply, status: "failed" }, newer], 201, true);
  fireEvent.click(screen.getByRole("button", { name: "SMS i CRM" }));
  fireEvent.click(await screen.findByRole("button", { name: "Redigera svaret" }));
  expect(posts).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Skicka via Mac" }));
  await waitFor(() => expect(screen.getByRole("textbox")).toHaveValue(""));
  expect(posts).toEqual([{ toPhone: phone, body: "Tack!", replyToInboxIds: ["1"] }]);
});
