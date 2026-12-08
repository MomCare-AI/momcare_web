"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";

import { useCancelCase, useCloseCase } from "../hooks";
import type { HospitalCase } from "../types";
import { NOTE_MAX, REASON_MAX, cancelProblem, closeProblem } from "../words";

export type CaseAction = "cancel" | "close";

const WORDS: Record<
  CaseAction,
  {
    title: string;
    text: string;
    field: string;
    hint: string;
    confirm: string;
    pending: string;
    done: string;
  }
> = {
  cancel: {
    title: "Cancel this emergency case",
    text: "The ambulance service and she are told. The case ends here and cannot be restarted: request a new one if she still needs transport.",
    field: "Reason",
    hint: "Required. The ambulance service and she read it.",
    confirm: "Cancel the case",
    pending: "Cancelling…",
    done: "The case was cancelled.",
  },
  close: {
    title: "Close this case",
    text: "She has been handed over to this hospital. Closing ends the case, and the ambulance service's view of where she is.",
    field: "Note",
    hint: "Optional. Kept with the case.",
    confirm: "Close the case",
    pending: "Closing…",
    done: "The case was closed.",
  },
};

/** The question before a case is cancelled or closed, shown in place of the buttons (never a second dialog). */
export function CaseActionForm({
  c,
  action,
  onBack,
  onDone,
}: {
  c: HospitalCase;
  action: CaseAction;
  onBack: () => void;
  onDone: (text: string) => void;
}) {
  const cancel = useCancelCase();
  const close = useCloseCase();
  const words = WORDS[action];
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const pending = cancel.isPending || close.isPending;

  const submit = () => {
    setRefused([]);
    const p = action === "cancel" ? cancelProblem(text) : closeProblem(text);
    setProblem(p);
    if (p) return;
    const options = {
      onSuccess: () => onDone(words.done),
      onError: (e: unknown) =>
        setRefused(refusalMessages(e, "Could not save this.")),
    };
    if (action === "cancel") cancel.mutate({ id: c.id, reason: text }, options);
    else close.mutate({ id: c.id, note: text }, options);
  };

  return (
    <section aria-label={words.title} style={{ marginTop: 16 }}>
      <h3 className="mc-label">{words.title}</h3>
      <p className="mc-meta" style={{ marginTop: 0 }}>
        {words.text}
      </p>
      <label className="mc-label" htmlFor="case-action-text">
        {words.field}
      </label>
      <textarea
        id="case-action-text"
        className="mc-input"
        rows={2}
        maxLength={action === "cancel" ? REASON_MAX : NOTE_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={Boolean(problem)}
      />
      <p className="mc-hint">{words.hint}</p>
      {problem && (
        <div className="mc-alert mc-alert-error" role="alert">
          {problem}
        </div>
      )}
      {refused.length > 0 && (
        <div className="mc-alert mc-alert-error" role="alert">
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
          marginTop: 12,
        }}
      >
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={pending}
          onClick={onBack}
        >
          Not yet
        </button>
        <button
          type="button"
          className={action === "cancel" ? "mc-btn-danger" : "mc-btn-dark"}
          disabled={pending}
          onClick={submit}
        >
          {pending ? words.pending : words.confirm}
        </button>
      </div>
    </section>
  );
}
