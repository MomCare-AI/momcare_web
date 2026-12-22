"use client";

import Link from "next/link";
import { Check, ClipboardList } from "lucide-react";

import { Face } from "@/shared/faces/Face";
import { formatZoned } from "@/shared/lib/zoned";

import type { Task } from "../types";
import {
  PRIORITY_BADGE,
  PRIORITY_LABEL,
  SOURCE_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "../words";
import s from "./tasks.module.css";

export function PatientLink({
  patient,
}: {
  patient: NonNullable<Task["patient"]>;
}) {
  if (!patient.on_this_record)
    return (
      <span title="She has moved to another hospital: her record is not here any more.">
        {patient.name} (no longer on this record)
      </span>
    );
  return (
    <Link href={`/dashboard/patients/${patient.id}`} className="mc-link">
      {patient.name}
      {patient.mrn ? ` · MRN ${patient.mrn}` : ""}
    </Link>
  );
}

export function TaskRow({
  task,
  zone,
  onChange,
  onDone,
  onCancel,
  anchor,
}: {
  task: Task;
  /** The branch's clock. */
  zone: string | null;
  onChange: () => void;
  onDone: () => void;
  onCancel: () => void;
  /** An id, so a summary card can bring this row into view. */
  anchor?: string;
}) {
  const open = task.status === "open";
  return (
    <article id={anchor} className={s.task} aria-label={`Task: ${task.title}`}>
      {task.patient ? (
        <Face id={task.patient.id} size={46} />
      ) : (
        <span className="mc-dot" data-tone="soft" aria-hidden>
          <ClipboardList size={19} strokeWidth={1.9} />
        </span>
      )}
      <div className={s.what}>
        <div className={s.title}>
          {task.title}
          <span className={`mc-badge ${PRIORITY_BADGE[task.priority]}`}>
            {PRIORITY_LABEL[task.priority]}
          </span>
          <span className={`mc-badge ${STATUS_BADGE[task.status]}`}>
            {STATUS_LABEL[task.status]}
          </span>
        </div>
        {task.detail && <div className={s.line}>{task.detail}</div>}
        {task.patient && (
          <div className={s.line}>
            <PatientLink patient={task.patient} />
          </div>
        )}
        <div className={s.quiet}>
          {SOURCE_LABEL[task.source] ?? task.source}
          {task.source === "message" && task.patient?.on_this_record && (
            <>
              {" · "}
              <Link href={`/dashboard/messages/${task.patient.id}`}>
                Open her messages
              </Link>
            </>
          )}
          {task.created_by ? ` · written by ${task.created_by.name}` : ""}
          {task.location ? ` · ${task.location.name}` : ""}
        </div>
        {task.status === "done" && (
          <div className={s.line}>
            Done {formatZoned(task.completed_at, zone)}
            {task.completed_by ? ` by ${task.completed_by.name}` : ""}
            {task.completion_note ? `: ${task.completion_note}` : ""}
          </div>
        )}
        {task.status === "cancelled" && (
          <div className={s.line}>
            Cancelled {formatZoned(task.cancelled_at, zone)}
            {task.cancelled_by ? ` by ${task.cancelled_by.name}` : ""}
            {task.cancel_reason ? `: ${task.cancel_reason}` : ""}
          </div>
        )}
      </div>
      <div className={s.when}>
        <div className={task.is_overdue ? s.late : undefined}>
          {task.due_at
            ? `Due ${formatZoned(task.due_at, zone)}`
            : "No due time"}
        </div>
        {task.is_overdue && (
          <span className="mc-badge mc-badge-high">Overdue</span>
        )}
      </div>
      <div className={s.who}>
        {task.assigned_to ? (
          <>
            <Face kind="staff" id={task.assigned_to.user_id} size={34} />
            <span>Assigned to {task.assigned_to.name}</span>
          </>
        ) : (
          <span className={s.nobody}>Not assigned to anyone</span>
        )}
      </div>
      {open && (
        <div className={s.buttons}>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onChange}
          >
            Change
          </button>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`mc-btn mc-btn-sm ${s.done}`}
            onClick={onDone}
          >
            <Check size={16} strokeWidth={1.9} aria-hidden />
            Mark done
          </button>
        </div>
      )}
    </article>
  );
}
