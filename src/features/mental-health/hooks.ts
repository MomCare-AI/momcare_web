"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { alertKeys } from "@/features/alerts/hooks/useAlerts";

import { mentalHealthApi } from "./api";
import type { FollowUpInput, InstrumentCode, ScreeningInput } from "./types";

const KEY = ["mental-health"] as const;

export const useInstruments = () =>
  useQuery({
    queryKey: [...KEY, "instruments"],
    queryFn: mentalHealthApi.instruments,
    staleTime: 60 * 60_000,
    retry: false,
  });

export const useInstrument = (code: InstrumentCode | "") =>
  useQuery({
    queryKey: [...KEY, "instrument", code],
    queryFn: () => mentalHealthApi.instrument(code as InstrumentCode),
    enabled: code !== "",
    staleTime: 60 * 60_000,
    retry: false,
  });

export const useScreenings = (pregnancyId: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "list", pregnancyId, page],
    queryFn: () => mentalHealthApi.list(pregnancyId, page),
    retry: false,
  });

/**
 * A screening can raise a High alert (a self-harm answer), open the "mental health follow-up" care
 * activity (a total at or over the line) and settle the "screen due" reminder; a follow-up takes her
 * off that care activity. So each change refreshes her alerts, her patient row and her reminders.
 */
function useChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
      void qc.invalidateQueries({ queryKey: ["reminders"] });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

export const useRecordScreening = (pregnancyId: string) =>
  useChange((body: ScreeningInput) =>
    mentalHealthApi.record(pregnancyId, body)
  );

export const useRecordFollowUp = (screeningId: string) =>
  useChange((body: FollowUpInput) =>
    mentalHealthApi.followUp(screeningId, body)
  );
