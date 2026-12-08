"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { screeningsRepository as repo } from "./repository";
import type { ScreeningEntry, ScreeningFilters } from "./types";

export const useCampScreenings = (camp: string, f: ScreeningFilters) =>
  useQuery({
    queryKey: ["ngo", "camp-screenings", camp, f],
    queryFn: () => repo.list(camp, f),
  });

export const useCampSummary = (camp: string) =>
  useQuery({
    queryKey: ["ngo", "camp-screenings", camp, "summary"],
    queryFn: () => repo.summary(camp),
  });

export function useRecordScreening(camp: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (e: ScreeningEntry) => repo.record(camp, e),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}
