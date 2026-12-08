"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Modal } from "@/shared/ui/Modal";

import { useDeactivatePatient, useReactivatePatient } from "../hooks";
import { REASON_MAX, buildDeactivation, reasonProblem } from "../words";

/** Shown to every staff member on a deactivated record, with the way back for who may use it. */
export function InactiveNotice({
  patientId,
  canManage,
}: {
  patientId: string;
  canManage: boolean;
}) {
  const reactivate = useReactivatePatient(patientId);
  const [refused, setRefused] = useState<string[]>([]);
  return (
    <div className="mc-alert mc-alert-notice" style={{ marginBottom: 16 }}>
      <div>
        This patient has been deactivated. She is off the active roster, and her
        record, readings, notes and consent history are all kept.
      </div>
      {canManage && (
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            disabled={reactivate.isPending}
            onClick={() => {
              setRefused([]);
              reactivate.mutate(undefined, {
                onError: (e) =>
                  setRefused(refusalMessages(e, "Could not reactivate her.")),
              });
            }}
          >
            {reactivate.isPending ? "Reactivating…" : "Reactivate her"}
          </button>
        </div>
      )}
      {refused.map((m) => (
        <div key={m} role="alert" style={{ marginTop: 6 }}>
          {m}
        </div>
      ))}
    </div>
  );
}

/** The header button and its dialog: deactivating takes her off the active roster and deletes nothing. */
export function DeactivateButton({
  patientId,
  name,
}: {
  patientId: string;
  name: string;
}) {
  const deactivate = useDeactivatePatient(patientId);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const close = () => {
    setOpen(false);
    setReason("");
    setProblem(null);
    setRefused([]);
  };

  const submit = () => {
    setRefused([]);
    const p = reasonProblem(reason);
    setProblem(p);
    if (p) return;
    deactivate.mutate(buildDeactivation(reason), {
      onSuccess: close,
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not deactivate her.")),
    });
  };

  return (
    <>
      <button
        type="button"
        className="mc-btn-ghost mc-btn-sm"
        onClick={() => setOpen(true)}
      >
        Deactivate
      </button>
      {open && (
        <Modal
          open
          onClose={close}
          title="Deactivate this patient?"
          subtitle={name}
        >
          <p className="mc-meta" style={{ marginTop: 0 }}>
            She comes off the active roster. Nothing is deleted: her record,
            readings, notes and consent history stay, and she can be reactivated
            at any time.
          </p>
          <label className="mc-label" htmlFor="deactivate-reason">
            Reason
          </label>
          <textarea
            id="deactivate-reason"
            className="mc-input"
            rows={3}
            maxLength={REASON_MAX}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p className="mc-hint">
            Optional. It is kept on her record with who deactivated her and
            when.
          </p>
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
            <button type="button" className="mc-btn-ghost" onClick={close}>
              Keep her active
            </button>
            <button
              type="button"
              className="mc-btn-danger"
              disabled={deactivate.isPending}
              onClick={submit}
            >
              {deactivate.isPending ? "Deactivating…" : "Deactivate her"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
