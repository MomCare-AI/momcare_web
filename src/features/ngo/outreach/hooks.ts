"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { outreachRepository as repo } from "./repository";
import type {
  CampInput,
  EnrolInput,
  ProgrammeInput,
  ReportRange,
} from "./types";

export const useProgrammes = () =>
  useQuery({ queryKey: ["ngo", "programmes"], queryFn: repo.listProgrammes });

export const useBeneficiaries = (programme: string, activeOnly: boolean) =>
  useQuery({
    queryKey: ["ngo", "beneficiaries", programme, activeOnly],
    queryFn: () => repo.listBeneficiaries(programme, activeOnly),
  });

export const useCamps = () =>
  useQuery({ queryKey: ["ngo", "camps"], queryFn: repo.listCamps });

export const useCampDetail = (id: string | null) =>
  useQuery({
    queryKey: ["ngo", "camps", id],
    queryFn: () => repo.getCamp(id as string),
    enabled: id !== null,
  });

export const useReport = (r: ReportRange, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "report", r],
    queryFn: () => repo.report(r),
    enabled,
  });

export const useImpact = (r: ReportRange, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "impact", r],
    queryFn: () => repo.impact(r),
    enabled,
  });

/** Programmes, beneficiaries and camps feed each other's counts and the reports. */
function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["ngo"] });
}

export function useProgrammeMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: ProgrammeInput) => repo.createProgramme(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<ProgrammeInput> }) =>
        repo.updateProgramme(v.id, v.input),
      onSuccess: refresh,
    }),
    close: useMutation({
      mutationFn: (id: string) => repo.closeProgramme(id),
      onSuccess: refresh,
    }),
  };
}

export function useBeneficiaryMutations() {
  const refresh = useRefresh();
  return {
    enrol: useMutation({
      mutationFn: (i: EnrolInput) => repo.enrol(i),
      onSuccess: refresh,
    }),
    exit: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.exitBeneficiary(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}

export function useCampMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: CampInput) => repo.createCamp(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<CampInput> }) =>
        repo.updateCamp(v.id, v.input),
      onSuccess: refresh,
    }),
    complete: useMutation({
      mutationFn: (v: { id: string; attendance: number; note: string }) =>
        repo.completeCamp(v.id, v.attendance, v.note),
      onSuccess: refresh,
    }),
    cancel: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.cancelCamp(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}
