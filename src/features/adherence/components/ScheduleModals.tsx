"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useSaveSchedule, useStopSchedule } from "../hooks";
import type { Schedule } from "../types";
import { checkTimes, MAX_TIMES } from "../words";
import ui from "./adherence.module.css";

export function ScheduleModal({
  planId,
  medicationId,
  medication,
  existing,
  onClose,
}: {
  planId: string;
  medicationId: string;
  medication: string;
  existing?: Schedule;
  onClose: () => void;
}) {
  const save = useSaveSchedule();
  const [times, setTimes] = useState<string[]>(
    existing?.times.length ? existing.times : ["08:00"]
  );
  const [start, setStart] = useState(existing?.start_date ?? "");
  const [end, setEnd] = useState(existing?.end_date ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const problem = checkTimes(times);

  const submit = () => {
    setError(null);
    setFields({});
    save.mutate(
      {
        planId,
        medicationId,
        input: {
          times: [...times].sort(),
          // A start date is only sent when it is new or changed: the server refuses one in the past.
          ...(start && start !== existing?.start_date
            ? { start_date: start }
            : {}),
          ...(existing
            ? { end_date: end || null }
            : end
              ? { end_date: end }
              : {}),
        },
      },
      {
        onSuccess: onClose,
        onError: (e) => {
          setError(
            e instanceof Error ? e.message : "Could not save the reminders."
          );
          if (e instanceof ApiError) setFields(e.fields);
        },
      }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={existing ? "Change the reminder times" : "Set reminder times"}
      subtitle={`${medication}. She is asked each day whether she took it, and can confirm today or yesterday only.`}
    >
      <div className={ui.dialog}>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="mc-label">Times each day</legend>
          {times.map((t, i) => (
            <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              <input
                type="time"
                className="mc-input"
                aria-label={`Time ${i + 1}`}
                value={t}
                onChange={(e) =>
                  setTimes(times.map((x, j) => (j === i ? e.target.value : x)))
                }
              />
              {times.length > 1 && (
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  aria-label={`Remove time ${i + 1}`}
                  onClick={() => setTimes(times.filter((_, j) => j !== i))}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          {times.length < MAX_TIMES && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setTimes([...times, ""])}
            >
              Add a time
            </button>
          )}
          {problem && <div className="mc-field-error">{problem}</div>}
          {fields.times && (
            <div className="mc-field-error">{fields.times[0]}</div>
          )}
        </fieldset>

        <div className="mc-grid-even" style={{ marginTop: 12 }}>
          <div>
            <label className="mc-label" htmlFor="sch-start">
              Starts
            </label>
            <input
              id="sch-start"
              type="date"
              className="mc-input"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <p className="mc-hint">
              {existing
                ? "Leave as it is to keep the start."
                : "Left empty it starts today."}
            </p>
            {fields.start_date && (
              <div className="mc-field-error">{fields.start_date[0]}</div>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="sch-end">
              Ends (optional)
            </label>
            <input
              id="sch-end"
              type="date"
              className="mc-input"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
            {fields.end_date && (
              <div className="mc-field-error">{fields.end_date[0]}</div>
            )}
          </div>
        </div>

        {error && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {error}
          </div>
        )}
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            disabled={!!problem || save.isPending}
            onClick={submit}
          >
            {save.isPending ? "Saving…" : "Save reminders"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function StopModal({
  planId,
  schedule,
  onClose,
}: {
  planId: string;
  schedule: Schedule;
  onClose: () => void;
}) {
  const stop = useStopSchedule();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Stop these reminders"
      subtitle={`${schedule.medication}. She is no longer asked about it. The doses already recorded stay in her history.`}
    >
      <div className={ui.dialog}>
        <label className="mc-label" htmlFor="stop-reason">
          Reason (optional)
        </label>
        <textarea
          id="stop-reason"
          className="mc-input"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        {error && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {error}
          </div>
        )}
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Keep them
          </button>
          <button
            type="button"
            className="mc-btn-danger"
            disabled={stop.isPending}
            onClick={() =>
              stop.mutate(
                { planId, medicationId: schedule.medication_id, reason },
                {
                  onSuccess: onClose,
                  onError: (e) =>
                    setError(
                      e instanceof Error ? e.message : "Could not stop them."
                    ),
                }
              )
            }
          >
            {stop.isPending ? "Stopping…" : "Stop reminders"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
