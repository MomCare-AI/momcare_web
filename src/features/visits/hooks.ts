"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { alertKeys } from "@/features/alerts/hooks/useAlerts";
import { monitoringKeys } from "@/features/monitoring/hooks/useMonitoring";

import { visitsApi } from "./api";
import type { VisitCorrection, VisitInput } from "./types";

const KEY = ["visits"] as const;

export const useVisits = (pregnancyId: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "list", pregnancyId, page],
    queryFn: () => visitsApi.list(pregnancyId, page),
    retry: false,
  });

export const useAncSchedule = (pregnancyId: string) =>
  useQuery({
    queryKey: [...KEY, "schedule", pregnancyId],
    queryFn: () => visitsApi.schedule(pregnancyId),
    retry: false,
  });

export const useWeightGain = (pregnancyId: string) =>
  useQuery({
    queryKey: [...KEY, "weight", pregnancyId],
    queryFn: () => visitsApi.weightGain(pregnancyId),
    retry: false,
  });

/**
 * A visit's vitals are saved as a reading and scored like any other, so a new
 * visit changes the risk, the alerts, the readings and the care activities too.
 */
function useChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
      void qc.invalidateQueries({ queryKey: monitoringKeys.all });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
      void qc.invalidateQueries({ queryKey: ["appointments"] });
    },
  });
}

export const useRecordVisit = (pregnancyId: string) =>
  useChange((body: VisitInput) => visitsApi.record(pregnancyId, body));

export const useCorrectVisit = () =>
  useChange((v: { id: string; changes: VisitCorrection }) =>
    visitsApi.correct(v.id, v.changes)
  );
