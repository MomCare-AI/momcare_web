import type { AxisBar } from "@/shared/ui/charts";
import { DUE_LABEL, dueKey, type DueKey } from "./taskLook";
import type { NgoTask } from "./types";

export const isOpen = (t: NgoTask) =>
  t.status === "open" || t.status === "in_progress";

export type TaskPart = "overdue" | "in_progress" | "open";

const partOf = (t: NgoTask): TaskPart =>
  t.is_overdue
    ? "overdue"
    : t.status === "in_progress"
      ? "in_progress"
      : "open";

const parts = (tasks: NgoTask[]) =>
  (["overdue", "in_progress", "open"] as const).map((key) => ({
    key,
    value: tasks.filter((t) => partOf(t) === key).length,
  }));

/** The key a task is counted under in the chart, so a bar can filter the list. */
export const groupOf = (t: NgoTask, by: "due" | "kind", now?: number) =>
  by === "due" ? dueKey(t, now) : t.type;

/** Open tasks by when they fall due, or by what sort of work they are. */
export function taskBars(
  tasks: NgoTask[],
  by: "due" | "kind",
  now?: number
): AxisBar[] {
  const open = tasks.filter(isOpen);
  if (by === "due")
    return (Object.keys(DUE_LABEL) as DueKey[]).map((key) => ({
      key,
      label: DUE_LABEL[key],
      parts: parts(open.filter((t) => dueKey(t, now) === key)),
    }));
  return [...new Set(open.map((t) => t.type))]
    .map((type) => {
      const own = open.filter((t) => t.type === type);
      return {
        key: type,
        label: own[0].type_label,
        size: own.length,
        parts: parts(own),
      };
    })
    .sort((a, b) => b.size - a.size)
    .map(({ key, label, parts }) => ({ key, label, parts }));
}

export interface Workload {
  /** Null for the tasks nobody has taken. */
  id: string | null;
  name: string;
  open: number;
  overdue: number;
}

/** Who has how much to do. What nobody has taken comes first. */
export function workload(tasks: NgoTask[]): Workload[] {
  const people = new Map<string | null, Workload>();
  for (const t of tasks.filter(isOpen)) {
    const id = t.assigned_to?.id ?? null;
    const row = people.get(id) ?? {
      id,
      name: t.assigned_to?.name ?? "Nobody yet",
      open: 0,
      overdue: 0,
    };
    row.open += 1;
    if (t.is_overdue) row.overdue += 1;
    people.set(id, row);
  }
  return [...people.values()].sort((a, b) =>
    a.id === null ? -1 : b.id === null ? 1 : b.open - a.open
  );
}
