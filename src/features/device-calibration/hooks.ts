"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { calibrationApi } from "./api";
import type { CheckFilters, CheckInput, ReportFilters } from "./types";

const KEY = ["device-calibration"] as const;

export const useChecks = (f: CheckFilters) =>
  useQuery({
    queryKey: [...KEY, "list", f.match_status, f.include_voided, f.page],
    queryFn: () => calibrationApi.list(f),
    retry: false,
  });

export const useReport = (f: ReportFilters) =>
  useQuery({
    queryKey: [...KEY, "report", f.device, f.firmware.trim()],
    queryFn: () => calibrationApi.report(f),
    retry: false,
  });

/** Any change moves the list and the report together: a recorded, matched or voided check is in both. */
function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useRecordCheck = () =>
  useChange((body: CheckInput) => calibrationApi.record(body));
export const useRematch = () =>
  useChange((id: string) => calibrationApi.rematch(id));
export const useVoidCheck = () =>
  useChange((v: { id: string; reason: string }) =>
    calibrationApi.void(v.id, v.reason)
  );
