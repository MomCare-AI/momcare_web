"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { DETAIL_MAX, PRIORITIES } from "@/features/tasks/words";
import { Modal } from "@/shared/ui/Modal";

import { useReminderTask } from "../hooks";
import type { Reminder } from "../types";
import {
  buildTaskInput,
  emptyTaskForm,
  taskProblem,
  type TaskForm,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./reminders.module.css";

/** Turn a reminder into a task for a named person or the branch. The title and the patient come from the reminder. */
export function ReminderTaskModal({
  pregnancyId,
  reminder,
  zone,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  reminder: Reminder;
  zone: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const make = useReminderTask(pregnancyId);
  const staff = useStaffList();
  const [f, setF] = useState<TaskForm>(emptyTaskForm);
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const set = <K extends keyof TaskForm>(k: K, v: TaskForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const people = (staff.data ?? []).filter(
    (s) => s.is_active && s.is_user_active
  );

  const submit = () => {
    setRefused([]);
    const p = taskProblem(f, zone);
    setProblem(p);
    if (p) return;
    make.mutate(
      { code: reminder.code, body: buildTaskInput(f, zone) },
      {
        onSuccess: onSaved,
        onError: (e) =>
          setRefused(refusalMessages(e, "Could not make the task.")),
      }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Make a task"
      subtitle={`“${reminder.label}” becomes a task for the care team. It does not order anything.`}
    >
      <div className={ui.dialog}>
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="rt-priority">
              Priority
            </label>
            <SelectField
              id="rt-priority"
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
            </SelectField>
          </div>
          <div>
            <label className="mc-label" htmlFor="rt-due">
              Due
            </label>
            <input
              id="rt-due"
              type="datetime-local"
              className="mc-input"
              value={f.due}
              onChange={(e) => set("due", e.target.value)}
            />
            <p className="mc-hint">Clock: {zone ?? "this device"}</p>
          </div>
          <div>
            <label className="mc-label" htmlFor="rt-assignee">
              Assigned to
            </label>
            <SelectField
              id="rt-assignee"
              className="mc-input"
              value={f.assignedTo}
              onChange={(e) => set("assignedTo", e.target.value)}
            >
              <option value="">Nobody in particular</option>
              {people.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.role_name})
                </option>
              ))}
            </SelectField>
          </div>
        </div>
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="rt-detail">
            Details
          </label>
          <textarea
            id="rt-detail"
            className="mc-input"
            rows={3}
            maxLength={DETAIL_MAX}
            placeholder="Left empty, the reminder's own description is used."
            value={f.detail}
            onChange={(e) => set("detail", e.target.value)}
          />
        </div>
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
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            onClick={submit}
            disabled={make.isPending}
          >
            {make.isPending ? "Saving…" : "Make the task"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
