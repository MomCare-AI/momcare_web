"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { emergenciesRepository as repo, type ActionBody } from "./repository";
import type { CaseAction, CaseView } from "./types";

/**
 * A request waiting for an answer is the most urgent thing the portal shows,
 * and there is no push channel, so the open lists refresh themselves.
 */
const LIVE_MS = 15_000;

export const useCases = (view: CaseView, openOnly: boolean) =>
  useQuery({
    queryKey: ["ngo", "emergencies", "list", view, openOnly],
    queryFn: () => repo.list(view, openOnly),
    refetchInterval: LIVE_MS,
  });

export const useIncomingCount = () =>
  useQuery({
    queryKey: ["ngo", "emergencies", "incoming-count"],
    queryFn: repo.incomingCount,
    refetchInterval: LIVE_MS,
  });

export const useCase = (id: string) =>
  useQuery({
    queryKey: ["ngo", "emergencies", "case", id],
    queryFn: () => repo.get(id),
    refetchInterval: LIVE_MS,
  });

export const useTrack = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "emergencies", "track", id],
    queryFn: () => repo.track(id),
    enabled,
    refetchInterval: LIVE_MS,
  });

export const useHospitals = (search: string, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "hospitals", search],
    queryFn: () => repo.hospitals(search),
    enabled,
  });

export const useCaseNotes = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "emergencies", "notes", id],
    queryFn: () => repo.notes(id),
    enabled,
  });

export function useCaseAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; action: CaseAction; body?: ActionBody }) =>
      repo.act(v.id, v.action, v.body),
    // Settled, not success (review batch 43): a 409 (another NGO accepted
    // first, she cancelled) changes the case too, and must show it.
    onSettled: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}

export function useAddCaseNote(caseId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => repo.addNote(caseId, body),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: ["ngo", "emergencies", "notes", caseId],
      }),
  });
}
