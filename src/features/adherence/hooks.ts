"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { adherenceApi } from "./api";
import type { ScheduleInput } from "./types";

const KEY = "adherence";

export const useTimeline = (
  pregnancyId: string,
  from?: string,
  to?: string,
  enabled = true
) =>
  useQuery({
    queryKey: [KEY, "timeline", pregnancyId, from ?? "", to ?? ""],
    queryFn: () => adherenceApi.timeline(pregnancyId, from, to),
    enabled,
    retry: false,
  });

export const useExerciseLogs = (pregnancyId: string) =>
  useQuery({
    queryKey: [KEY, "exercise", pregnancyId],
    queryFn: () => adherenceApi.exercise(pregnancyId),
    retry: false,
  });

export function useSaveSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      planId: string;
      medicationId: string;
      input: ScheduleInput;
    }) => adherenceApi.saveSchedule(v.planId, v.medicationId, v.input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: [KEY] }),
  });
}

export function useStopSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { planId: string; medicationId: string; reason: string }) =>
      adherenceApi.stopSchedule(v.planId, v.medicationId, v.reason),
    onSuccess: () => void qc.invalidateQueries({ queryKey: [KEY] }),
  });
}
