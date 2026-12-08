"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationsRepository as repo } from "./api";

/** Polled gently: the portal has no push channel, so the badge refreshes itself. */
export const useUnreadCount = () =>
  useQuery({
    queryKey: ["ngo", "notifications", "unread"],
    queryFn: repo.unreadCount,
    select: (d) => d.unread_count,
    refetchInterval: 60_000,
  });

export const useNotifications = (unreadOnly: boolean, page: number) =>
  useQuery({
    queryKey: ["ngo", "notifications", "list", unreadOnly, page],
    queryFn: () => repo.list(unreadOnly, page),
  });

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      if (id === "all") await repo.markAllRead();
      else await repo.markRead(id);
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["ngo", "notifications"] }),
  });
}
