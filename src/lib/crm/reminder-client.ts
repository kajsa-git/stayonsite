"use client";

import { useEffect } from "react";
import { useSWRConfig } from "swr";
import { crmFetchJson, swrFetcher } from "./fetcher";
import type { RequestFollowUp } from "./request-follow-ups";
import type { Company } from "./schema";

export type CallbackInput = { date: string; time?: string | null; reason: string };

export function asInput(row: RequestFollowUp | null | undefined): CallbackInput | null {
  return row ? { date: row.followUpDate, time: row.followUpTime, reason: row.followUpReason } : null;
}

export function isDayTask(status?: string): status is "incoming" | "matching" {
  return status === "incoming" || status === "matching";
}

type CompanyChange = Pick<Company, "followUpDate"> & Partial<Pick<Company, "followUpTime" | "followUpReason">>;
let changes: BroadcastChannel | undefined;

async function refreshViews({ cache, mutate }: Pick<ReturnType<typeof useSWRConfig>, "cache" | "mutate">, companyId?: string) {
  // mutate(key) alone skips unmounted views. Refresh their cached snapshots
  // as well, so Back cannot paint the old date or reuse an earlier GET.
  function refresh(key: string) {
    if (cache.get(key)?.data === undefined) return mutate(key);
    return mutate(key, () => swrFetcher(key), { revalidate: false }).catch(() => mutate(key));
  }
  void mutate("/api/crm/queue-counts");
  void mutate("/api/crm/forfragningar");
  void mutate(key => typeof key === "string" && key.startsWith("/api/crm/companies?summary="));
  await Promise.all([
    refresh("/api/crm/queues"),
    companyId && refresh(`/api/crm/companies/${encodeURIComponent(companyId)}`),
  ]);
}

// Share only a cache invalidation across CRM tabs. Each tab reads the saved
// values through its own authenticated session.
export function ReminderSync() {
  const { cache, mutate } = useSWRConfig();
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("crm-follow-ups");
    changes = channel;
    channel.onmessage = ({ data }) => {
      if (typeof data === "string" && data) void refreshViews({ cache, mutate }, data);
    };
    return () => {
      changes = undefined;
      channel.close();
    };
  }, [cache, mutate]);
  return null;
}

export function useReminderActions() {
  const swr = useSWRConfig();

  async function patch<T>(path: string, body: object, companyId?: string) {
    let saved: (T & { companyId?: string }) | undefined;
    try {
      saved = await crmFetchJson<T & { companyId?: string }>(path, {
        method: "PATCH", keepalive: true, headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return saved;
    } finally {
      if (!companyId) void swr.mutate(path);
      const id = companyId ?? saved?.companyId;
      if (saved && id) changes?.postMessage(id);
      await refreshViews(swr, id);
    }
  }

  function saveCompanyReminder(id: string, fields: CompanyChange) {
    return patch<Company>(`/api/crm/companies/${encodeURIComponent(id)}`, fields, id);
  }

  async function saveReminder(id: string, previous: RequestFollowUp | null | undefined, reminder: CallbackInput | null) {
    const saved = await patch<{ reminder: RequestFollowUp | null }>(
      `/api/crm/requests/${encodeURIComponent(id)}/follow-up`, { reminder, revision: previous?.revision ?? null });
    return saved.reminder;
  }

  function changeDayTask(id: string, change:
    | { action: "dismiss"; status: "incoming" | "matching" }
    | { action: "restore"; revision: string }) {
    return patch<{ dismissalRevision: string | null }>(`/api/crm/requests/${encodeURIComponent(id)}/follow-up`, change);
  }

  return { saveCompanyReminder, saveReminder, changeDayTask };
}
