"use client";

import { useState } from "react";

import { Modal } from "@/shared/ui/Modal";

import { useVoidCheck } from "../hooks";
import type { CalibrationCheck } from "../types";
import { VOID_REASON_MAX, voidProblem } from "../words";

/** A check taken wrongly (cuff on the wrong arm, she had just climbed the stairs) is voided with a reason, never edited or deleted. */
export function VoidModal({
  check,
  onClose,
  onDone,
}: {
  check: CalibrationCheck;
  onClose: () => void;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const voidIt = useVoidCheck();

  const submit = () => {
    const p = voidProblem(reason);
    setProblem(p);
    if (p) return;
    voidIt.mutate(
      { id: check.id, reason: reason.trim() },
      { onSuccess: onDone }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Void this check"
      subtitle="It drops out of every report. It stays on the list, with your reason, and cannot be brought back."
    >
      <label className="mc-label" htmlFor="cc-void">
        Why it is wrong <span className="mc-req">*</span>
      </label>
      <textarea
        id="cc-void"
        className="mc-input"
        rows={3}
        maxLength={VOID_REASON_MAX}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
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
      {voidIt.isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {voidIt.error instanceof Error
            ? voidIt.error.message
            : "Could not void the check."}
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
          Keep it
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={voidIt.isPending}
          onClick={submit}
        >
          {voidIt.isPending ? "Voiding…" : "Void the check"}
        </button>
      </div>
    </Modal>
  );
}
