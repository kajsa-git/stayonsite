import { mutate } from "swr";
import { crmFetchJson } from "./fetcher";
import type { RequestFollowUp } from "./request-follow-ups";

export type CallbackInput = { date: string; time?: string | null; reason: string };

export function asInput(row: RequestFollowUp | null | undefined): CallbackInput | null {
  return row ? { date: row.followUpDate, time: row.followUpTime, reason: row.followUpReason } : null;
}

export async function saveReminder(id: string, previous: RequestFollowUp | null | undefined, reminder: CallbackInput | null) {
  const path = `/api/crm/requests/${encodeURIComponent(id)}/follow-up`;
  try {
    const saved = await crmFetchJson<{ reminder: RequestFollowUp | null; companyId: string }>(path, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reminder, revision: previous?.revision ?? null }),
    });
    void mutate(`/api/crm/companies/${saved.companyId}`);
    return saved.reminder;
  } finally {
    void mutate(path);
    await mutate("/api/crm/queues");
    void mutate("/api/crm/queue-counts");
    void mutate("/api/crm/forfragningar");
  }
}
