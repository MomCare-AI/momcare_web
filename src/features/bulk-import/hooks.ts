"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { staffKeys } from "@/features/staff/hooks/useStaff";

import { bulkImportApi } from "./api";
import type { ImportJob, ImportKind } from "./types";

const KEY = ["bulk-imports"] as const;

export const useImportTemplates = () =>
  useQuery({
    queryKey: [...KEY, "templates"],
    queryFn: bulkImportApi.templates,
    retry: false,
    staleTime: 5 * 60_000,
  });

export const useImports = (page: number) =>
  useQuery({
    queryKey: [...KEY, "list", page],
    queryFn: () => bulkImportApi.list(page),
    retry: false,
  });

export const useImport = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "job", id],
    queryFn: () => bulkImportApi.get(id as string),
    enabled: Boolean(id),
    retry: false,
  });

export function useUploadImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, file }: { kind: ImportKind; file: File }) =>
      bulkImportApi.upload(kind, file),
    onSuccess: (job: ImportJob) => {
      qc.setQueryData([...KEY, "job", job.id], job);
      void qc.invalidateQueries({ queryKey: [...KEY, "list"] });
    },
  });
}

export function useRunImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => bulkImportApi.run(id),
    onSuccess: (job: ImportJob) => {
      qc.setQueryData([...KEY, "job", job.id], job);
      void qc.invalidateQueries({ queryKey: [...KEY, "list"] });
      // The people it created now exist, and the person who ran it has a notification.
      void qc.invalidateQueries({
        queryKey: job.kind === "staff" ? staffKeys.all : ["patients"],
      });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
