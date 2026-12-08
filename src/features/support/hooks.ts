"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supportRepository as repo } from "./repository";
import type { TicketFilters, TicketInput } from "./types";

export const useTickets = (f: TicketFilters) =>
  useQuery({
    queryKey: ["support", "tickets", f],
    queryFn: () => repo.listTickets(f),
  });

export const useTicket = (id: string | null) =>
  useQuery({
    queryKey: ["support", "ticket", id],
    queryFn: () => repo.getTicket(id as string),
    enabled: id !== null,
  });

export function useTicketMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["support"] });
  return {
    open: useMutation({
      mutationFn: (i: TicketInput) => repo.open(i),
      onSuccess: refresh,
    }),
    reply: useMutation({
      mutationFn: (v: { id: string; body: string }) => repo.reply(v.id, v.body),
      onSuccess: refresh,
    }),
    close: useMutation({
      mutationFn: (id: string) => repo.close(id),
      onSuccess: refresh,
    }),
  };
}

/** Announcements aimed at the signed-in account now, not yet dismissed. */
export const useAnnouncements = () =>
  useQuery({
    queryKey: ["support", "announcements"],
    queryFn: repo.announcements,
    // A notice is not worth a retry storm; the next page load asks again.
    retry: false,
  });

export function useDismissAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.dismiss(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["support", "announcements"] }),
  });
}
