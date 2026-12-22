import {
  BatteryLow,
  CheckSquare,
  GraduationCap,
  Package,
  TriangleAlert,
  Undo2,
  WifiOff,
  type LucideIcon,
} from "lucide-react";

import type { DotTone } from "../components/blocks";
import { Pill } from "../components/ui";
import { dayWord, daysFromToday } from "../components/when";
import type { NgoTask } from "./types";

/** What the task is about, in one word or name. */
export function subjectOf(t: NgoTask): string {
  if (t.band_serial) return `Band ${t.band_serial}`;
  if (t.community_member) return t.community_member.name;
  if (t.supply_item) return t.supply_item.name;
  if (t.training_record)
    return `${t.training_record.course} (${t.training_record.holder})`;
  return "—";
}

const BY_TYPE: Record<string, LucideIcon> = {
  band_offline: WifiOff,
  low_battery_repeated: BatteryLow,
  return_due: Undo2,
};

/** An icon that says what sort of work it is, black once the due date passed. */
export function taskLook(t: NgoTask): { Icon: LucideIcon; tone: DotTone } {
  const Icon =
    BY_TYPE[t.type] ??
    (t.supply_item
      ? Package
      : t.training_record
        ? GraduationCap
        : t.community_member
          ? TriangleAlert
          : CheckSquare);
  if (t.is_overdue) return { Icon, tone: "ink" };
  return { Icon, tone: t.status === "in_progress" ? "main" : "lime" };
}

export function TaskPill({ task: t }: { task: NgoTask }) {
  if (t.status === "done") return <Pill tone="green">Done</Pill>;
  if (t.status === "cancelled") return <Pill tone="slate">Cancelled</Pill>;
  if (t.is_overdue) return <Pill tone="red">Overdue</Pill>;
  if (t.status === "in_progress") return <Pill tone="teal">In progress</Pill>;
  return <Pill tone="amber">Open</Pill>;
}

/** `Due today`, `Due 30 Dec 2026`, `Was due yesterday`. */
export function dueWords(t: NgoTask, now: number = Date.now()): string {
  if (!t.due_at) return "No due date";
  const word = dayWord(t.due_at, now);
  const said = /^[A-Z]/.test(word) ? word.toLowerCase() : word;
  return `${t.is_overdue ? "Was due" : "Due"} ${said}`;
}

export type DueKey =
  "overdue" | "today" | "tomorrow" | "week" | "later" | "none";

export const DUE_LABEL: Record<DueKey, string> = {
  overdue: "Overdue",
  today: "Today",
  tomorrow: "Tomorrow",
  week: "Within 7 days",
  later: "Later",
  none: "No date",
};

/** When an open task falls due, for the chart that filters the list. */
export function dueKey(t: NgoTask, now: number = Date.now()): DueKey {
  if (t.is_overdue) return "overdue";
  if (!t.due_at) return "none";
  const days = daysFromToday(t.due_at, now);
  // Earlier today but not marked overdue by the server: still today's work.
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return days <= 7 ? "week" : "later";
}
