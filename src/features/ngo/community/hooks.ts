"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { NgoApiError } from "../api";
import { communityRepository as repo } from "./repository";
import type {
  ChecklistInput,
  ConsentPurpose,
  MemberEdit,
  MemberFilters,
  ReferralInput,
  SurveyInput,
  VisitFilters,
} from "./types";

export const useCommunityMembers = (f: MemberFilters) =>
  useQuery({
    queryKey: ["ngo", "community", "members", f],
    queryFn: () => repo.listMembers(f),
  });

export const useCommunityMember = (id: string | null) =>
  useQuery({
    queryKey: ["ngo", "community", "member", id],
    queryFn: () => repo.getMember(id as string),
    enabled: id !== null,
  });

export const useHomeVisits = (f: VisitFilters) =>
  useQuery({
    queryKey: ["ngo", "community", "visits", f],
    queryFn: () => repo.listVisits(f),
  });

export const useReferrals = (status: string, urgency: string) =>
  useQuery({
    queryKey: ["ngo", "community", "referrals", status, urgency],
    queryFn: () => repo.listReferrals(status, urgency),
  });

export const useReferral = (id: string | null) =>
  useQuery({
    queryKey: ["ngo", "community", "referral", id],
    queryFn: () => repo.getReferral(id as string),
    enabled: id !== null,
  });

export const useReferralHospitals = (search: string, enabled: boolean) =>
  useQuery({
    queryKey: ["ngo", "community", "hospitals", search],
    queryFn: () => repo.referralHospitals(search),
    enabled,
  });

export const useChecklists = () =>
  useQuery({
    queryKey: ["ngo", "community", "checklists"],
    queryFn: repo.listChecklists,
  });

export const useSurveys = () =>
  useQuery({
    queryKey: ["ngo", "community", "surveys"],
    queryFn: repo.listSurveys,
  });

export const useSurveyResults = (id: string | null) =>
  useQuery({
    queryKey: ["ngo", "community", "survey-results", id],
    queryFn: () => repo.surveyResults(id as string),
    enabled: id !== null,
  });

/** Registers, referrals and the tasks they open feed each other, so one refresh covers all. */
function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["ngo"] });
}

export function useMemberMutations() {
  const refresh = useRefresh();
  const qc = useQueryClient();
  return {
    update: useMutation({
      mutationFn: (v: { id: string; edit: MemberEdit; base: string }) =>
        repo.updateMember(v.id, v.edit, v.base),
      onSuccess: refresh,
      // A stale edit (409 conflict) used to stay stale: every retry sent the
      // same old timestamp (review batch 43). Reload her record so the drawer
      // holds the newer copy; the typed edit is kept to check and save again.
      onError: (err, v) => {
        // ... and when her details were removed meanwhile (batch 46): the
        // reload shows her de-identified and the edit form closes.
        if (
          err instanceof NgoApiError &&
          (err.code === "conflict" || err.code === "member_deidentified")
        )
          qc.invalidateQueries({
            queryKey: ["ngo", "community", "member", v.id],
          });
      },
    }),
    assign: useMutation({
      mutationFn: (v: { id: string; worker: string | null }) =>
        repo.assign(v.id, v.worker),
      onSuccess: refresh,
    }),
    consent: useMutation({
      mutationFn: (v: {
        id: string;
        purpose: ConsentPurpose;
        status: "granted" | "withdrawn";
        method: "verbal" | "signed" | "thumbprint";
        text_version: string;
      }) => {
        const { id, ...change } = v;
        return repo.recordConsent(id, change);
      },
      onSuccess: refresh,
    }),
  };
}

export function useReferralMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: ReferralInput) => repo.createReferral(i),
      onSuccess: refresh,
    }),
    cancel: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        repo.cancelReferral(v.id, v.reason),
      onSuccess: refresh,
    }),
  };
}

export function useChecklistMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: ChecklistInput) => repo.createChecklist(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<ChecklistInput> }) =>
        repo.updateChecklist(v.id, v.input),
      onSuccess: refresh,
    }),
    action: useMutation({
      mutationFn: (v: { id: string; action: "publish" | "retire" }) =>
        repo.checklistAction(v.id, v.action),
      onSuccess: refresh,
    }),
  };
}

export function useSurveyMutations() {
  const refresh = useRefresh();
  return {
    create: useMutation({
      mutationFn: (i: SurveyInput) => repo.createSurvey(i),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<SurveyInput> }) =>
        repo.updateSurvey(v.id, v.input),
      onSuccess: refresh,
    }),
    action: useMutation({
      mutationFn: (v: { id: string; action: "open" | "close" }) =>
        repo.surveyAction(v.id, v.action),
      onSuccess: refresh,
    }),
  };
}
