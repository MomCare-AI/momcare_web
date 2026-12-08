"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { communityReferralsApi } from "./api";
import type { OutcomeInput, ReferralFilters } from "./types";

const KEY = ["community-referrals"] as const;

export const useReferrals = (f: ReferralFilters) =>
  useQuery({
    queryKey: [...KEY, "list", f.status ?? "", f.urgency ?? "", f.page ?? 1],
    queryFn: () => communityReferralsApi.list(f),
    retry: false,
  });

/** Opened from a link with an id, or not at all (the onboarding form passes null when there is none). */
export const useReferral = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => communityReferralsApi.detail(id as string),
    enabled: Boolean(id),
    retry: false,
  });

/** Acknowledging or answering moves the referral on, and the dashboard's pending count with it. */
function useChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export const useAcknowledge = (id: string) =>
  useChange(() => communityReferralsApi.acknowledge(id));

export const useRecordOutcome = (id: string) =>
  useChange((body: OutcomeInput) => communityReferralsApi.outcome(id, body));
