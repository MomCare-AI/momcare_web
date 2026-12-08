"use client";

import { useQuery } from "@tanstack/react-query";

import { ngoRepository } from "../repositories/ngoRepository";

/** One request; the band counts read the same cached answer (`useNgoBandSummary`). */
export const dashboardQuery = {
  queryKey: ["ngo", "dashboard"] as const,
  queryFn: () => ngoRepository.getDashboard(),
};

export function useNGODashboard() {
  return useQuery({ ...dashboardQuery, select: (d) => d.summary });
}
