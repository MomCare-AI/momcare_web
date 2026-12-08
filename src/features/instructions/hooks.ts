"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { instructionsApi } from "./api";
import type { InstructionCategory } from "./types";

const key = (pregnancyId: string) => ["instructions", pregnancyId] as const;

export const useInstructions = (pregnancyId: string, page: number) =>
  useQuery({
    queryKey: [...key(pregnancyId), page],
    queryFn: () => instructionsApi.list(pregnancyId, page),
    retry: false,
  });

export function useWriteInstruction(pregnancyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: { category: InstructionCategory; text: string }) =>
      instructionsApi.create(pregnancyId, b),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key(pregnancyId) }),
  });
}

export function useWithdrawInstruction(pregnancyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; reason: string }) =>
      instructionsApi.withdraw(pregnancyId, v.id, v.reason),
    onSuccess: () => void qc.invalidateQueries({ queryKey: key(pregnancyId) }),
  });
}
