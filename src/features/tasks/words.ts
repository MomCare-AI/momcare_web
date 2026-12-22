import { ApiError } from "@/core/api/request";
import { isoToZonedInput, zonedInputToIso } from "@/shared/lib/zoned";

import type {
  Handover,
  HandoverChanges,
  HandoverInput,
  HandoverItem,
  HandoverItemInput,
  HandoverStatus,
  PrefillItem,
  PrefillReason,
  Task,
  TaskChanges,
  TaskInput,
  TaskPriority,
  TaskSource,
  TaskStatus,
} from "./types";

export const FEATURE_OFF_TEXT =
  "Tasks and handovers are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const NO_VALUE = "—";

export const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "routine", label: "Routine" },
  { value: "soon", label: "Soon" },
  { value: "urgent", label: "Urgent" },
];

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  routine: "Routine",
  soon: "Soon",
  urgent: "Urgent",
};

export const PRIORITY_BADGE: Record<TaskPriority, string> = {
  routine: "mc-badge-neutral",
  soon: "mc-badge-medium",
  urgent: "mc-badge-high",
};

export const STATUS_LABEL: Record<TaskStatus, string> = {
  open: "Open",
  done: "Done",
  cancelled: "Cancelled",
};

// Work states are quiet chips: soft blue for open and done, grey for not
// going ahead. Green and red are kept for clinical state.
export const STATUS_BADGE: Record<TaskStatus, string> = {
  open: "mc-badge-info",
  done: "mc-badge-info",
  cancelled: "mc-badge-neutral",
};

export const SOURCE_LABEL: Record<TaskSource, string> = {
  manual: "Written by staff",
  reminder: "From a clinical reminder",
  handover: "From a shift handover",
  referral: "From a community referral",
  alert: "From an alert",
  message: "From her message (reply in Messages)",
};

export const HANDOVER_STATUS_LABEL: Record<HandoverStatus, string> = {
  draft: "Draft",
  submitted: "Waiting to be acknowledged",
  acknowledged: "Acknowledged",
};

export const HANDOVER_STATUS_BADGE: Record<HandoverStatus, string> = {
  draft: "mc-badge-neutral",
  submitted: "mc-badge-info",
  acknowledged: "mc-badge-info",
};

/** Why the record put a patient on the handover list, in plain words. */
export const WHY_LABEL: Record<PrefillReason, string> = {
  live_alert: "Live alert",
  high_risk: "High current risk",
  open_task: "Open task",
  overdue_contact: "Overdue check-up",
};

export const TITLE_MAX = 200;
export const DETAIL_MAX = 2000;
export const NOTE_MAX = 1000;
export const REASON_MAX = 500;
export const SBAR_MAX = 2000;
export const MAX_HANDOVER_ITEMS = 200;
/** The server accepts a due time up to five minutes in the past (clock drift), no more. */
export const DUE_SKEW_MS = 5 * 60_000;
export const MAX_SHIFT_HOURS = 24;

// ── Tasks ──────────────────────────────────────────────────────────────────────

export interface TaskForm {
  title: string;
  detail: string;
  priority: TaskPriority;
  /** datetime-local, on the branch's clock. */
  due: string;
  /** A Staff id; "" = nobody in particular. */
  assignedTo: string;
  /** A Location id; "" = let the server take her branch. */
  locationId: string;
  patient: { id: string; name: string } | null;
}

export const emptyTaskForm = (): TaskForm => ({
  title: "",
  detail: "",
  priority: "routine",
  due: "",
  assignedTo: "",
  locationId: "",
  patient: null,
});

export const taskFormFrom = (t: Task, zone: string | null): TaskForm => ({
  title: t.title,
  detail: t.detail,
  priority: t.priority,
  due: t.due_at ? isoToZonedInput(t.due_at, zone) : "",
  assignedTo: t.assigned_to?.staff_id ?? "",
  locationId: t.location?.id ?? "",
  patient: t.patient ? { id: t.patient.id, name: t.patient.name } : null,
});

/** The first problem with a task form, or null. `dueChanged` is false when an edit leaves an old due time alone. */
export function taskProblem(
  f: TaskForm,
  zone: string | null,
  opts: { dueChanged: boolean; now?: number }
): string | null {
  const title = f.title.trim();
  if (!title) return "Give the task a title.";
  if (title.length > TITLE_MAX)
    return `The title is at most ${TITLE_MAX} characters.`;
  if (f.detail.length > DETAIL_MAX)
    return `The details are at most ${DETAIL_MAX} characters.`;
  if (f.due && opts.dueChanged) {
    const iso = zonedInputToIso(f.due, zone);
    if (!iso) return "Enter the due time as a date and a time.";
    if (new Date(iso).getTime() < (opts.now ?? Date.now()) - DUE_SKEW_MS)
      return "A due time cannot be in the past.";
  }
  return null;
}

/** A new task. Empty boxes are left out: the server takes her branch, and no due time means none. */
export function buildTaskInput(f: TaskForm, zone: string | null): TaskInput {
  const out: TaskInput = { title: f.title.trim(), priority: f.priority };
  if (f.detail.trim()) out.detail = f.detail.trim();
  if (f.due) out.due_at = zonedInputToIso(f.due, zone);
  if (f.assignedTo) out.assigned_to = f.assignedTo;
  if (f.patient) out.patient = f.patient.id;
  if (f.locationId) out.location = f.locationId;
  return out;
}

/** An edit sends only what changed, so a field nobody touched is never rewritten (nor an old due time re-checked). */
export function buildTaskChanges(
  f: TaskForm,
  t: Task,
  zone: string | null
): TaskChanges {
  const out: TaskChanges = {};
  if (f.title.trim() !== t.title) out.title = f.title.trim();
  if (f.detail.trim() !== t.detail.trim()) out.detail = f.detail.trim();
  if (f.priority !== t.priority) out.priority = f.priority;
  if (dueChanged(f, t, zone))
    out.due_at = f.due ? zonedInputToIso(f.due, zone) : null;
  if (f.assignedTo !== (t.assigned_to?.staff_id ?? ""))
    out.assigned_to = f.assignedTo || null;
  return out;
}

export const dueChanged = (f: TaskForm, t: Task, zone: string | null) =>
  f.due !== (t.due_at ? isoToZonedInput(t.due_at, zone) : "");

// ── Handovers ──────────────────────────────────────────────────────────────────

export interface HandoverItemForm {
  patientId: string;
  patientName: string;
  mrn: string | null;
  why: PrefillReason[];
  situation: string;
  background: string;
  assessment: string;
  recommendation: string;
  taskIds: string[];
  /** False for a patient who is no longer on this hospital's record. */
  onRecord: boolean;
}

export interface HandoverForm {
  locationId: string;
  shiftStart: string;
  shiftEnd: string;
  /** A Staff id; "" = whoever takes the next shift. */
  toStaff: string;
  note: string;
  items: HandoverItemForm[];
}

/** The usual shift: the last eight hours up to now, on the branch's clock. */
export function defaultShift(zone: string | null, now: number = Date.now()) {
  return {
    shiftStart: isoToZonedInput(
      new Date(now - 8 * 3_600_000).toISOString(),
      zone
    ),
    shiftEnd: isoToZonedInput(new Date(now).toISOString(), zone),
  };
}

export const emptyHandoverForm = (
  zone: string | null,
  locationId = "",
  now?: number
): HandoverForm => ({
  locationId,
  ...defaultShift(zone, now),
  toStaff: "",
  note: "",
  items: [],
});

export const itemFromPrefill = (p: PrefillItem): HandoverItemForm => ({
  patientId: p.patient.id,
  patientName: p.patient.name,
  mrn: p.patient.mrn,
  why: p.why,
  situation: p.situation,
  background: p.background,
  assessment: p.assessment,
  recommendation: p.recommendation,
  taskIds: p.task_ids,
  onRecord: true,
});

export const itemFromSaved = (i: HandoverItem): HandoverItemForm => ({
  patientId: i.patient?.id ?? "",
  patientName: i.patient?.name ?? "A patient",
  mrn: i.patient?.mrn ?? null,
  why: [],
  situation: i.situation,
  background: i.background,
  assessment: i.assessment,
  recommendation: i.recommendation,
  taskIds: i.task_ids,
  onRecord: i.patient?.on_this_record ?? false,
});

export const emptyItem = (patient: {
  id: string;
  name: string;
}): HandoverItemForm => ({
  patientId: patient.id,
  patientName: patient.name,
  mrn: null,
  why: [],
  situation: "",
  background: "",
  assessment: "",
  recommendation: "",
  taskIds: [],
  onRecord: true,
});

export function handoverFormFrom(
  h: Handover,
  zone: string | null
): HandoverForm {
  return {
    locationId: h.location?.id ?? "",
    shiftStart: isoToZonedInput(h.shift_start, zone),
    shiftEnd: isoToZonedInput(h.shift_end, zone),
    toStaff: h.to_staff?.staff_id ?? "",
    note: h.note,
    items: h.items.map(itemFromSaved),
  };
}

/**
 * Add what the record suggests to what the author already has. A patient already on the handover keeps
 * exactly what was written; only new patients are added, so pressing the button twice loses nothing.
 */
export function mergePrefill(
  items: HandoverItemForm[],
  prefill: PrefillItem[]
): HandoverItemForm[] {
  const have = new Set(items.map((i) => i.patientId));
  const added = prefill
    .filter((p) => !have.has(p.patient.id))
    .map(itemFromPrefill);
  // The reasons are shown on a patient the record suggested; a patient the author already had gets them too.
  const reasons = new Map(prefill.map((p) => [p.patient.id, p.why]));
  return [
    ...items.map((i) =>
      reasons.has(i.patientId)
        ? { ...i, why: reasons.get(i.patientId) ?? [] }
        : i
    ),
    ...added,
  ].slice(0, MAX_HANDOVER_ITEMS);
}

const hasText = (i: HandoverItemForm) =>
  [i.situation, i.background, i.assessment, i.recommendation].some(
    (t) => t.trim() !== ""
  );

export function handoverProblem(
  f: HandoverForm,
  zone: string | null,
  opts: { creating: boolean; now?: number }
): string | null {
  const now = opts.now ?? Date.now();
  if (opts.creating && !f.locationId)
    return "Choose the branch this handover is for.";
  const start = zonedInputToIso(f.shiftStart, zone);
  const end = zonedInputToIso(f.shiftEnd, zone);
  if (!start || !end) return "Enter when the shift started and when it ended.";
  const [s, e] = [new Date(start).getTime(), new Date(end).getTime()];
  if (e <= s) return "The shift must end after it starts.";
  if (e - s > MAX_SHIFT_HOURS * 3_600_000)
    return `A shift is at most ${MAX_SHIFT_HOURS} hours.`;
  if (e > now + MAX_SHIFT_HOURS * 3_600_000)
    return "The shift ends more than a day from now.";
  if (f.note.length > SBAR_MAX)
    return `The note is at most ${SBAR_MAX} characters.`;
  if (f.items.length > MAX_HANDOVER_ITEMS)
    return `A handover holds at most ${MAX_HANDOVER_ITEMS} patients.`;
  for (const item of f.items) {
    if (!hasText(item))
      return `${item.patientName}: write at least one of situation, background, assessment or recommendation, or take her off the list.`;
    for (const t of [
      item.situation,
      item.background,
      item.assessment,
      item.recommendation,
    ])
      if (t.length > SBAR_MAX)
        return `${item.patientName}: each part is at most ${SBAR_MAX} characters.`;
  }
  return null;
}

const itemInput = (i: HandoverItemForm): HandoverItemInput => ({
  patient: i.patientId,
  situation: i.situation.trim(),
  background: i.background.trim(),
  assessment: i.assessment.trim(),
  recommendation: i.recommendation.trim(),
  task_ids: i.taskIds,
});

export function buildHandoverInput(
  f: HandoverForm,
  zone: string | null
): HandoverInput {
  const out: HandoverInput = {
    location: f.locationId,
    shift_start: zonedInputToIso(f.shiftStart, zone) ?? "",
    shift_end: zonedInputToIso(f.shiftEnd, zone) ?? "",
  };
  if (f.toStaff) out.to_staff = f.toStaff;
  if (f.note.trim()) out.note = f.note.trim();
  if (f.items.length > 0) out.items = f.items.map(itemInput);
  return out;
}

const sameItems = (a: HandoverItemForm[], b: HandoverItemForm[]) =>
  JSON.stringify(a.map(itemInput)) === JSON.stringify(b.map(itemInput));

/** A draft edit sends only what changed; the list of patients goes whole when anything in it changed. */
export function buildHandoverChanges(
  f: HandoverForm,
  h: Handover,
  zone: string | null
): HandoverChanges {
  const before = handoverFormFrom(h, zone);
  const out: HandoverChanges = {};
  if (f.shiftStart !== before.shiftStart)
    out.shift_start = zonedInputToIso(f.shiftStart, zone) ?? undefined;
  if (f.shiftEnd !== before.shiftEnd)
    out.shift_end = zonedInputToIso(f.shiftEnd, zone) ?? undefined;
  if (f.toStaff !== before.toStaff) out.to_staff = f.toStaff || null;
  if (f.note.trim() !== before.note.trim()) out.note = f.note.trim();
  if (!sameItems(f.items, before.items)) out.items = f.items.map(itemInput);
  return out;
}

// ── Who may do what (the server holds the line; this only decides what to offer) ──

export const canEditHandover = (
  h:
    | Handover
    | { status: HandoverStatus; from_staff: { staff_id: string } | null },
  myStaffId: string | null
) =>
  h.status === "draft" &&
  myStaffId !== null &&
  h.from_staff?.staff_id === myStaffId;

export function canAcknowledge(
  h: {
    status: HandoverStatus;
    from_staff: { staff_id: string } | null;
    to_staff: { staff_id: string } | null;
  },
  myStaffId: string | null
): boolean {
  if (h.status !== "submitted") return false;
  if (h.to_staff) return myStaffId === h.to_staff.staff_id;
  return myStaffId === null || myStaffId !== h.from_staff?.staff_id;
}
