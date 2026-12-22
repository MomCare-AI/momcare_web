"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useRecordFollowUp } from "../hooks";
import type { FollowUpOutcome, Screening } from "../types";
import {
  FOLLOW_UP_OUTCOMES,
  NOTE_MAX,
  buildFollowUp,
  followUpProblem,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./mood.module.css";

/** What was done about a positive screen. Append-only: a follow-up is never edited or removed. */
export function FollowUpModal({
  screening,
  onClose,
  onSaved,
}: {
  screening: Screening;
  onClose: () => void;
  onSaved: (s: Screening) => void;
}) {
  const record = useRecordFollowUp(screening.id);
  const [outcome, setOutcome] = useState<FollowUpOutcome | "">("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const submit = () => {
    setRefused([]);
    const p = followUpProblem(outcome, note);
    setProblem(p);
    if (p || !outcome) return;
    record.mutate(buildFollowUp(outcome, note), {
      onSuccess: (s) => onSaved(s as Screening),
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not save the follow-up.")),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Record the follow-up"
      subtitle={`What was done about her ${screening.instrument_name} screening. It takes her off the follow-up list and cannot be edited.`}
    >
      <div className={ui.dialog}>
        <label className="mc-label" htmlFor="fu-outcome">
          What was done <span className="mc-req">*</span>
        </label>
        <SelectField
          id="fu-outcome"
          className="mc-input"
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as FollowUpOutcome | "")}
        >
          <option value="">Choose…</option>
          {FOLLOW_UP_OUTCOMES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="fu-note">
            Note
          </label>
          <textarea
            id="fu-note"
            className="mc-input"
            rows={3}
            maxLength={NOTE_MAX}
            value={note}
            onChange={(e) => setNote(e.target.value)}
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
            disabled={record.isPending}
            onClick={submit}
          >
            {record.isPending ? "Saving…" : "Save the follow-up"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
