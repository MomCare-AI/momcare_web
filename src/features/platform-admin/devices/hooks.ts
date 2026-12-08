"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { devicesApi, type ActiveFilter } from "./api";
import type { DeviceModelInput, ValidationInput } from "./types";

const KEY = ["platform", "device-models"] as const;

export const useDeviceModels = (params: {
  is_active: ActiveFilter;
  search: string;
  page: number;
}) =>
  useQuery({
    queryKey: [...KEY, "list", params],
    queryFn: () => devicesApi.list(params),
    placeholderData: keepPreviousData,
  });

export const useDeviceModel = (id: string) =>
  useQuery({
    queryKey: [...KEY, "one", id],
    queryFn: () => devicesApi.get(id),
    retry: false,
  });

export const useValidations = (id: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "validations", id, page],
    queryFn: () => devicesApi.validations(id, page),
    placeholderData: keepPreviousData,
  });

/** `firmware` "" pools every version. */
export const useCalibrationReport = (id: string, firmware: string) =>
  useQuery({
    queryKey: [...KEY, "report", id, firmware],
    queryFn: () => devicesApi.report(id, firmware),
    // Keep the firmware picker on screen while another version loads.
    placeholderData: keepPreviousData,
    retry: false,
  });

export function useSaveDeviceModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: string; input: Partial<DeviceModelInput> }) =>
      v.id
        ? devicesApi.update(v.id, v.input)
        : devicesApi.create(v.input as DeviceModelInput),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteDeviceModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => devicesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useValidate(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ValidationInput) => devicesApi.validate(id, input),
    // The model's own "validated / approved" flags change with it.
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useRevoke(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { validationId: string; reason: string }) =>
      devicesApi.revoke(id, v.validationId, v.reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
