"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { portalKeys } from "@/features/portal/hooks/usePortalData";

import { hospitalAccountApi } from "./api";

const KEY = ["hospital-account"] as const;

export const useLicence = () =>
  useQuery({
    queryKey: [...KEY, "licence"],
    queryFn: hospitalAccountApi.licence,
    retry: false,
  });

export function useUploadLicence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => hospitalAccountApi.uploadLicence(file),
    onSuccess: (scan) => {
      qc.setQueryData([...KEY, "licence"], scan);
      // The hospital's own record also says whether a scan is on file.
      void qc.invalidateQueries({ queryKey: portalKeys.organization });
    },
  });
}

export const useClosure = () =>
  useQuery({
    queryKey: [...KEY, "closure"],
    queryFn: hospitalAccountApi.closure,
    retry: false,
  });

export function useRequestClosure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => hospitalAccountApi.requestClosure(reason),
    onSuccess: (request) => {
      qc.setQueryData([...KEY, "closure"], request);
    },
  });
}
