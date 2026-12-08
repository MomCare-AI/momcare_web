"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { deskApi } from "./api";
import type { DeskFilters, TicketStatus } from "./types";

const KEY = ["platform", "support"] as const;

export const useDeskTickets = (filters: DeskFilters) =>
  useQuery({
    queryKey: [...KEY, "list", filters],
    queryFn: () => deskApi.list(filters),
    placeholderData: keepPreviousData,
  });

export const useDeskTicket = (id: string) =>
  useQuery({
    queryKey: [...KEY, "one", id],
    queryFn: () => deskApi.get(id),
    retry: false,
  });

/** Unread notifications about requests (the sidebar badge). */
export const useSupportUnread = () =>
  useQuery({
    queryKey: [...KEY, "unread"],
    queryFn: async () => (await deskApi.unreadCount()).unread_count,
  });

export const useSupportNotifications = () =>
  useQuery({
    queryKey: [...KEY, "notifications"],
    queryFn: () => deskApi.notifications(true, 1),
  });

export function useDeskActions(id: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    assign: useMutation({
      mutationFn: (assignedTo: string | null) => deskApi.assign(id, assignedTo),
      onSuccess: refresh,
    }),
    reply: useMutation({
      mutationFn: (v: { body: string; status?: TicketStatus }) =>
        deskApi.reply(id, v.body, v.status),
      onSuccess: refresh,
    }),
    note: useMutation({
      mutationFn: (body: string) => deskApi.note(id, body),
      onSuccess: refresh,
    }),
    setStatus: useMutation({
      mutationFn: (v: { status: TicketStatus; note: string }) =>
        deskApi.setStatus(id, v.status, v.note),
      onSuccess: refresh,
    }),
    redact: useMutation({
      mutationFn: (v: { reason: string; messageId?: string }) =>
        deskApi.redact(id, v.reason, v.messageId),
      onSuccess: refresh,
    }),
  };
}

export function useMarkNotifications() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    one: useMutation({
      mutationFn: (id: string) => deskApi.markRead(id),
      onSuccess: refresh,
    }),
    all: useMutation({
      mutationFn: () => deskApi.markAllRead(),
      onSuccess: refresh,
    }),
  };
}
