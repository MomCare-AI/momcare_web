"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { closuresApi } from "./api";
import type { ClosureStatus } from "./types";

const KEY = ["platform", "account-closures"] as const;

export const useClosures = (status: "" | ClosureStatus, page: number) =>
  useQuery({
    queryKey: [...KEY, status, page],
    queryFn: () => closuresApi.list(status, page),
    placeholderData: keepPreviousData,
  });

export function useDecideClosure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: string;
      decision: "complete" | "reject";
      text: string;
    }) =>
      v.decision === "complete"
        ? closuresApi.complete(v.id, v.text)
        : closuresApi.reject(v.id, v.text),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
