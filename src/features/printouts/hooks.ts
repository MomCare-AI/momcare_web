"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { printoutsApi } from "./api";
import type { Printout, PrintoutKind } from "./types";
import { POLL_MS, isBuilding } from "./words";

export const useRequestPrintout = (pregnancyId: string) =>
  useMutation({
    mutationFn: (kind: PrintoutKind) => printoutsApi.request(pregnancyId, kind),
  });

/** One printout, read again every few seconds until it is built. */
export const usePrintout = (initial: Printout) =>
  useQuery({
    queryKey: ["printouts", initial.id],
    queryFn: () => printoutsApi.get(initial.id),
    initialData: initial,
    retry: false,
    refetchInterval: (query) =>
      query.state.data && isBuilding(query.state.data.status) ? POLL_MS : false,
  });
