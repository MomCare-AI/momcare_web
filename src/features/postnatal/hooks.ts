"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { alertKeys } from "@/features/alerts/hooks/useAlerts";
import { monitoringKeys } from "@/features/monitoring/hooks/useMonitoring";
import { ApiError } from "@/core/api/request";

import { postnatalApi } from "./api";
import type {
  BirthRecordInput,
  DischargeInput,
  PncVisitCorrection,
  PncVisitInput,
} from "./types";

const KEY = ["postnatal"] as const;

/** "No birth yet" is an answer, not a failure: it comes back as `null`. */
export const useBirthRecord = (pregnancyId: string) =>
  useQuery({
    queryKey: [...KEY, "birth", pregnancyId],
    queryFn: async () => {
      try {
        return await postnatalApi.birth(pregnancyId);
      } catch (e) {
        if (
          e instanceof ApiError &&
          e.status === 404 &&
          e.code === "no_birth_record"
        )
          return null;
        throw e;
      }
    },
    retry: false,
  });

export const useNewbornSigns = () =>
  useQuery({
    queryKey: [...KEY, "newborn-signs"],
    queryFn: postnatalApi.newbornSigns,
    staleTime: 60 * 60_000,
    retry: false,
  });

export const usePncSchedule = (pregnancyId: string, enabled: boolean) =>
  useQuery({
    queryKey: [...KEY, "schedule", pregnancyId],
    queryFn: () => postnatalApi.schedule(pregnancyId),
    enabled,
    retry: false,
  });

export const usePncVisits = (
  pregnancyId: string,
  page: number,
  enabled: boolean
) =>
  useQuery({
    queryKey: [...KEY, "visits", pregnancyId, page],
    queryFn: () => postnatalApi.visits(pregnancyId, page),
    enabled,
    retry: false,
  });

/**
 * A birth turns the episode postnatal and a discharge ends it, so both change what the rest of the
 * record shows (her patient row, the reminders, the visits, the care activities). A postnatal
 * visit's vitals become a reading that is scored like any other.
 */
function useChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
      void qc.invalidateQueries({ queryKey: ["visits"] });
      void qc.invalidateQueries({ queryKey: ["reminders"] });
      void qc.invalidateQueries({ queryKey: monitoringKeys.all });
      void qc.invalidateQueries({ queryKey: alertKeys.all });
    },
  });
}

export const useSaveBirth = (pregnancyId: string) =>
  useChange((body: BirthRecordInput) =>
    postnatalApi.saveBirth(pregnancyId, body)
  );

export const useRecordPncVisit = (pregnancyId: string) =>
  useChange((body: PncVisitInput) =>
    postnatalApi.recordVisit(pregnancyId, body)
  );

export const useCorrectPncVisit = () =>
  useChange((v: { id: string; changes: PncVisitCorrection }) =>
    postnatalApi.correctVisit(v.id, v.changes)
  );

export const useDischarge = (pregnancyId: string) =>
  useChange((body: DischargeInput) =>
    postnatalApi.discharge(pregnancyId, body)
  );
