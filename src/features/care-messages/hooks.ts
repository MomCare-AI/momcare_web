"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { careMessagesApi } from "./api";
import type { InboxFilters } from "./types";

const KEY = ["care-messages"] as const;

export const useInbox = (f: InboxFilters) =>
  useQuery({
    queryKey: [...KEY, "inbox", f.status, f.location, f.page],
    queryFn: () => careMessagesApi.inbox(f),
    retry: false,
  });

/** Her conversation, newest page first; older pages are fetched on request. */
export const useThread = (patientId: string) =>
  useInfiniteQuery({
    queryKey: [...KEY, "thread", patientId],
    queryFn: ({ pageParam }) => careMessagesApi.thread(patientId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) =>
      last.page < last.total_pages ? last.page + 1 : undefined,
    retry: false,
  });

/**
 * A reply or a "handled" changes the thread, the inbox, the dashboard counts (and so the sidebar
 * badge), the message task in the task inbox and the notification feed.
 */
function useMessageChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients", "dashboard-kpis"] });
      void qc.invalidateQueries({ queryKey: ["tasks"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export const useReply = (patientId: string) =>
  useMessageChange((text: string) => careMessagesApi.reply(patientId, text));

export const useMarkHandled = (patientId: string) =>
  useMessageChange((note: string) => careMessagesApi.handled(patientId, note));
