"use client";

import { t } from "@/data/crm-translations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty } from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { crmErrorMessage, swrFetcher } from "@/lib/crm/fetcher";
import { requestStatusLabel } from "@/lib/crm/request-status";
import type { DayRequest } from "@/lib/crm/day-requests";
import { ArrowRight, Building2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

export function RequestDirectory() {
  const { data = [], error, isLoading, mutate } = useSWR<DayRequest[]>("/api/crm/forfragningar", swrFetcher, { refreshInterval: 30000 });
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("sv");
  const rows = data.filter(r => [r.companyName, r.city, "#" + r.requestNumber].join(" ").toLocaleLowerCase("sv").includes(q));
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("crm.day.active")} ({rows.length})</h1>
        <Button asChild variant="outline"><Link href="/crm/foretag"><Building2 data-icon="inline-start" />{t("crm.day.company")}</Link></Button>
      </div>
      <Input type="search" className="min-h-11" aria-label={t("crm.day.search")} placeholder={t("crm.day.search")} value={query} onChange={e => setQuery(e.target.value)} />
      {error && <div role="alert">{crmErrorMessage(error)} <Button variant="outline" onClick={() => mutate()}>{t("crm.day.retry")}</Button></div>}
      {isLoading ? <Skeleton className="h-48" /> : !rows.length && !error ? <Empty>{t("crm.day.empty")}</Empty> :
        <ul className="divide-y rounded-xl border bg-background">
          {rows.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
            <Link href={`/crm/company/${r.companyId}?request=${r.id}`} className="flex min-w-0 flex-1 basis-64 flex-col gap-1 break-words hover:underline">
              <strong>#{r.requestNumber} · {r.city || "–"} · {r.companyName}</strong>
              <span className="text-sm text-muted-foreground">{[
                r.persons ? `${r.persons} ${t(r.persons === 1 ? "crm.day.person" : "crm.day.people")}` : "",
                [r.startDate, r.endDate].filter(Boolean).join(" – "),
              ].filter(Boolean).join(" · ")}</span>
              <span className="text-sm">{r.reminder ? [r.reminder.followUpDate, r.reminder.followUpTime, r.reminder.followUpReason].filter(Boolean).join(" · ")
                : t(r.group === "dismissed" ? "crm.day.dismissed" : "crm.day.noDate")}</span>
            </Link>
            <Badge variant="secondary">{r.sent ? t("crm.day.sent") : requestStatusLabel(r.status)}</Badge>
            <Button asChild variant="outline"><Link href={`/crm/matching/${r.id}`}>{t("crm.day.match")}<ArrowRight data-icon="inline-end" /></Link></Button>
          </li>)}
        </ul>}
    </div>
  );
}
