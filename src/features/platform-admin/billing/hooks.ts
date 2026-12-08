"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { billingApi } from "./api";
import type { InvoiceFilters, PlanInput, SubscriptionInput } from "./types";

const KEY = ["platform", "billing"] as const;

export const usePlans = (active: "" | "true" | "false", page = 1) =>
  useQuery({
    queryKey: [...KEY, "plans", active, page],
    queryFn: () => billingApi.plans(active, page),
    placeholderData: keepPreviousData,
  });

export function useSavePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id?: string;
      input: PlanInput;
      patch?: Partial<PlanInput>;
    }) =>
      v.id
        ? billingApi.updatePlan(v.id, v.patch ?? v.input)
        : billingApi.createPlan(v.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useHospitalBilling = (id: string) =>
  useQuery({
    queryKey: [...KEY, "hospital", id],
    queryFn: () => billingApi.hospital(id),
    retry: false,
  });

export function useSetSubscription(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubscriptionInput) =>
      billingApi.setSubscription(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useUsage = (month: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "usage", month, page],
    queryFn: () => billingApi.usage(month, page),
    placeholderData: keepPreviousData,
    retry: false,
  });

export const useInvoices = (filters: InvoiceFilters) =>
  useQuery({
    queryKey: [...KEY, "invoices", filters],
    queryFn: () => billingApi.invoices(filters),
    placeholderData: keepPreviousData,
  });

export const useInvoice = (id: string) =>
  useQuery({
    queryKey: [...KEY, "invoice", id],
    queryFn: () => billingApi.invoice(id),
    retry: false,
  });

export function useDraftInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { organization: string; month: string }) =>
      billingApi.draftInvoice(v.organization, v.month),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useInvoiceActions(id: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    issue: useMutation({
      mutationFn: (dueOn: string) => billingApi.issue(id, dueOn),
      onSuccess: refresh,
    }),
    markPaid: useMutation({
      mutationFn: (v: { reference: string; paidAt?: string }) =>
        billingApi.markPaid(id, v.reference, v.paidAt),
      onSuccess: refresh,
    }),
    void: useMutation({
      mutationFn: (reason: string) => billingApi.void(id, reason),
      onSuccess: refresh,
    }),
  };
}
