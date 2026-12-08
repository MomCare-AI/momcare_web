"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { accountClosuresApi } from "./api";
import type { ClosureDecision, ClosureFilters } from "./types";

const KEY = ["account-closures"] as const;

export const useAccountClosures = (f: ClosureFilters) =>
  useQuery({
    queryKey: [...KEY, f.status, f.page],
    queryFn: () => accountClosuresApi.list(f),
    placeholderData: keepPreviousData,
    retry: false,
  });

export function useDecideClosure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: ClosureDecision; text: string }) =>
      v.decision === "complete"
        ? accountClosuresApi.complete(v.id, v.text)
        : accountClosuresApi.reject(v.id, v.text),
    // Also after a refusal: "already decided" means the list on screen is behind.
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
