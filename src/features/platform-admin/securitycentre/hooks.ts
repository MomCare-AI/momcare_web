"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { securityApi } from "./api";
import type { AuthEventFilters, IpRuleInput } from "./types";

const KEY = ["platform", "security"] as const;

export const useSecurityOverview = () =>
  useQuery({ queryKey: [...KEY, "overview"], queryFn: securityApi.overview });

export const useAuthEvents = (filters: AuthEventFilters) =>
  useQuery({
    queryKey: [...KEY, "events", filters],
    queryFn: () => securityApi.events(filters),
    placeholderData: keepPreviousData,
    retry: false,
  });

export const useIpRules = () =>
  useQuery({ queryKey: [...KEY, "ip-rules"], queryFn: securityApi.rules });

export function useIpRuleActions() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    add: useMutation({
      mutationFn: (input: IpRuleInput) => securityApi.addRule(input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; input: Partial<IpRuleInput> }) =>
        securityApi.updateRule(v.id, v.input),
      onSuccess: refresh,
    }),
  };
}
