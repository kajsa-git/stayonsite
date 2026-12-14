import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { REVIEW_URL } from "@/lib/crm/move-in-review";
import type { ReviewContact, ReviewContacts } from "@/lib/crm/move-in-review-contacts";
import { MoveInReviewDialog } from "./MoveInReviewDialog";

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("@/components/ui/use-toast", () => ({ toast }));

const anna: ReviewContact = {
  id: "anna", name: "Anna Andersson", email: "anna@example.org", emails: ["office@example.org", "anna@example.org"],
  phone: "+46701111111", lastChannel: "email", lastAt: "2026-12-11T08:30:00Z", messengerUrl: null,
};
const bo: ReviewContact = { ...anna, id: "bo", name: "Bo Bengtsson", phone: "+46702222222", email: null, emails: [], lastChannel: "sms" };

function openDialog(values: Partial<ReviewContacts> = {}, retryOf?: string) {
  const data: ReviewContacts = { companyId: "c", contacts: [bo, anna], requestContactId: "anna", language: "en", ...values };
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(data));
  vi.stubGlobal("fetch", fetch);
  const props = { companyName: "Bostad AB", requestId: "r", onClose: vi.fn(), onSent: vi.fn(async () => {}), retryOf };
  render(<MoveInReviewDialog {...props} />);
  return { ...props, fetch };
}
const message = () => screen.getByLabelText("Meddelande") as HTMLTextAreaElement;
const click = (name: string) => fireEvent.click(screen.getByText(name));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("förväljer rätt kund, mejladress och språk och skickar endast den granskade versionen en gång", async () => {
  const { fetch, onClose, onSent } = openDialog({}, "prior");
  await screen.findByText("Skicka mejl");
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith("/api/crm/requests/r/move-in-review", expect.objectContaining({ cache: "no-store" }));
  expect(screen.getByLabelText("Mejladress")).toHaveTextContent("anna@example.org");
  expect(screen.getByText(/Senaste kontakt/)).toHaveTextContent("Mejl · 2026-12-11");
  expect(message().value).toContain("Hi Anna!");
  const original = message().value;
  fireEvent.change(message(), { target: { value: "Hello" } });
  expect(screen.getByText("Skicka mejl")).toBeDisabled();
  const body = "Hello!\n" + REVIEW_URL;
  fireEvent.change(message(), { target: { value: body } });
  fireEvent.change(screen.getByLabelText("Ämne"), { target: { value: "  " } });
  expect(screen.getByText("Skicka mejl")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Ämne"), { target: { value: "How are you?" } });
  click("Svenska");
  expect(message().value).toContain("Hej Anna!");
  click("English");
  expect(message().value).not.toEqual(original);
  expect(message().value).toEqual(body);
  fetch.mockResolvedValueOnce(Response.json({ status: "sent", logged: false }));
  click("Skicka mejl");
  click("Skicka mejl");
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(onSent).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[1][1].method).toEqual("POST");
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ channel: "email", contactId: "anna", requestContactId: "anna",
    to: anna.email, body, subject: "How are you?", retryOf: "prior" });
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: expect.stringContaining("Skicka inte igen") }));
});

it("kräver aktivt val vid flera kontakter utan koppling och byter utkast med mottagaren", async () => {
  const { fetch } = openDialog({ requestContactId: null });
  const recipient = await screen.findByLabelText("Mottagare");
  expect(recipient).toHaveTextContent("Välj kontakt");
  expect(screen.queryByText("Skicka sms")).toBeNull();
  fireEvent.keyDown(recipient, { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: /Bo Bengtsson/ }));
  expect(message().value).toContain("Hi Bo!");
  expect(screen.getByText("Skicka sms")).toBeEnabled();
  fireEvent.change(message(), { target: { value: "Private\n" + REVIEW_URL } });
  fireEvent.keyDown(recipient, { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: /Anna Andersson/ }));
  click("SMS");
  expect(message().value).toContain("Hi Anna!");
  expect(message().value).not.toContain("Private");
  expect(fetch).toHaveBeenCalledOnce();
});

it("väljer ingen kanal utan historik, behåller texten vid sändfel och visar när sms:et köats", async () => {
  const { fetch, onSent, onClose } = openDialog({ contacts: [{ ...bo, lastChannel: null, lastAt: null }], requestContactId: null });
  await screen.findByText(/Ingen säker kanal/);
  expect(screen.queryByText("Skicka sms")).toBeNull();
  click("SMS");
  const body = message().value;
  fetch.mockResolvedValueOnce(Response.json({ error: "Kontrollera numret" }, { status: 400 }));
  click("Skicka sms");
  expect(await screen.findByRole("alert")).toHaveTextContent("Kontrollera numret");
  expect(onClose).not.toHaveBeenCalled();
  expect(onSent).toHaveBeenCalledOnce();
  expect(message().value).toBe(body);
  fetch.mockResolvedValueOnce(Response.json({ status: "queued" }));
  click("Skicka sms");
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({ channel: "sms", to: bo.phone, body, contactId: "bo", requestContactId: null });
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Sms:et är köat för skickning" }));
});

it("öppnar WhatsApp och Messenger externt utan att skicka eller bocka av", async () => {
  const messengerUrl = "https://www.facebook.com/messages/t/123";
  const { fetch, onSent } = openDialog({ contacts: [{ ...anna, lastChannel: "whatsapp", messengerUrl }] });
  const link = await screen.findByRole("link", { name: "Öppna WhatsApp" });
  expect(link).toHaveAttribute("href", "https://wa.me/46701111111?text=" + encodeURIComponent(message().value));
  expect(screen.getByText(/bocka sedan av/)).toBeInTheDocument();
  click("Messenger");
  expect(screen.getByRole("link", { name: "Kopiera och öppna Messenger" })).toHaveAttribute("href", messengerUrl);
  expect(onSent).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledOnce();
});

it("ger kopiering och länk till företaget när kontaktuppgifter saknas", async () => {
  const { fetch } = openDialog({ contacts: [], requestContactId: null });
  expect(await screen.findByRole("link", { name: /Lägg till kontaktuppgifter/ })).toHaveAttribute("href", "/crm/company/c");
  expect(message().value).toContain(REVIEW_URL);
  expect(screen.getByText("Kopiera text")).toBeEnabled();
  expect(fetch).toHaveBeenCalledOnce();
});
