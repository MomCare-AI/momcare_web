"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { documentPrefillApi } from "./api";
import type { PrefillPurpose } from "./types";

export const useStartPrefill = () =>
  useMutation({
    mutationFn: ({ file, purpose }: { file: File; purpose: PrefillPurpose }) =>
      documentPrefillApi.start(file, purpose),
  });

/** The job, read again as often as the server asks until it is finished. */
export const usePrefillExtraction = (id: string | null) =>
  useQuery({
    queryKey: ["document-prefill", id],
    queryFn: () => documentPrefillApi.get(id as string),
    enabled: Boolean(id),
    retry: false,
    refetchInterval: (query) => query.state.data?.poll_after_ms ?? false,
  });
