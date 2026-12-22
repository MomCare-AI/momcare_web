"use client";

import { ListChecks, UsersRound } from "lucide-react";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Face } from "@/shared/faces/Face";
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
import s from "./tasks.module.css";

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
          <div className={s.facts}>
            <div>
              {h.from_staff ? (
                <Face kind="staff" id={h.from_staff.user_id} size={40} />
              ) : (
                <span className={s.anyone} aria-hidden>
                  <UsersRound size={18} strokeWidth={1.9} />
                </span>
              )}
              <span>
                <span>From</span>
                {h.from_staff?.name ?? "a former staff member"}
              </span>
            </div>
            <div>
              {h.to_staff ? (
                <Face kind="staff" id={h.to_staff.user_id} size={40} />
              ) : (
                <span className={s.anyone} aria-hidden>
                  <UsersRound size={18} strokeWidth={1.9} />
                </span>
              )}
              <span>
                <span>To</span>
                {h.to_staff ? h.to_staff.name : "whoever takes the next shift"}
              </span>
            </div>
            <div>
              <span>
                <span>Shift</span>
                {formatZoned(h.shift_start, zone)} to{" "}
                {formatZoned(h.shift_end, zone)}
              </span>
            </div>
            <div>
              <span>
                <span className={`mc-badge ${HANDOVER_STATUS_BADGE[h.status]}`}>
                  {HANDOVER_STATUS_LABEL[h.status]}
                </span>
                {h.submitted_at && (
                  <span>Submitted {formatZoned(h.submitted_at, zone)}</span>
                )}
                {h.acknowledged_at && (
                  <span>
                    Acknowledged {formatZoned(h.acknowledged_at, zone)}
                    {h.acknowledged_by ? ` by ${h.acknowledged_by.name}` : ""}
                  </span>
                )}
              </span>
            </div>
          </div>
          {h.note && <p className={s.note}>{h.note}</p>}

          <h3 className="mc-card-title" style={{ margin: "18px 0 10px" }}>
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
                className={s.patient}
              >
                <div className={s.patientName}>
                  {item.patient ? (
                    <>
                      <Face id={item.patient.id} size={44} />
                      <PatientLink patient={item.patient} />
                    </>
                  ) : (
                    "A patient"
                  )}
                </div>
                <div className={s.parts}>
                  {PARTS.map(([key, label]) =>
                    item[key] ? (
                      <div key={key} className={s.part}>
                        <b>{label}</b>
                        {item[key]}
                      </div>
                    ) : null
                  )}
                </div>
                {item.tasks.length > 0 && (
                  <ul className={s.openTasks}>
                    {item.tasks.map((t) => (
                      <li key={t.id}>
                        <ListChecks size={16} strokeWidth={1.9} aria-hidden />
                        <span>
                          {t.title} ({PRIORITY_LABEL[t.priority].toLowerCase()},{" "}
                          {STATUS_LABEL[t.status].toLowerCase()}
                          {t.due_at
                            ? `, due ${formatZoned(t.due_at, zone)}`
                            : ""}
                          )
                        </span>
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
          <div className="mc-modal-actions mt-4">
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
