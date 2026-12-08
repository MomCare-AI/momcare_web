"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { rotaRepository as repo } from "./repository";
import type {
  ShiftInput,
  TrainingFilters,
  TrainingInput,
  TrainingUpdate,
} from "./types";

export const useRota = (date: string) =>
  useQuery({
    queryKey: ["ngo", "rota", date],
    queryFn: () => repo.rota(date),
  });

export const useTraining = (filters: TrainingFilters) =>
  useQuery({
    queryKey: ["ngo", "training", filters],
    queryFn: () => repo.listTraining(filters),
  });

function useRefresh() {
  const qc = useQueryClient();
  // A shift or a certificate also changes the tasks the server opens from it.
  return () => qc.invalidateQueries({ queryKey: ["ngo"] });
}

export function useShiftMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: ShiftInput) => repo.createShift(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<ShiftInput> }) =>
        repo.updateShift(v.id, v.input),
      onSuccess: refresh,
    }),
    cancel: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.cancelShift(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}

export function useTrainingMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: TrainingInput) => repo.createTraining(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: TrainingUpdate }) =>
        repo.updateTraining(v.id, v.input),
      onSuccess: refresh,
    }),
    verify: useMutation({
      mutationFn: (id: string) => repo.verifyTraining(id),
      onSuccess: refresh,
    }),
    withdraw: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.withdrawTraining(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}
