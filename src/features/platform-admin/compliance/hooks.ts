"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { complianceApi } from "./api";

const KEY = ["platform", "compliance"] as const;

export const useConsentCounts = (organization: string) =>
  useQuery({
    queryKey: [...KEY, "consents", organization],
    queryFn: () => complianceApi.consents(organization),
    retry: false,
  });

export const useRetention = () =>
  useQuery({
    queryKey: [...KEY, "retention"],
    queryFn: complianceApi.retention,
  });

export function useSetRetention() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; value: number | null; reason: string }) =>
      complianceApi.setRetention(v.key, v.value, v.reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
