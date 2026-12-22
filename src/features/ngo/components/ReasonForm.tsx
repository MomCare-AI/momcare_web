"use client";

import { useState } from "react";

import { ErrorNote, btnSmall, btnSmallDanger, field } from "./ui";

/** Asks why before something is taken away. Nothing is sent without a reason. */
export function ReasonForm({
  label,
  confirm = "Confirm",
  back = "Cancel",
  busy,
  error,
  onConfirm,
  onBack,
}: {
  label: string;
  confirm?: string;
  back?: string;
  busy: boolean;
  error?: unknown;
  onConfirm: (reason: string) => void;
  onBack: () => void;
}) {
  const [reason, setReason] = useState("");
  return (
    <form
      className="ngo-rowform"
      onSubmit={(e) => {
        e.preventDefault();
        onConfirm(reason);
      }}
    >
      <label className="ngo-field">
        {label}
        <input
          maxLength={500}
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={field}
        />
      </label>
      <ErrorNote error={error} />
      <div className="ngo-actions">
        <button
          type="submit"
          className={btnSmallDanger}
          disabled={!reason.trim() || busy}
        >
          {confirm}
        </button>
        <button type="button" className={btnSmall} onClick={onBack}>
          {back}
        </button>
      </div>
    </form>
  );
}
