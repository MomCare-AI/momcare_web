"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { notificationsApi } from "./api";
import type { NotificationFilters } from "./types";

const KEY = ["notifications"] as const;

export const useNotifications = (f: NotificationFilters) =>
  useQuery({
    queryKey: [...KEY, "list", f],
    queryFn: () => notificationsApi.list(f),
    retry: false,
  });

/** Polled once a minute while the tab is open; a failure just leaves the badge as it was. */
export const useUnreadNotifications = () =>
  useQuery({
    queryKey: [...KEY, "unread"],
    queryFn: notificationsApi.unreadCount,
    refetchInterval: 60_000,
    retry: false,
    select: (d) => d.unread_count,
  });

function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useMarkRead = () =>
  useChange((id: string) => notificationsApi.markRead(id));
export const useMarkAllRead = () =>
  useChange((_: void) => notificationsApi.markAllRead());

export const useNotificationPrefs = () =>
  useQuery({
    queryKey: [...KEY, "prefs"],
    queryFn: notificationsApi.preferences,
    retry: false,
  });

export function useSetNotificationPrefs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email_non_critical: boolean }) =>
      notificationsApi.setPreferences(input),
    onSuccess: (prefs) => qc.setQueryData([...KEY, "prefs"], prefs),
  });
}
