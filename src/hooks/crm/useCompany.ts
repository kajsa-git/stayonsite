"use client";

import type { CompanyDetail } from "@/lib/crm/company-detail";
import useSWR from "swr";
import { swrFetcher } from "@/lib/crm/fetcher";

const fetcher = swrFetcher;

export function useCompany(id: string | null) {
  const { data, error, mutate } = useSWR<CompanyDetail>(
    id ? `/api/crm/companies/${id}` : null,
    fetcher,
    { refreshInterval: 15000 }
  );

  return { company: data, isLoading: !data && !error, error, mutate };
}
