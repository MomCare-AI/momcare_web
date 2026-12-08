"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { monitoringKeys } from "@/features/monitoring/hooks/useMonitoring";

import { deviceInventoryApi } from "./api";
import type { SettableStatus } from "./types";

export function useSetDeviceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: SettableStatus;
      reason: string;
    }) => deviceInventoryApi.setStatus(id, status, reason),
    onSuccess: () => {
      // The stock list, and anything about the woman who was wearing it (her band, her readings page).
      void qc.invalidateQueries({ queryKey: monitoringKeys.all });
      void qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export const useDeviceCoverage = (id: string | null, months: number) =>
  useQuery({
    queryKey: ["device-inventory", "coverage", id, months],
    queryFn: () => deviceInventoryApi.coverage(id as string, months),
    enabled: Boolean(id),
    retry: false,
  });
