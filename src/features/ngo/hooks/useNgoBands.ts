"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ngoRepository } from "../repositories/ngoRepository";
import type { LendInput } from "../types";
import { dashboardQuery } from "./useNGODashboard";

export const useNgoBands = () =>
  useQuery({
    queryKey: ["ngo", "bands"],
    queryFn: () => ngoRepository.listBands(),
  });

export const useNgoApplications = () =>
  useQuery({
    queryKey: ["ngo", "applications"],
    queryFn: () => ngoRepository.listApplications(),
  });

export const useNgoBandSummary = () =>
  useQuery({ ...dashboardQuery, select: (d) => d.bands });

/** One band with its event log, for the drawer. */
export const useNgoBand = (id: string) =>
  useQuery({
    queryKey: ["ngo", "bands", id],
    queryFn: () => ngoRepository.getBand(id),
  });

export function useDecideApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      v:
        | { id: string; action: "approve"; note?: string }
        | { id: string; action: "reject"; note: string }
    ) =>
      v.action === "approve"
        ? ngoRepository.approveApplication(v.id, v.note)
        : ngoRepository.rejectApplication(v.id, v.note),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}

export function useAllocateBand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (applicationId: string) =>
      ngoRepository.allocateBand(applicationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}

export function useAddBands() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { batch: string; quantity: number }) =>
      ngoRepository.addBands(v.batch, v.quantity),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}

export type BandAction =
  | { kind: "recall"; id: string; reason: string }
  | { kind: "returned"; id: string }
  | { kind: "restock"; id: string }
  | { kind: "retire"; id: string; reason: string }
  | { kind: "lend"; id: string; lend: LendInput };

/** One mutation for every band lifecycle action, so the UI has one error/pending state. */
export function useBandAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: BandAction) => {
      switch (a.kind) {
        case "recall":
          return ngoRepository.requestRecall(a.id, a.reason);
        case "returned":
          return ngoRepository.markReturned(a.id);
        case "restock":
          return ngoRepository.restock(a.id);
        case "lend":
          return ngoRepository.lend(a.id, a.lend);
        case "retire":
          return ngoRepository.retire(a.id, a.reason);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}

/** Approved hospitals a band can be lent to; only asked for while the lend form is open. */
export const useLendableHospitals = (search: string, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "lendable-hospitals", search],
    queryFn: () => ngoRepository.listLendableHospitals(search),
    enabled,
  });
