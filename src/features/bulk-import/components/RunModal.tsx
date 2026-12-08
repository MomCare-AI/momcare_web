"use client";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useRunImport } from "../hooks";
import type { ImportJob } from "../types";
import { runQuestion } from "../words";

/** The last question before a clean file is run. Rows are onboarded one by one, so a few can still be refused. */
export function RunModal({
  job,
  onClose,
  onDone,
}: {
  job: ImportJob;
  onClose: () => void;
  onDone: (ran: ImportJob) => void;
}) {
  const run = useRunImport();
  return (
    <Modal
      open
      onClose={onClose}
      title="Run the import"
      subtitle={job.original_filename || undefined}
    >
      <p style={{ margin: "0 0 12px", fontSize: 14, lineHeight: 1.5 }}>
        {runQuestion(job)}
      </p>
      <p className="mc-hint">
        A row can still be refused if something changed since the check (for
        example an address taken meanwhile). Those rows are listed afterwards.
      </p>
      {run.isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refusalMessages(run.error, "Could not run the import.").map((m) => (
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
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={run.isPending}
          onClick={onClose}
        >
          Not yet
        </button>
        <button
          type="button"
          className="mc-btn-dark"
          disabled={run.isPending}
          onClick={() => run.mutate(job.id, { onSuccess: onDone })}
        >
          {run.isPending ? "Importing…" : "Run the import"}
        </button>
      </div>
    </Modal>
  );
}
