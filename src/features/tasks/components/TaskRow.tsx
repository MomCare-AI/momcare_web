"use client";

import Link from "next/link";

import { formatZoned } from "@/shared/lib/zoned";

import type { Task } from "../types";
import {
  PRIORITY_BADGE,
  PRIORITY_LABEL,
  SOURCE_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "../words";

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
}: {
  task: Task;
  /** The branch's clock. */
  zone: string | null;
  onChange: () => void;
  onDone: () => void;
  onCancel: () => void;
}) {
  const open = task.status === "open";
  return (
    <article className="mc-row" aria-label={`Task: ${task.title}`}>
      <div className="mc-main">
        <div className="mc-title">
          {task.title}{" "}
          <span className={`mc-badge ${PRIORITY_BADGE[task.priority]}`}>
            {PRIORITY_LABEL[task.priority]}
          </span>{" "}
          <span className={`mc-badge ${STATUS_BADGE[task.status]}`}>
            {STATUS_LABEL[task.status]}
          </span>
          {task.is_overdue && (
            <>
              {" "}
              <span className="mc-badge mc-badge-high">Overdue</span>
            </>
          )}
        </div>
        {task.detail && <div className="mc-meta">{task.detail}</div>}
        <div className="mc-meta">
          {task.patient && (
            <>
              <PatientLink patient={task.patient} /> ·{" "}
            </>
          )}
          {task.due_at
            ? `Due ${formatZoned(task.due_at, zone)}`
            : "No due time"}
          {" · "}
          {task.assigned_to
            ? `Assigned to ${task.assigned_to.name}`
            : "Not assigned to anyone"}
          {task.location ? ` · ${task.location.name}` : ""}
        </div>
        <div className="mc-meta">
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
        </div>
        {task.status === "done" && (
          <div className="mc-meta">
            Done {formatZoned(task.completed_at, zone)}
            {task.completed_by ? ` by ${task.completed_by.name}` : ""}
            {task.completion_note ? `: ${task.completion_note}` : ""}
          </div>
        )}
        {task.status === "cancelled" && (
          <div className="mc-meta">
            Cancelled {formatZoned(task.cancelled_at, zone)}
            {task.cancelled_by ? ` by ${task.cancelled_by.name}` : ""}
            {task.cancel_reason ? `: ${task.cancel_reason}` : ""}
          </div>
        )}
      </div>
      {open && (
        <div className="mc-actions" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onChange}
          >
            Change
          </button>
          <button type="button" className="mc-btn mc-btn-sm" onClick={onDone}>
            Mark done
          </button>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
