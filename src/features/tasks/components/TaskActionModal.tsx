"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useCancelTask, useCompleteTask } from "../hooks";
import type { Task } from "../types";
import { NOTE_MAX, REASON_MAX } from "../words";

/** Close an open task: done (a note is optional) or cancelled (the reason is required and kept). */
export function TaskActionModal({
  task,
  mode,
  onClose,
}: {
  task: Task;
  mode: "complete" | "cancel";
  onClose: () => void;
}) {
  const complete = useCompleteTask();
  const cancel = useCancelTask();
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const done = mode === "complete";
  const busy = complete.isPending || cancel.isPending;

  const submit = () => {
    setRefused([]);
    if (!done && !text.trim())
      return setProblem("Say why the task is being cancelled.");
    setProblem(null);
    const opts = {
      onSuccess: onClose,
      onError: (e: unknown) =>
        setRefused(refusalMessages(e, "Could not save this.")),
    };
    if (done) complete.mutate({ id: task.id, note: text.trim() }, opts);
    else cancel.mutate({ id: task.id, reason: text.trim() }, opts);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={done ? "Mark this task done" : "Cancel this task"}
      subtitle={task.title}
    >
      <label className="mc-label" htmlFor="task-close-text">
        {done ? "Note (optional)" : "Why is it being cancelled?"}{" "}
        {!done && <span className="mc-req">*</span>}
      </label>
      <textarea
        id="task-close-text"
        className="mc-input"
        rows={3}
        maxLength={done ? NOTE_MAX : REASON_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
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
          Back
        </button>
        <button
          type="button"
          className={done ? "mc-btn" : "mc-btn-danger"}
          onClick={submit}
          disabled={busy}
        >
          {busy ? "Saving…" : done ? "Mark done" : "Cancel the task"}
        </button>
      </div>
    </Modal>
  );
}
