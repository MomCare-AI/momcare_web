"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fleetRepository as repo } from "./repository";
import type { AmbulanceInput, CrewInput } from "./types";

export const useAmbulances = () =>
  useQuery({ queryKey: ["ngo", "ambulances"], queryFn: repo.listAmbulances });

export const useCrew = () =>
  useQuery({ queryKey: ["ngo", "crew"], queryFn: repo.listCrew });

function useRefresh() {
  const qc = useQueryClient();
  // An ambulance carries its crew, and both feed the dispatch picker.
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["ngo", "ambulances"] }),
      qc.invalidateQueries({ queryKey: ["ngo", "crew"] }),
    ]);
}

export function useAmbulanceMutations() {
  const refresh = useRefresh();
  return {
    add: useMutation({
      mutationFn: (i: AmbulanceInput) => repo.addAmbulance(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<AmbulanceInput> }) =>
        repo.updateAmbulance(v.id, v.input),
      onSuccess: refresh,
    }),
    deactivate: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.deactivateAmbulance(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}

export function useCrewMutations() {
  const refresh = useRefresh();
  return {
    add: useMutation({
      mutationFn: (i: CrewInput) => repo.addCrew(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<CrewInput> }) =>
        repo.updateCrew(v.id, v.input),
      onSuccess: refresh,
    }),
    deactivate: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.deactivateCrew(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}
