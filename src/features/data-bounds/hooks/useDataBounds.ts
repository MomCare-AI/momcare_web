"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getBoundHistory, getBounds, saveBounds } from "../api";
import type { BoundInput, BoundScope } from "../types";

const key = (scope: BoundScope) =>
  ["data-bounds", scope.level, "id" in scope ? scope.id : "hospital"] as const;

export function useDataBounds(scope: BoundScope) {
  return useQuery({
    queryKey: [...key(scope), "now"],
    queryFn: () => getBounds(scope),
  });
}

export function useBoundHistory(scope: BoundScope) {
  return useQuery({
    queryKey: [...key(scope), "history"],
    queryFn: () => getBoundHistory(scope),
  });
}

export function useSaveBounds(scope: BoundScope) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { bounds: BoundInput[]; reason: string }) =>
      saveBounds(scope, v.bounds, v.reason),
    // A wider level's change alters every narrower level's effective ranges.
    onSuccess: () => qc.invalidateQueries({ queryKey: ["data-bounds"] }),
  });
}
