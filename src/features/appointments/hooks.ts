"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { appointmentsApi } from "./api";
import type {
  AppointmentFilters,
  SlotFilters,
  SlotInput,
  WeeklyScheduleInput,
} from "./types";

const KEY = ["appointments"] as const;

/** `steady` keeps the last answer on screen while the next one loads, so a schedule does not jump away. */
export const useAppointments = (
  f: AppointmentFilters,
  enabled = true,
  steady = false
) =>
  useQuery({
    queryKey: [...KEY, "list", f],
    queryFn: () => appointmentsApi.list(f),
    enabled,
    retry: false,
    placeholderData: steady ? keepPreviousData : undefined,
  });

export const useTodaysAppointments = (mine: boolean, page = 1) =>
  useQuery({
    queryKey: [...KEY, "today", mine, page],
    queryFn: () => appointmentsApi.today(mine, page),
    retry: false,
  });

export const useSlots = (f: SlotFilters, enabled = true, steady = false) =>
  useQuery({
    queryKey: [...KEY, "slots", f],
    queryFn: () => appointmentsApi.slots(f),
    enabled,
    retry: false,
    placeholderData: steady ? keepPreviousData : undefined,
  });

/** Anything that changes a booking changes the calendar, the slots, and a patient's care activities. */
function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export const useBook = () =>
  useChange((v: Parameters<typeof appointmentsApi.book>[0]) =>
    appointmentsApi.book(v)
  );
export const useCancel = () =>
  useChange((v: { id: string; reason: string }) =>
    appointmentsApi.cancel(v.id, v.reason)
  );
export const useReschedule = () =>
  useChange(
    (v: {
      id: string;
      slot: string;
      reason: string;
      videoTermsAcknowledged: boolean;
    }) =>
      appointmentsApi.reschedule(
        v.id,
        v.slot,
        v.reason,
        v.videoTermsAcknowledged
      )
  );
export const useNoShow = () =>
  useChange((id: string) => appointmentsApi.noShow(id));
export const useComplete = () =>
  useChange((id: string) => appointmentsApi.complete(id));
export const useStaffNotes = () =>
  useChange((v: { id: string; notes: string }) =>
    appointmentsApi.notes(v.id, v.notes)
  );
export const useCreateSlot = () =>
  useChange((s: SlotInput) => appointmentsApi.createSlot(s));
/** Counts what a weekly pattern would open; saves nothing, so nothing is refreshed. */
export const usePreviewWeeklySchedule = () =>
  useMutation({
    mutationFn: (s: WeeklyScheduleInput) =>
      appointmentsApi.openWeeklySchedule(s, true),
  });
export const useOpenWeeklySchedule = () =>
  useChange((s: WeeklyScheduleInput) =>
    appointmentsApi.openWeeklySchedule(s, false)
  );
export const useUpdateSlot = () =>
  useChange((v: { id: string; changes: Partial<SlotInput> }) =>
    appointmentsApi.updateSlot(v.id, v.changes)
  );
export const useWithdrawSlot = () =>
  useChange((id: string) => appointmentsApi.withdrawSlot(id));
