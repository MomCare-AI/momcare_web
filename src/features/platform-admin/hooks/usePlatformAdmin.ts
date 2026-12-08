"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { platformAdminRepository as repo } from "../repositories/platformAdminRepository";
import type {
  AccountAction,
  AccountFilters,
  ActivityFilters,
  ApplicationFilters,
  DirectoryFilters,
  HospitalAction,
  NgoAction,
  OrgType,
} from "../types";

const KEY = ["platform"] as const;

const detailKey = (type: OrgType, id: string) => [...KEY, type, id] as const;

/**
 * Lists keep showing the previous result while a new filter loads, so
 * switching a tab or typing in the search box never flashes the page back to
 * a skeleton; `isPlaceholderData` lets the screen dim the old rows instead.
 */
export const useApplications = (filters: ApplicationFilters) =>
  useQuery({
    queryKey: [...KEY, "applications", filters],
    queryFn: () => repo.listApplications(filters),
    placeholderData: keepPreviousData,
  });

export const useOrganizations = (filters: DirectoryFilters) =>
  useQuery({
    queryKey: [...KEY, "organizations", filters],
    queryFn: () => repo.listOrganizations(filters),
    placeholderData: keepPreviousData,
  });

export const useOverview = () =>
  useQuery({
    queryKey: [...KEY, "overview"],
    queryFn: () => repo.getOverview(),
  });

export const useActivity = (filters: ActivityFilters) =>
  useQuery({
    queryKey: [...KEY, "activity", filters],
    queryFn: () => repo.listActivity(filters),
    placeholderData: keepPreviousData,
  });

export const usePendingCount = () =>
  useQuery({
    queryKey: [...KEY, "pending-count"],
    queryFn: () => repo.pendingCount(),
  });

/** How many deactivation requests are waiting (the sidebar badge). */
export const usePendingDeactivations = () =>
  useQuery({
    queryKey: [...KEY, "pending-deactivations"],
    queryFn: async () =>
      (await repo.listDeactivationRequests("pending", 1)).count,
  });

export const useHospital = (id: string) =>
  useQuery({
    queryKey: detailKey("hospital", id),
    queryFn: () => repo.getHospital(id),
    retry: false,
  });

export const useNgo = (id: string) =>
  useQuery({
    queryKey: detailKey("ngo", id),
    queryFn: () => repo.getNgo(id),
    retry: false,
  });

/**
 * Warm the cache for a review page the moment someone points at its row, so
 * the page is already there when they click.
 */
export function usePrefetchApplication() {
  const qc = useQueryClient();
  return (type: OrgType, id: string) => {
    if (type === "hospital") {
      return qc.prefetchQuery({
        queryKey: detailKey("hospital", id),
        queryFn: () => repo.getHospital(id),
        staleTime: 30_000,
      });
    }
    return qc.prefetchQuery({
      queryKey: detailKey("ngo", id),
      queryFn: () => repo.getNgo(id),
      staleTime: 30_000,
    });
  };
}

/**
 * After a decision the server sends the refreshed review page: put it straight
 * into the page's cache so the screen updates at once, then refresh everything
 * else (lists, counts, activity) in the background.
 */
function afterDecision(
  qc: QueryClient,
  type: OrgType,
  id: string,
  next: unknown
) {
  qc.setQueryData(detailKey(type, id), next);
  return qc.invalidateQueries({
    queryKey: KEY,
    // The detail we just wrote is already current.
    predicate: (q) => q.queryKey.join("/") !== detailKey(type, id).join("/"),
  });
}

/** The review page without the decision outcome the server sends beside it. */
function withoutOutcome(out: object) {
  const page: Record<string, unknown> = { ...out };
  delete page.decision;
  delete page.email_sent;
  delete page.email_status;
  return page;
}

export function useDecideHospital(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { action: HospitalAction; note: string }) =>
      repo.decideHospital(id, v.action, v.note),
    onSuccess: (out) => afterDecision(qc, "hospital", id, withoutOutcome(out)),
  });
}

export function useDecideNgo(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { action: NgoAction; note: string }) =>
      repo.decideNgo(id, v.action, v.note),
    onSuccess: (out) => afterDecision(qc, "ngo", id, withoutOutcome(out)),
  });
}

export function useDecideNgoDocument(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      documentId: string;
      decision: "verified" | "rejected";
      reason: string;
    }) => repo.decideNgoDocument(id, v.documentId, v.decision, v.reason),
    onSuccess: (out) => afterDecision(qc, "ngo", id, out.application),
  });
}

export function useRequestNgoInfo(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (message: string) => repo.requestNgoInfo(id, message),
    onSuccess: (out) => afterDecision(qc, "ngo", id, out.application),
  });
}

export const useDeactivationRequests = (
  status: "" | "pending" | "approved" | "dismissed",
  page: number
) =>
  useQuery({
    queryKey: [...KEY, "deactivation-requests", status, page],
    queryFn: () => repo.listDeactivationRequests(status, page),
    placeholderData: keepPreviousData,
  });

export function useDecideDeactivation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: string;
      decision: "approve" | "dismiss";
      note: string;
    }) => repo.decideDeactivation(v.id, v.decision, v.note),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useAccounts = (filters: AccountFilters) =>
  useQuery({
    queryKey: [...KEY, "accounts", filters],
    queryFn: () => repo.listAccounts(filters),
    placeholderData: keepPreviousData,
  });

export const useAccount = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "account", id],
    queryFn: () => repo.getAccount(id as string),
    enabled: id !== null,
  });

export function useAccountAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; action: AccountAction; reason: string }) =>
      repo.accountAction(v.id, v.action, v.reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useSystemHealth = () =>
  useQuery({
    queryKey: [...KEY, "system-health"],
    queryFn: () => repo.getSystemHealth(),
    refetchInterval: 30_000,
  });

export const usePlatformSettings = () =>
  useQuery({
    queryKey: [...KEY, "settings"],
    queryFn: () => repo.getSettings(),
  });
