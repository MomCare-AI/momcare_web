"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { tasksRepository as repo } from "./repository";
import type { TaskFilter } from "./types";

export const useNgoTasks = (filter: TaskFilter) =>
  useQuery({
    queryKey: ["ngo", "tasks", filter],
    queryFn: () => repo.list(filter),
  });

export function useTaskAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      a:
        | { kind: "assign"; id: string; memberId: string | null }
        | { kind: "start"; id: string }
        | { kind: "complete"; id: string; note: string }
    ) => {
      if (a.kind === "assign") return repo.assign(a.id, a.memberId);
      if (a.kind === "start") return repo.start(a.id);
      return repo.complete(a.id, a.note);
    },
    // Tasks also feed the overview's counts.
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ngo"] }),
  });
}
