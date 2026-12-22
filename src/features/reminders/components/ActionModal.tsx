"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { todayIn, formatDay } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useRecordAction } from "../hooks";
import type { Reminder } from "../types";
import {
  ACTIONS,
  MAX_DOSE,
  NOTE_MAX,
  TAKES_DOSE,
  TAKES_LAB,
  actionProblem,
  buildActionInput,
  emptyActionForm,
  type ActionForm,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./reminders.module.css";

/**
 * Record what a clinician did about a reminder. This only records: it never orders a test, starts a
 * medicine or closes anything on its own.
 */
export function ActionModal({
  pregnancyId,
  reminder,
  zone,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  reminder: Reminder;
  /** The hospital's clock, for "today". */
  zone: string | null;
  onClose: () => void;
  onSaved: (r: Reminder) => void;
}) {
  const record = useRecordAction(pregnancyId);
  const [f, setF] = useState<ActionForm>(emptyActionForm);
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const set = <K extends keyof ActionForm>(k: K, v: ActionForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const today = todayIn(zone);
  const labs = reminder.context.glucose_lab_results ?? [];

  const submit = () => {
    setRefused([]);
    const p = actionProblem(f, reminder.code, today);
    setProblem(p);
    if (p) return;
    record.mutate(
      { code: reminder.code, body: buildActionInput(f, reminder.code) },
      {
        onSuccess: (r) => onSaved(r as Reminder),
        onError: (e) =>
          setRefused(refusalMessages(e, "Could not record this.")),
      }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Record what was done"
      subtitle={`${reminder.label}. This only records it: it does not order anything or prescribe anything.`}
    >
      <div className={ui.dialog}>
        <label className="mc-label" htmlFor="rem-action">
          What happened
        </label>
        <SelectField
          id="rem-action"
          className="mc-input"
          value={f.action}
          onChange={(e) =>
            set("action", e.target.value as ActionForm["action"])
          }
        >
          {ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </SelectField>

        {f.action === "done" && (
          <div className="mc-formgrid" style={{ marginTop: 12 }}>
            <div>
              <label className="mc-label" htmlFor="rem-done-on">
                Date done
              </label>
              <input
                id="rem-done-on"
                type="date"
                className="mc-input"
                max={today}
                value={f.doneOn}
                onChange={(e) => set("doneOn", e.target.value)}
              />
              <p className="mc-hint">
                Left empty it is today ({formatDay(today)}).
              </p>
            </div>
            {TAKES_DOSE(reminder.code) && (
              <>
                <div>
                  <label className="mc-label" htmlFor="rem-dose">
                    Which dose <span className="mc-req">*</span>
                  </label>
                  <input
                    maxLength={2}
                    id="rem-dose"
                    className="mc-input"
                    inputMode="numeric"
                    placeholder={`1 to ${MAX_DOSE}`}
                    value={f.dose}
                    onChange={(e) => set("dose", e.target.value)}
                  />
                </div>
                <div>
                  <label className="mc-label" htmlFor="rem-next">
                    Date of the next dose
                  </label>
                  <input
                    id="rem-next"
                    type="date"
                    className="mc-input"
                    value={f.nextDue}
                    onChange={(e) => set("nextDue", e.target.value)}
                  />
                  <p className="mc-hint">
                    The clinician&apos;s decision: nothing is worked out for
                    you.
                  </p>
                </div>
              </>
            )}
            {TAKES_LAB(reminder.code) && (
              <div>
                <label className="mc-label" htmlFor="rem-lab">
                  Lab result it rests on
                </label>
                <SelectField
                  id="rem-lab"
                  className="mc-input"
                  value={f.lab}
                  onChange={(e) => set("lab", e.target.value)}
                >
                  <option value="">None</option>
                  {labs.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.analyte.replace(/_/g, " ")} {Number(l.value)} {l.unit},{" "}
                      {formatDay(l.collected_on)}
                    </option>
                  ))}
                </SelectField>
              </div>
            )}
          </div>
        )}

        {f.action === "deferred" && (
          <div style={{ marginTop: 12, maxWidth: 260 }}>
            <label className="mc-label" htmlFor="rem-deferred">
              Come back to it on <span className="mc-req">*</span>
            </label>
            <input
              id="rem-deferred"
              type="date"
              className="mc-input"
              min={today}
              value={f.deferredUntil}
              onChange={(e) => set("deferredUntil", e.target.value)}
            />
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="rem-note">
            Note{" "}
            {f.action === "not_indicated" && <span className="mc-req">*</span>}
          </label>
          <textarea
            id="rem-note"
            className="mc-input"
            rows={3}
            maxLength={NOTE_MAX}
            value={f.note}
            onChange={(e) => set("note", e.target.value)}
          />
          {f.action === "not_indicated" && (
            <p className="mc-hint">Say why it is not indicated.</p>
          )}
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
            disabled={record.isPending}
          >
            {record.isPending ? "Saving…" : "Record"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
