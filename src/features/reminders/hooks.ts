"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { remindersApi } from "./api";
import type { ActionInput, ReminderTaskInput } from "./types";

const KEY = ["reminders"] as const;

export const useReminders = (pregnancyId: string) =>
  useQuery({
    queryKey: [...KEY, pregnancyId],
    queryFn: () => remindersApi.list(pregnancyId),
    retry: false,
  });

/** A recorded action changes the reminder, the patient lists' care-activity counts and the tasks that came from it. */
function useChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
      void qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export const useRecordAction = (pregnancyId: string) =>
  useChange((v: { code: string; body: ActionInput }) =>
    remindersApi.record(pregnancyId, v.code, v.body)
  );

export const useReminderTask = (pregnancyId: string) =>
  useChange((v: { code: string; body: ReminderTaskInput }) =>
    remindersApi.makeTask(pregnancyId, v.code, v.body)
  );
