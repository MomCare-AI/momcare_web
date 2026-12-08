"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { tasksApi } from "./api";
import type {
  HandoverChanges,
  HandoverFilters,
  HandoverInput,
  TaskChanges,
  TaskFilters,
  TaskInput,
} from "./types";

const KEY = ["tasks"] as const;
const HANDOVERS = ["handovers"] as const;

export const useTasks = (f: TaskFilters) =>
  useQuery({
    queryKey: [...KEY, "list", f],
    queryFn: () => tasksApi.list(f),
    retry: false,
  });

/** A task changes the lists, a patient's reminders (an open task is shown on its reminder) and the handover items naming it. */
function useTaskChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: HANDOVERS });
      void qc.invalidateQueries({ queryKey: ["reminders"] });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export const useCreateTask = () =>
  useTaskChange((body: TaskInput) => tasksApi.create(body));
export const useUpdateTask = () =>
  useTaskChange((v: { id: string; changes: TaskChanges }) =>
    tasksApi.update(v.id, v.changes)
  );
export const useCompleteTask = () =>
  useTaskChange((v: { id: string; note: string }) =>
    tasksApi.complete(v.id, v.note)
  );
export const useCancelTask = () =>
  useTaskChange((v: { id: string; reason: string }) =>
    tasksApi.cancel(v.id, v.reason)
  );

export const useHandovers = (f: HandoverFilters) =>
  useQuery({
    queryKey: [...HANDOVERS, "list", f],
    queryFn: () => tasksApi.handovers(f),
    retry: false,
  });

export const useHandover = (id: string | null) =>
  useQuery({
    queryKey: [...HANDOVERS, "one", id],
    queryFn: () => tasksApi.handover(id as string),
    enabled: id !== null,
    retry: false,
  });

/** The record's own suggestion of who the next shift must hear about; asked only when the author presses the button. */
export const usePrefill = () =>
  useMutation({
    mutationFn: (locationId: string) => tasksApi.prefill(locationId),
  });

function useHandoverChange<V>(fn: (v: V) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: HANDOVERS });
      void qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export const useCreateHandover = () =>
  useHandoverChange((body: HandoverInput) => tasksApi.createHandover(body));
export const useUpdateHandover = () =>
  useHandoverChange((v: { id: string; changes: HandoverChanges }) =>
    tasksApi.updateHandover(v.id, v.changes)
  );
export const useSubmitHandover = () =>
  useHandoverChange((id: string) => tasksApi.submit(id));
export const useAcknowledgeHandover = () =>
  useHandoverChange((id: string) => tasksApi.acknowledge(id));
