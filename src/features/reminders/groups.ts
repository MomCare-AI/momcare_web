import type { Reminder, ReminderState } from "./types";

/** What a reminder asks of the team now: act on it, do it now, later, or nothing. */
export type ReminderGroup = "act" | "due" | "later" | "closed";

export const GROUP_OF: Record<ReminderState, ReminderGroup> = {
  overdue: "act",
  missed: "act",
  due: "due",
  not_yet: "later",
  deferred: "later",
  unknown: "later",
  done: "closed",
  next_dose_scheduled: "closed",
  not_indicated: "closed",
  declined: "closed",
  not_applicable: "closed",
};

export const GROUPS: { key: ReminderGroup; label: string }[] = [
  { key: "act", label: "Overdue or missed" },
  { key: "due", label: "Due now" },
  { key: "later", label: "Not yet" },
  { key: "closed", label: "Done or closed" },
];

/** The reminders in each group, in the server's order within it; every group is there, even an empty one. */
export function groupReminders(
  reminders: Reminder[]
): { key: ReminderGroup; label: string; items: Reminder[] }[] {
  return GROUPS.map((g) => ({
    ...g,
    items: reminders.filter((r) => GROUP_OF[r.state] === g.key),
  }));
}
