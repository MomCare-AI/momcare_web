"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { transfersApi } from "./api";
import type { RequestInput, TransferStatus } from "./types";

const KEY = ["transfers"] as const;

export const useTransfers = (
  direction: "incoming" | "outgoing",
  status: TransferStatus | "",
  page: number,
  enabled = true
) =>
  useQuery({
    queryKey: [...KEY, "list", direction, status, page],
    queryFn: () => transfersApi.list(direction, status, page),
    enabled,
    retry: false,
  });

export const useTransfer = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "one", id],
    queryFn: () => transfersApi.get(id as string),
    enabled: !!id,
    retry: false,
  });

export const useHospitalDirectory = (search: string) =>
  useQuery({
    queryKey: [...KEY, "directory", search],
    queryFn: () => transfersApi.hospitals(search),
    retry: false,
  });

export const useTransferred = (search: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "transferred", search, page],
    queryFn: () => transfersApi.transferred(search, page),
    retry: false,
  });

export const useTransferredOne = (id: string) =>
  useQuery({
    queryKey: [...KEY, "transferred-one", id],
    queryFn: () => transfersApi.transferredOne(id),
    retry: false,
  });

export const useSnapshotReadings = (id: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "readings", id, page],
    queryFn: () => transfersApi.readings(id, page),
    retry: false,
  });

/** A decision changes both lists, and a completed one moves a whole patient out of or into the hospital.
 *  Settled, not success: a refused accept (409) is still recorded on the transfer, and a decision
 *  that lost to another must show the transfer as it now is (review batch 43). */
function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export const useRequestTransfer = () =>
  useChange((b: RequestInput) => transfersApi.request(b));
export const useAcceptTransfer = () =>
  useChange((v: { id: string; location: string; mrn: string }) =>
    transfersApi.accept(v.id, v)
  );
export const useDeclineTransfer = () =>
  useChange((v: { id: string; reason: string }) =>
    transfersApi.decline(v.id, v.reason)
  );
export const useCancelTransfer = () =>
  useChange((v: { id: string; reason: string }) =>
    transfersApi.cancel(v.id, v.reason)
  );
