"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { hospitalEmergenciesApi } from "./api";
import type { CaseFilters, HospitalCase, RequestInput } from "./types";

const KEY = ["hospital-emergencies"] as const;

/** An open case moves on its own: the list and the open case read again every little while. */
const LIST_REFRESH_MS = 30_000;
const CASE_REFRESH_MS = 15_000;

export const useCases = (f: CaseFilters) =>
  useQuery({
    queryKey: [...KEY, "list", f.view, f.page],
    queryFn: () => hospitalEmergenciesApi.list(f),
    placeholderData: keepPreviousData,
    refetchInterval: f.view === "finished" ? false : LIST_REFRESH_MS,
    retry: false,
  });

export const useCase = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "case", id],
    queryFn: () => hospitalEmergenciesApi.detail(id as string),
    enabled: Boolean(id),
    refetchInterval: (q) => {
      const status = (q.state.data as HospitalCase | undefined)?.status;
      return status === "closed" || status === "cancelled"
        ? false
        : CASE_REFRESH_MS;
    },
    retry: false,
  });

function useCaseChange<V>(fn: (v: V) => Promise<HospitalCase>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (c) => {
      qc.setQueryData([...KEY, "case", c.id], c);
      void qc.invalidateQueries({ queryKey: [...KEY, "list"] });
    },
    // A refusal (409: the NGO or she finished the case first) also changed
    // the case: reload it rather than keep the stale status (review batch 43).
    onError: () => {
      void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}

export const useRequestAmbulance = () =>
  useCaseChange((body: RequestInput) => hospitalEmergenciesApi.request(body));
export const useCancelCase = () =>
  useCaseChange((v: { id: string; reason: string }) =>
    hospitalEmergenciesApi.cancel(v.id, v.reason)
  );
export const useCloseCase = () =>
  useCaseChange((v: { id: string; note: string }) =>
    hospitalEmergenciesApi.close(v.id, v.note)
  );

export const useCaseNotes = (caseId: string | null, page: number) =>
  useQuery({
    queryKey: [...KEY, "notes", caseId, page],
    queryFn: () => hospitalEmergenciesApi.notes(caseId as string, page),
    enabled: Boolean(caseId),
    refetchInterval: CASE_REFRESH_MS,
    retry: false,
  });

export function useAddNote(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => hospitalEmergenciesApi.addNote(caseId, body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: [...KEY, "notes", caseId] }),
  });
}
