"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useDecideClosure } from "../hooks";
import type { ClosureDecision, ClosureRequest } from "../types";
import {
  DECISION,
  NOTE_MAX,
  REASON_MAX,
  decisionProblem,
  personName,
} from "../words";

/**
 * The last question before a request is decided. Completing removes her sign-in for good (her medical record stays);
 * rejecting keeps the account open and needs a reason she reads in the app.
 */
export function DecideModal({
  request,
  decision,
  onClose,
  onDone,
}: {
  request: ClosureRequest;
  decision: ClosureDecision;
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const decide = useDecideClosure();
  const words = DECISION[decision];
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const submit = () => {
    setRefused([]);
    const p = decisionProblem(decision, text);
    setProblem(p);
    if (p) return;
    decide.mutate(
      { id: request.id, decision, text },
      {
        onSuccess: () => onDone(words.done),
        onError: (e) =>
          setRefused(refusalMessages(e, "Could not save the decision.")),
      }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={words.title(personName(request))}
      subtitle={words.subtitle}
    >
      <label className="mc-label" htmlFor="closure-text">
        {words.field}
      </label>
      <textarea
        id="closure-text"
        className="mc-input"
        rows={3}
        maxLength={decision === "reject" ? REASON_MAX : NOTE_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-invalid={Boolean(problem)}
      />
      <p className="mc-hint">{words.hint}</p>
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
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={decide.isPending}
          onClick={onClose}
        >
          Not yet
        </button>
        <button
          type="button"
          className={words.danger ? "mc-btn-danger" : "mc-btn-dark"}
          disabled={decide.isPending}
          onClick={submit}
        >
          {decide.isPending ? words.pending : words.confirm}
        </button>
      </div>
    </Modal>
  );
}
