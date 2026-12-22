"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import { refusalMessages } from "@/core/api/request";
import { Panel } from "@/features/reports/components/Panel";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";

import { useClosure, useRequestClosure } from "../hooks";
import {
  CLOSURE_STATUS,
  CLOSURE_WARNING,
  canAsk,
  closureSummary,
  reasonProblem,
} from "../words";
import s from "./account.module.css";

/**
 * Asking MomCare to close the hospital's account. This only ever makes the request: a MomCare
 * administrator decides, and until they approve it nothing changes.
 */
export function ClosureCard({ zone }: { zone: string | null }) {
  const closure = useClosure();
  const ask = useRequestClosure();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const latest = closure.data;
  const close = () => {
    setOpen(false);
    setReason("");
    setProblem(null);
    ask.reset();
  };
  const send = () => {
    const p = reasonProblem(reason);
    setProblem(p);
    if (p) return;
    ask.mutate(reason.trim(), { onSuccess: close });
  };

  return (
    <Panel
      title="Closing the account"
      note="Ask MomCare to close your hospital's account. This is a request, not an action."
    >
      {closure.isPending && <Loader size="sm" label="Loading the request" />}
      {closure.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {refusalMessages(
            closure.error,
            "Could not load the closure request."
          ).join(" ")}
        </p>
      )}
      {closure.isSuccess && (
        <>
          {latest ? (
            <div className={s.request} aria-label="Latest closure request">
              <span className={CLOSURE_STATUS[latest.status].badge}>
                {CLOSURE_STATUS[latest.status].label}
              </span>
              <p>{closureSummary(latest, zone)}</p>
              {latest.reason && <p>Your reason: {latest.reason}</p>}
              {latest.review_note && <p>Their note: {latest.review_note}</p>}
            </div>
          ) : (
            <div className={s.scan}>
              <span className="mc-dot" data-tone="soft" aria-hidden>
                <ShieldCheck size={21} strokeWidth={1.9} />
              </span>
              <p>You have never asked to close this account.</p>
            </div>
          )}

          {canAsk(latest) ? (
            <div style={{ marginTop: 12 }}>
              <button
                type="button"
                className="mc-btn-ghost mc-btn-danger"
                onClick={() => setOpen(true)}
              >
                Ask to close this account
              </button>
            </div>
          ) : (
            <p className="mc-hint" style={{ marginTop: 12 }}>
              A request is already waiting for a decision, so another cannot be
              made.
            </p>
          )}
        </>
      )}

      <Modal open={open} onClose={close} title="Ask to close this account?">
        <p className="mc-modal-text" style={{ marginBottom: 16 }}>
          {CLOSURE_WARNING}
        </p>
        <label className="mc-label" htmlFor="closure-reason">
          Why are you closing it? <span className="mc-hint">(optional)</span>
        </label>
        <textarea
          id="closure-reason"
          className="mc-input"
          rows={4}
          value={reason}
          maxLength={2000}
          onChange={(e) => setReason(e.target.value)}
        />
        {problem && (
          <p className="mc-alert mc-alert-error" role="alert">
            {problem}
          </p>
        )}
        {ask.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(ask.error, "Could not send the request.").join(
              " "
            )}
          </p>
        )}
        <div className="mc-modal-foot">
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={ask.isPending}
            onClick={close}
          >
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn-danger"
            disabled={ask.isPending}
            onClick={send}
          >
            {ask.isPending ? "Sending…" : "Send the request"}
          </button>
        </div>
      </Modal>
    </Panel>
  );
}
