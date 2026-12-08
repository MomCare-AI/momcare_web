"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/core/api/request";

import { companionApi } from "./api";

const KEY = ["companion"] as const;

export const useMovements = (pregnancyId: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "movements", pregnancyId, page],
    queryFn: () => companionApi.movements(pregnancyId, page),
    retry: false,
  });

export const useContractions = (pregnancyId: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "contractions", pregnancyId, page],
    queryFn: () => companionApi.contractions(pregnancyId, page),
    retry: false,
  });

/** "She has not written one yet" is an answer, not a failure: it comes back as `null`. */
export const useBirthPlan = (pregnancyId: string) =>
  useQuery({
    queryKey: [...KEY, "plan", pregnancyId],
    queryFn: async () => {
      try {
        return await companionApi.plan(pregnancyId);
      } catch (e) {
        if (
          e instanceof ApiError &&
          e.status === 404 &&
          e.code === "no_birth_plan"
        )
          return null;
        throw e;
      }
    },
    retry: false,
  });

export function useReviewPlan(pregnancyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { note?: string }) =>
      companionApi.review(pregnancyId, body),
    onSuccess: (plan) => qc.setQueryData([...KEY, "plan", pregnancyId], plan),
  });
}
