import { ApiError } from "@/core/api/request";
import { DETAIL_MAX, DUE_SKEW_MS } from "@/features/tasks/words";
import { formatDay, zonedInputToIso } from "@/shared/lib/zoned";

import type {
  ActionInput,
  Reminder,
  ReminderAction,
  ReminderActionKind,
  ReminderState,
  ReminderTaskInput,
  ReminderWindow,
} from "./types";

export const FEATURE_OFF_TEXT =
  "Clinical reminders are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const NO_VALUE = "—";
export const NOTE_MAX = 1000;
export const MAX_DOSE = 5;

export const STATE_LABEL: Record<ReminderState, string> = {
  not_yet: "Not yet",
  due: "Due now",
  overdue: "Overdue",
  missed: "Missed",
  deferred: "Deferred",
  done: "Done",
  next_dose_scheduled: "Next dose scheduled",
  not_indicated: "Not indicated",
  declined: "Declined by her",
  not_applicable: "Does not apply",
  unknown: "No due date to work from",
};

export const STATE_BADGE: Record<ReminderState, string> = {
  not_yet: "mc-badge-neutral",
  due: "mc-badge-info",
  overdue: "mc-badge-medium",
  missed: "mc-badge-high",
  deferred: "mc-badge-neutral",
  done: "mc-badge-stable",
  next_dose_scheduled: "mc-badge-stable",
  not_indicated: "mc-badge-neutral",
  declined: "mc-badge-neutral",
  not_applicable: "mc-badge-neutral",
  unknown: "mc-badge-neutral",
};

export const ACTIONS: { value: ReminderActionKind; label: string }[] = [
  { value: "done", label: "Done" },
  { value: "not_indicated", label: "Not indicated" },
  { value: "declined", label: "Declined by her" },
  { value: "deferred", label: "Deferred" },
];

const ACTION_LABEL = Object.fromEntries(
  ACTIONS.map((a) => [a.value, a.label])
) as Record<ReminderActionKind, string>;

/** The tetanus series records which dose was given; the diabetes screen may point at a lab result (the server enforces both). */
export const TAKES_DOSE = (code: string) => code === "td_vaccination";
export const TAKES_LAB = (code: string) => code === "gdm_screen";

/** "24 weeks to 28 weeks 6 days (5 Dec 2026 to 9 Jan 2027)". */
export function windowText(w: ReminderWindow | null): string | null {
  if (!w) return null;
  const weeks = w.until ? `${w.from} to ${w.until}` : `From ${w.from}`;
  const dates = w.from_date
    ? ` (${formatDay(w.from_date)}${w.until_date ? ` to ${formatDay(w.until_date)}` : " on"})`
    : "";
  return weeks + dates;
}

/** What was recorded, in one line, with its note. */
export function actionSummary(a: ReminderAction): string {
  const parts: string[] = [];
  if (a.action === "done") {
    parts.push(a.done_on ? `Done on ${formatDay(a.done_on)}` : "Done");
    if (a.dose_number !== null) parts.push(`dose ${a.dose_number}`);
    if (a.next_due_on) parts.push(`next dose ${formatDay(a.next_due_on)}`);
  } else if (a.action === "deferred") {
    parts.push(
      a.deferred_until
        ? `Deferred until ${formatDay(a.deferred_until)}`
        : "Deferred"
    );
  } else {
    parts.push(ACTION_LABEL[a.action]);
  }
  const line = parts.join(", ");
  return a.note ? `${line}: ${a.note}` : line;
}

/** A closed reminder (done, not indicated, declined) has nothing left to do but can still be corrected by a new action. */
export const canMakeTask = (r: Reminder) =>
  r.actions_allowed && r.open_task === null;

// ── The action form ────────────────────────────────────────────────────────────

export interface ActionForm {
  action: ReminderActionKind;
  /** YYYY-MM-DD */
  doneOn: string;
  deferredUntil: string;
  dose: string;
  nextDue: string;
  /** A glucose lab result's id; "" = none. */
  lab: string;
  note: string;
}

export const emptyActionForm = (): ActionForm => ({
  action: "done",
  doneOn: "",
  deferredUntil: "",
  dose: "",
  nextDue: "",
  lab: "",
  note: "",
});

/** The first problem with the form, or null. `today` is the hospital's today, YYYY-MM-DD. */
export function actionProblem(
  f: ActionForm,
  code: string,
  today: string
): string | null {
  if (f.note.length > NOTE_MAX)
    return `The note is at most ${NOTE_MAX} characters.`;
  if (f.action === "done") {
    if (f.doneOn && f.doneOn > today) return "It cannot be done in the future.";
    if (TAKES_DOSE(code)) {
      const n = Number(f.dose);
      if (!f.dose.trim() || !Number.isInteger(n) || n < 1 || n > MAX_DOSE)
        return `Say which dose of the series was given (1 to ${MAX_DOSE}).`;
      if (f.nextDue && f.nextDue <= (f.doneOn || today))
        return "The next dose comes after this one.";
    }
  }
  if (f.action === "deferred") {
    if (!f.deferredUntil) return "Say until when it is deferred.";
    if (f.deferredUntil <= today) return "A deferral ends in the future.";
  }
  if (f.action === "not_indicated" && !f.note.trim())
    return "Say why it is not indicated.";
  return null;
}

/** Only what belongs to the chosen action: a date for a deferral is never sent with 'done'. */
export function buildActionInput(f: ActionForm, code: string): ActionInput {
  const out: ActionInput = { action: f.action };
  if (f.action === "done") {
    if (f.doneOn) out.done_on = f.doneOn;
    if (TAKES_DOSE(code)) {
      out.dose_number = Number(f.dose);
      if (f.nextDue) out.next_due_on = f.nextDue;
    }
    if (TAKES_LAB(code) && f.lab) out.lab_result = f.lab;
  }
  if (f.action === "deferred") out.deferred_until = f.deferredUntil;
  if (f.note.trim()) out.note = f.note.trim();
  return out;
}

// ── The task form ──────────────────────────────────────────────────────────────

export interface TaskForm {
  detail: string;
  priority: "routine" | "soon" | "urgent";
  due: string;
  assignedTo: string;
}

export const emptyTaskForm = (): TaskForm => ({
  detail: "",
  priority: "routine",
  due: "",
  assignedTo: "",
});

export function taskProblem(
  f: TaskForm,
  zone: string | null,
  now: number = Date.now()
): string | null {
  if (f.detail.length > DETAIL_MAX)
    return `The details are at most ${DETAIL_MAX} characters.`;
  if (f.due) {
    const iso = zonedInputToIso(f.due, zone);
    if (!iso) return "Enter the due time as a date and a time.";
    if (new Date(iso).getTime() < now - DUE_SKEW_MS)
      return "A due time cannot be in the past.";
  }
  return null;
}

/** The title and the patient come from the reminder; the form adds only who, when and how urgent. */
export function buildTaskInput(
  f: TaskForm,
  zone: string | null
): ReminderTaskInput {
  const out: ReminderTaskInput = { priority: f.priority };
  if (f.detail.trim()) out.detail = f.detail.trim();
  if (f.due) out.due_at = zonedInputToIso(f.due, zone);
  if (f.assignedTo) out.assigned_to = f.assignedTo;
  return out;
}
