"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { announcementsApi } from "./api";
import type { AnnouncementInput, AnnouncementStatus } from "./types";

const KEY = ["platform", "announcements"] as const;

export const useAnnouncements = (
  status: "" | AnnouncementStatus,
  page: number
) =>
  useQuery({
    queryKey: [...KEY, "list", status, page],
    queryFn: () => announcementsApi.list(status, page),
    placeholderData: keepPreviousData,
  });

export const useAnnouncement = (id: string) =>
  useQuery({
    queryKey: [...KEY, "one", id],
    queryFn: () => announcementsApi.get(id),
    retry: false,
  });

export function useSaveAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id?: string; input: AnnouncementInput }) =>
      v.id
        ? announcementsApi.update(v.id, v.input)
        : announcementsApi.create(v.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useAnnouncementAction(id: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    publish: useMutation({
      mutationFn: () => announcementsApi.publish(id),
      onSuccess: refresh,
    }),
    withdraw: useMutation({
      mutationFn: (reason: string) => announcementsApi.withdraw(id, reason),
      onSuccess: refresh,
    }),
  };
}
