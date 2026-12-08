import { ngoListAll, ngoRequest } from "../api";
import type { NgoTask, TaskFilter } from "./types";

const QUERY: Record<TaskFilter, string> = {
  open: "",
  mine: "?assigned_to=me",
  unassigned: "?assigned_to=unassigned",
  overdue: "?overdue=true",
  all: "?status=all",
};

export const tasksRepository = {
  list: (filter: TaskFilter) => ngoListAll<NgoTask>(`/tasks/${QUERY[filter]}`),

  /** Takes the task for `memberId`, or hands it back with `null`. */
  assign: (id: string, memberId: string | null) =>
    ngoRequest<NgoTask>(`/tasks/${id}/`, {
      method: "PATCH",
      body: { assigned_to: memberId },
    }),

  start: (id: string) =>
    ngoRequest<NgoTask>(`/tasks/${id}/`, {
      method: "PATCH",
      body: { status: "in_progress" },
    }),

  complete: (id: string, note: string) =>
    ngoRequest<NgoTask>(`/tasks/${id}/complete/`, {
      method: "POST",
      body: { note: note.trim() },
    }),
};
