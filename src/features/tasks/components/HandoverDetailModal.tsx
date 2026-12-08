"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatZoned } from "@/shared/lib/zoned";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useAcknowledgeHandover,
  useHandover,
  useSubmitHandover,
} from "../hooks";
import type { Handover } from "../types";
import {
  HANDOVER_STATUS_BADGE,
  HANDOVER_STATUS_LABEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  canAcknowledge,
  canEditHandover,
} from "../words";
import { PatientLink } from "./TaskRow";

const PARTS = [
  ["situation", "Situation"],
  ["background", "Background"],
  ["assessment", "Assessment"],
  ["recommendation", "Recommendation"],
] as const;

/** One handover, read patient by patient. Its author may change or submit a draft; its recipient acknowledges it. */
export function HandoverDetailModal({
  id,
  myStaffId,
  zone,
  onClose,
  onEdit,
}: {
  id: string;
  myStaffId: string | null;
  zone: string | null;
  onClose: () => void;
  onEdit: (h: Handover) => void;
}) {
  const q = useHandover(id);
  const submit = useSubmitHandover();
  const acknowledge = useAcknowledgeHandover();
  const [confirming, setConfirming] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);
  const h = q.data;
  const fail = (e: unknown) => {
    setConfirming(false);
    setRefused(refusalMessages(e, "Could not do that."));
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Shift handover"
      subtitle={h?.location?.name}
    >
      {q.isPending ? (
        <RowSkeleton count={3} />
      ) : q.isError || !h ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {q.error instanceof Error
            ? q.error.message
            : "Could not load this handover."}
        </p>
      ) : (
        <>
          <p style={{ margin: "0 0 4px" }}>
            <span className={`mc-badge ${HANDOVER_STATUS_BADGE[h.status]}`}>
              {HANDOVER_STATUS_LABEL[h.status]}
            </span>
          </p>
          <p className="mc-hint" style={{ margin: "0 0 4px" }}>
            Shift {formatZoned(h.shift_start, zone)} to{" "}
            {formatZoned(h.shift_end, zone)}
          </p>
          <p className="mc-hint" style={{ margin: "0 0 4px" }}>
            From {h.from_staff?.name ?? "a former staff member"} to{" "}
            {h.to_staff ? h.to_staff.name : "whoever takes the next shift"}
          </p>
          {h.submitted_at && (
            <p className="mc-hint" style={{ margin: "0 0 4px" }}>
              Submitted {formatZoned(h.submitted_at, zone)}
            </p>
          )}
          {h.acknowledged_at && (
            <p className="mc-hint" style={{ margin: "0 0 4px" }}>
              Acknowledged {formatZoned(h.acknowledged_at, zone)}
              {h.acknowledged_by ? ` by ${h.acknowledged_by.name}` : ""}
            </p>
          )}
          {h.note && <p style={{ margin: "10px 0" }}>{h.note}</p>}

          <h3 className="mc-card-title" style={{ margin: "14px 0 6px" }}>
            Patients ({h.items.length})
          </h3>
          {h.items.length === 0 ? (
            <p className="mc-hint">No patients are listed on this handover.</p>
          ) : (
            h.items.map((item) => (
              <section
                key={item.id}
                role="group"
                aria-label={`Handover for ${item.patient?.name ?? "a patient"}`}
                className="mc-row"
                style={{ display: "block", marginBottom: 10 }}
              >
                <div style={{ marginBottom: 6 }}>
                  <strong>
                    {item.patient ? (
                      <PatientLink patient={item.patient} />
                    ) : (
                      "A patient"
                    )}
                  </strong>
                </div>
                {PARTS.map(([key, label]) =>
                  item[key] ? (
                    <p key={key} style={{ margin: "4px 0" }}>
                      <span className="mc-label" style={{ display: "inline" }}>
                        {label}:
                      </span>{" "}
                      {item[key]}
                    </p>
                  ) : null
                )}
                {item.tasks.length > 0 && (
                  <ul
                    className="mc-hint"
                    style={{ paddingLeft: 18, margin: "6px 0 0" }}
                  >
                    {item.tasks.map((t) => (
                      <li key={t.id}>
                        {t.title} ({PRIORITY_LABEL[t.priority].toLowerCase()},{" "}
                        {STATUS_LABEL[t.status].toLowerCase()}
                        {t.due_at ? `, due ${formatZoned(t.due_at, zone)}` : ""}
                        )
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))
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
              Close
            </button>
            {canEditHandover(h, myStaffId) && (
              <>
                <button
                  type="button"
                  className="mc-btn-ghost"
                  onClick={() => onEdit(h)}
                >
                  Change the draft
                </button>
                <button
                  type="button"
                  className="mc-btn"
                  onClick={() => setConfirming(true)}
                >
                  Submit to the next shift
                </button>
              </>
            )}
            {canAcknowledge(h, myStaffId) && (
              <button
                type="button"
                className="mc-btn"
                disabled={acknowledge.isPending}
                onClick={() => {
                  setRefused([]);
                  acknowledge.mutate(h.id, { onError: fail });
                }}
              >
                {acknowledge.isPending ? "Saving…" : "I have read this"}
              </button>
            )}
          </div>
          <ConfirmDialog
            open={confirming}
            title="Submit this handover?"
            message="Once it is submitted it cannot be changed: if something is wrong you write a new handover."
            confirmLabel="Submit"
            busy={submit.isPending}
            onClose={() => setConfirming(false)}
            onConfirm={() =>
              submit.mutate(h.id, {
                onSuccess: () => setConfirming(false),
                onError: fail,
              })
            }
          />
        </>
      )}
    </Modal>
  );
}
