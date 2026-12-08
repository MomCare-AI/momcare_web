"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { PatientSearch } from "@/features/patients/components/PatientSearch";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Modal } from "@/shared/ui/Modal";

import { useCreateTask, useUpdateTask } from "../hooks";
import type { Task } from "../types";
import {
  DETAIL_MAX,
  PRIORITIES,
  TITLE_MAX,
  buildTaskChanges,
  buildTaskInput,
  dueChanged,
  emptyTaskForm,
  taskFormFrom,
  taskProblem,
  type TaskForm,
} from "../words";

/**
 * Write a task, or change an open one. A task is a to-do for the care team; it is not an alert and it
 * orders nothing. Who and where are optional: left empty, the server takes her branch.
 */
export function TaskFormModal({
  task,
  hospitalZone,
  onClose,
  onSaved,
}: {
  /** Given when changing one. */
  task?: Task;
  hospitalZone: string | null;
  onClose: () => void;
  onSaved: (t: Task) => void;
}) {
  const editing = Boolean(task);
  const locations = useLocations();
  const staff = useStaffList();
  const create = useCreateTask();
  const update = useUpdateTask();
  const branches = (locations.data?.results ?? []).filter((l) => l.is_active);
  const zoneOf = (locationId: string) =>
    branches.find((l) => l.id === locationId)?.timezone ||
    (locations.data?.results ?? []).find((l) => l.id === locationId)
      ?.timezone ||
    hospitalZone;
  const [f, setF] = useState<TaskForm>(() =>
    task ? taskFormFrom(task, zoneOf(task.location?.id ?? "")) : emptyTaskForm()
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const set = <K extends keyof TaskForm>(k: K, v: TaskForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const zone = zoneOf(f.locationId || task?.location?.id || "") ?? hospitalZone;
  const busy = create.isPending || update.isPending;
  const people = (staff.data ?? []).filter(
    (s) => s.is_active && s.is_user_active
  );

  const submit = () => {
    setRefused([]);
    const changed = task ? dueChanged(f, task, zone) : true;
    const p = taskProblem(f, zone, { dueChanged: changed });
    setProblem(p);
    if (p) return;
    const fail = (e: unknown) =>
      setRefused(refusalMessages(e, "Could not save this task."));
    if (task) {
      const changes = buildTaskChanges(f, task, zone);
      if (Object.keys(changes).length === 0) return onClose();
      update.mutate(
        { id: task.id, changes },
        { onSuccess: (t) => onSaved(t as Task), onError: fail }
      );
    } else {
      create.mutate(buildTaskInput(f, zone), {
        onSuccess: (t) => onSaved(t as Task),
        onError: fail,
      });
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Change this task" : "New task"}
      subtitle={
        editing
          ? "Only what you change is saved. The patient and the branch cannot change: write a new task instead."
          : "A to-do for the care team. It does not raise an alert and it does not order anything."
      }
    >
      <label className="mc-label" htmlFor="task-title">
        Title <span className="mc-req">*</span>
      </label>
      <input
        id="task-title"
        className="mc-input"
        maxLength={TITLE_MAX}
        value={f.title}
        onChange={(e) => set("title", e.target.value)}
      />

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="task-detail">
          Details
        </label>
        <textarea
          id="task-detail"
          className="mc-input"
          rows={3}
          maxLength={DETAIL_MAX}
          value={f.detail}
          onChange={(e) => set("detail", e.target.value)}
        />
      </div>

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="task-priority">
            Priority
          </label>
          <select
            id="task-priority"
            className="mc-input"
            value={f.priority}
            onChange={(e) =>
              set("priority", e.target.value as TaskForm["priority"])
            }
          >
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mc-label" htmlFor="task-due">
            Due
          </label>
          <input
            id="task-due"
            type="datetime-local"
            className="mc-input"
            value={f.due}
            onChange={(e) => set("due", e.target.value)}
          />
          <p className="mc-hint">Clock: {zone ?? "this device"}</p>
        </div>
        <div>
          <label className="mc-label" htmlFor="task-assignee">
            Assigned to
          </label>
          <select
            id="task-assignee"
            className="mc-input"
            value={f.assignedTo}
            onChange={(e) => set("assignedTo", e.target.value)}
          >
            <option value="">Nobody in particular</option>
            {/* Someone who left the hospital still holds the task until it is given to somebody else. */}
            {task?.assigned_to &&
              !people.some((s) => s.id === task.assigned_to?.staff_id) && (
                <option value={task.assigned_to.staff_id}>
                  {task.assigned_to.name} (no longer active)
                </option>
              )}
            {people.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name} ({s.role_name})
              </option>
            ))}
          </select>
        </div>
        {!editing && (
          <div>
            <label className="mc-label" htmlFor="task-location">
              Branch
            </label>
            <select
              id="task-location"
              className="mc-input"
              value={f.locationId}
              onChange={(e) => set("locationId", e.target.value)}
            >
              <option value="">Her branch, or the one you work at</option>
              {branches.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!editing && (
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="task-patient">
            About a patient
          </label>
          <PatientSearch
            id="task-patient"
            value={f.patient}
            onChange={(p) => set("patient", p)}
          />
        </div>
      )}
      {editing && task?.patient && (
        <p className="mc-hint" style={{ marginTop: 12 }}>
          About {task.patient.name}.
        </p>
      )}

      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {problem}
        </div>
      )}
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          onClick={submit}
          disabled={busy}
        >
          {busy ? "Saving…" : editing ? "Save changes" : "Save task"}
        </button>
      </div>
    </Modal>
  );
}
