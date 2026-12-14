import { mutate } from "swr";
import { crmFetchJson } from "./fetcher";
import type { RequestFollowUp } from "./request-follow-ups";

export type CallbackInput = { date: string; time?: string | null; reason: string };

export function asInput(row: RequestFollowUp | null | undefined): CallbackInput | null {
  return row ? { date: row.followUpDate, time: row.followUpTime, reason: row.followUpReason } : null;
}

export async function saveReminder(id: string, previous: RequestFollowUp | null | undefined, reminder: CallbackInput | null) {
  const saved = await patchReminder<{ reminder: RequestFollowUp | null }>(id, { reminder, revision: previous?.revision ?? null });
  return saved.reminder;
}

export function isDayTask(status?: string): status is "incoming" | "matching" {
  return status === "incoming" || status === "matching";
}

export function changeDayTask(id: string, change:
  | { action: "dismiss"; status: "incoming" | "matching" }
  | { action: "restore"; revision: string }) {
  return patchReminder<{ dismissalRevision: string | null }>(id, change);
}

async function patchReminder<T>(id: string, body: object) {
  const path = `/api/crm/requests/${encodeURIComponent(id)}/follow-up`;
  try {
    const saved = await crmFetchJson<T & { companyId: string }>(path, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    void mutate(`/api/crm/companies/${saved.companyId}`);
    return saved;
  } finally {
    void mutate(path);
    await mutate("/api/crm/queues");
    void mutate("/api/crm/queue-counts");
    void mutate("/api/crm/forfragningar");
  }
}
