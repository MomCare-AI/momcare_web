"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { switchesApi } from "./api";

const KEY = ["platform", "features"] as const;

export const useFeatureCatalogue = () =>
  useQuery({ queryKey: KEY, queryFn: switchesApi.catalogue });

export const useHospitalFeatures = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "hospital", id],
    queryFn: () => switchesApi.forHospital(id as string),
    enabled: !!id,
    retry: false,
  });

export function useSetFeature(hospitalId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { key: string; enabled: boolean; reason: string }) =>
      switchesApi.set(hospitalId, v.key, v.enabled, v.reason),
    // The catalogue's "off at N hospitals" counts change too.
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
