import { addDays, isoToZonedInput, todayIn } from "@/shared/lib/zoned";
import type { AxisBar, Slice } from "@/shared/ui/charts";

import type { HandoverSummary, Task, TaskPriority } from "./types";
import { PRIORITY_LABEL } from "./words";

/** What the task and handover charts count: the rows on the page, nothing more. */

export type TaskView = "day" | "person";

const ORDER: TaskPriority[] = ["routine", "soon", "urgent"];
const WEEKDAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** Whole days from one `YYYY-MM-DD` to another. */
const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

const words = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    weekday: WEEKDAYS[d.getUTCDay()],
    day: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`,
  };
};

/** How many of the coming days get a bar of their own, today included. */
const DAYS = 7;

/** Which bar a task stands in, by the branch's own calendar. */
export function dueKey(
  task: Pick<Task, "due_at">,
  zone: string | null,
  now: number = Date.now()
): string {
  if (!task.due_at) return "none";
  const date = isoToZonedInput(task.due_at, zone).slice(0, 10);
  const offset = daysBetween(todayIn(zone, now), date);
  if (offset < 0) return "before";
  return offset < DAYS ? String(offset) : "later";
}

export const personKey = (task: Pick<Task, "assigned_to">) =>
  task.assigned_to?.staff_id ?? "none";

const split = (rows: Task[]) =>
  ORDER.map((priority) => ({
    key: priority,
    value: rows.filter((t) => t.priority === priority).length,
  }));

/** Tasks by the day they are due, split by priority. */
export function dueBars(
  tasks: Task[],
  zoneOf: (t: Task) => string | null,
  hospitalZone: string | null,
  now: number = Date.now()
): AxisBar[] {
  const today = todayIn(hospitalZone, now);
  const frame = [
    { key: "before", label: "Past", title: "Due before today" },
    ...Array.from({ length: DAYS }, (_, i) => {
      const { weekday, day } = words(addDays(today, i));
      return {
        key: String(i),
        label: i === 0 ? "Today" : weekday,
        title: i === 0 ? "Due today" : `Due ${weekday} ${day}`,
      };
    }),
    { key: "later", label: "Later", title: "Due in more than a week" },
    { key: "none", label: "None", title: "No due time" },
  ];
  return frame.map((bar) => ({
    ...bar,
    parts: split(tasks.filter((t) => dueKey(t, zoneOf(t), now) === bar.key)),
  }));
}

/** Tasks by who has them, the longest list first. */
export function personBars(tasks: Task[]): AxisBar[] {
  const keys = [...new Set(tasks.map(personKey))];
  return keys
    .map((key) => {
      const rows = tasks.filter((t) => personKey(t) === key);
      const name = rows[0].assigned_to?.name ?? "";
      return {
        key,
        label: key === "none" ? "Nobody" : name.replace(/^Dr\.? /, ""),
        title: key === "none" ? "Not assigned to anyone" : name,
        parts: split(rows),
        total: rows.length,
      };
    })
    .sort((a, b) => b.total - a.total)
    .map(({ key, label, title, parts }) => ({ key, label, title, parts }));
}

/** By priority, most urgent first. */
export const priorityShare = (tasks: Task[]): Slice[] =>
  [...ORDER].reverse().map((priority) => ({
    key: priority,
    label: PRIORITY_LABEL[priority],
    value: tasks.filter((t) => t.priority === priority).length,
    tone:
      priority === "urgent" ? "high" : priority === "soon" ? "medium" : "main",
  }));

const STATES = ["acknowledged", "submitted", "draft"] as const;

/** Patients handed over on each of the last days, by how far the handover got. */
export function handoverDays(
  handovers: HandoverSummary[],
  zone: string | null,
  days: number,
  now: number = Date.now()
): AxisBar[] {
  const today = todayIn(zone, now);
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    const here = handovers.filter(
      (h) => isoToZonedInput(h.shift_end, zone).slice(0, 10) === date
    );
    const { weekday, day } = words(date);
    const every = days <= 7 ? 1 : days <= 14 ? 2 : 5;
    return {
      key: date,
      label: (days - 1 - i) % every === 0 ? (days <= 7 ? weekday : day) : "",
      title: `Shifts that ended ${weekday} ${day}`,
      parts: STATES.map((status) => ({
        key: status,
        value: here
          .filter((h) => h.status === status)
          .reduce((n, h) => n + (h.item_count ?? 0), 0),
      })),
    };
  });
}

/** The open tasks with a due time, soonest (or most overdue) first. */
export function dueNext<T extends Pick<Task, "status" | "due_at">>(
  tasks: T[],
  n: number
): T[] {
  return tasks
    .filter((t) => t.status === "open" && t.due_at)
    .sort((a, b) => Date.parse(a.due_at!) - Date.parse(b.due_at!))
    .slice(0, n);
}
