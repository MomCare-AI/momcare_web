"use client";

import { useQuery } from "@tanstack/react-query";

import { listAdminAreas } from "./api";

const DAY = 24 * 60 * 60 * 1000;

/** Reference data changes rarely, so a day in the cache is plenty. */
export function useProvinces(country: string) {
  return useQuery({
    queryKey: ["geo", "areas", country, 1],
    queryFn: () => listAdminAreas(country, 1),
    enabled: country.length === 2,
    staleTime: DAY,
  });
}

export function useDistricts(country: string, province: number | null) {
  return useQuery({
    queryKey: ["geo", "areas", country, 2, province],
    queryFn: () => listAdminAreas(country, 2, province ?? undefined),
    enabled: country.length === 2 && province !== null,
    staleTime: DAY,
  });
}
