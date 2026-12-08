"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { suppliesRepository as repo } from "./repository";
import type { MovementInput, SupplyFilters, SupplyInput } from "./types";

export const useSupplies = (f: SupplyFilters) =>
  useQuery({
    queryKey: ["ngo", "supplies", f],
    queryFn: () => repo.list(f),
  });

export const useMovements = (id: string | null) =>
  useQuery({
    queryKey: ["ngo", "supply-movements", id],
    queryFn: () => repo.movements(id as string),
    enabled: id !== null,
  });

/** Stock figures feed the dashboard's tasks (low stock), so refresh everything NGO-side. */
function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["ngo"] });
}

export function useSupplyMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: SupplyInput) => repo.create(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<SupplyInput> }) =>
        repo.update(v.id, v.input),
      onSuccess: refresh,
    }),
    retire: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.retire(v.id, v.reason),
      onSuccess: refresh,
    }),
    record: useMutation({
      mutationFn: (v: { id: string; movement: MovementInput }) =>
        repo.record(v.id, v.movement),
      onSuccess: refresh,
    }),
  };
}
