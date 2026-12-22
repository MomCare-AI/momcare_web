"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { reportsApi } from "./api";
import type { ExportRequest, GroupBy, ReportFilters } from "./types";

const KEY = ["reports", "server"] as const;

/** How often a pending export or insight is looked at again. */
export const POLL_MS = 3000;

export const useExecutiveReport = (f: ReportFilters, enabled = true) =>
  useQuery({
    queryKey: [...KEY, "executive", f],
    queryFn: () => reportsApi.executive(f),
    enabled,
    retry: false,
  });

export const useAncReport = (f: ReportFilters, enabled = true) =>
  useQuery({
    queryKey: [...KEY, "anc", f],
    queryFn: () => reportsApi.anc(f),
    enabled,
    retry: false,
  });

export const useAlertResponse = (
  f: ReportFilters,
  groupBy: GroupBy,
  enabled = true
) =>
  useQuery({
    queryKey: [...KEY, "alert-response", f, groupBy],
    queryFn: () => reportsApi.alertResponse(f, groupBy),
    enabled,
    retry: false,
    // Another grouping of the same period keeps the page standing while it
    // loads; another period or branch never shows the last one's numbers.
    placeholderData: (previous, query) =>
      JSON.stringify(query?.queryKey[3]) === JSON.stringify(f)
        ? previous
        : undefined,
  });

/** The caller's own exports; looked at again while any is still being built. */
export const useExports = (page: number, enabled = true) =>
  useQuery({
    queryKey: [...KEY, "exports", page],
    queryFn: () => reportsApi.exports(page),
    enabled,
    retry: false,
    refetchInterval: (query) => {
      const rows = query.state.data?.results ?? [];
      return rows.some((r) => r.status === "queued" || r.status === "running")
        ? POLL_MS
        : false;
    },
  });

export function useRequestExport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ExportRequest) => reportsApi.requestExport(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [...KEY, "exports"] });
    },
  });
}

/** Today's paragraph: started on the first ask, written in the background. */
export const usePopulationInsight = (enabled = true) =>
  useQuery({
    queryKey: [...KEY, "insight"],
    queryFn: () => reportsApi.insight(),
    enabled,
    retry: false,
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? POLL_MS : false,
  });
