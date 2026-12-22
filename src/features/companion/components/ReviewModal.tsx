"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useReviewPlan } from "../hooks";
import { NOTE_MAX, buildReview, reviewProblem } from "../words";
import ui from "./companion.module.css";

/** A clinician says she has read the plan, with a note she may leave. A later change by her shows as "changed since". */
export function ReviewModal({
  pregnancyId,
  onClose,
  onDone,
}: {
  pregnancyId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const review = useReviewPlan(pregnancyId);
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const submit = () => {
    const p = reviewProblem(note);
    setProblem(p);
    if (p) return;
    review.mutate(buildReview(note), { onSuccess: onDone });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Mark the plan as reviewed"
      subtitle="This records that you have read her plan. It does not change it, and she is not sent anything."
    >
      <div className={ui.dialog}>
        <label className="mc-label" htmlFor="bp-note">
          Note (optional)
        </label>
        <textarea
          id="bp-note"
          className="mc-input"
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {problem && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {problem}
          </div>
        )}
        {review.isError && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {refusalMessages(review.error, "Could not record the review.").map(
              (m) => (
                <div key={m}>{m}</div>
              )
            )}
          </div>
        )}
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            disabled={review.isPending}
            onClick={submit}
          >
            {review.isPending ? "Saving…" : "Mark as reviewed"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
