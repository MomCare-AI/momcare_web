"use client";

import Link from "next/link";
import { useState } from "react";

import { formatZoned } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useCase } from "../hooks";
import {
  SEVERITY_BADGE,
  SIDE_LABEL,
  SOURCE_LABEL,
  STATUS_BADGE,
  ageText,
  canCancel,
  canClose,
  cancelText,
  etaText,
  responseText,
  whoText,
} from "../words";
import { CaseActionForm, type CaseAction } from "./CaseActionForm";
import { CaseNotes } from "./CaseNotes";

/** One emergency: where it stands, where she is, every step so far, the notes, and the two things the hospital may do. */
export function CaseModal({
  id,
  zone,
  onClose,
  onNotice,
}: {
  id: string;
  zone: string | null;
  onClose: () => void;
  onNotice: (text: string) => void;
}) {
  const q = useCase(id);
  const [action, setAction] = useState<CaseAction | null>(null);
  const c = q.data;

  return (
    <Modal
      open
      onClose={onClose}
      title={c ? whoText(c) : "Emergency case"}
      subtitle={c ? SOURCE_LABEL[c.source] : undefined}
    >
      {q.isPending ? (
        <RowSkeleton count={3} />
      ) : q.isError || !c ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {q.error instanceof Error
            ? q.error.message
            : "Could not load this case."}
        </p>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          <div>
            <span className={STATUS_BADGE[c.status]}>{c.status_label}</span>{" "}
            <span className={SEVERITY_BADGE[c.severity]}>
              {c.severity_label}
            </span>
            {c.patient && (
              <>
                {" "}
                <Link
                  href={`/dashboard/patients/${c.patient.id}`}
                  className="mc-btn-ghost mc-btn-sm"
                >
                  Her record
                </Link>
              </>
            )}
          </div>

          <section aria-label="Where it stands">
            <h3 className="mc-label">Where it stands</h3>
            {c.responder ? (
              <div className="mc-meta">
                Responder: {c.responder.name}
                {c.ambulance
                  ? ` · ${c.ambulance.registration_number} (${c.ambulance.vehicle_type_label})`
                  : ""}
              </div>
            ) : c.status === "requested" ? (
              <div className="mc-meta">
                No NGO has accepted yet. It was offered to {c.offered_to_ngos}{" "}
                {c.offered_to_ngos === 1 ? "NGO" : "NGOs"} covering her area.
              </div>
            ) : null}
            {c.transport_escalated_at && (
              <p className="mc-alert mc-alert-notice">
                No NGO accepted in time. Please arrange transport yourselves;
                the case stays open in case one still accepts.
              </p>
            )}
            {etaText(c) && <div className="mc-meta">{etaText(c)}</div>}
            {c.eta?.ambulance_position && (
              <div className="mc-meta">
                Ambulance last seen{" "}
                {ageText(c.eta.last_fix_age_seconds) ??
                  formatZoned(c.eta.ambulance_position.recorded_at, zone)}
                .
              </div>
            )}
            {c.destination_hospital && (
              <div className="mc-meta">
                Taking her to {c.destination_hospital.name}.
              </div>
            )}
            {responseText(c.response_times) && (
              <div className="mc-hint">{responseText(c.response_times)}</div>
            )}
            {cancelText(c) && <div className="mc-meta">{cancelText(c)}</div>}
            {c.outcome_note && (
              <div className="mc-meta">Outcome: {c.outcome_note}</div>
            )}
          </section>

          <section aria-label="Where she is">
            <h3 className="mc-label">Where she is</h3>
            {c.location ? (
              <>
                {c.location.address && (
                  <div className="mc-meta">{c.location.address}</div>
                )}
                {c.location.latitude !== null &&
                c.location.longitude !== null ? (
                  <div className="mc-meta">
                    {c.location.latitude}, {c.location.longitude}
                    {c.location.accuracy_m !== null
                      ? ` (within ${c.location.accuracy_m} m)`
                      : ""}
                    {c.location.updated_at
                      ? ` · updated ${formatZoned(c.location.updated_at, zone)}`
                      : ""}
                  </div>
                ) : (
                  <div className="mc-hint">No coordinates were given.</div>
                )}
              </>
            ) : (
              <div className="mc-hint">No location is on this case.</div>
            )}
            {c.callback_phone && (
              <div className="mc-meta">Call her on {c.callback_phone}</div>
            )}
            <div className="mc-hint">
              Sharing her location: {c.location_consent.label}.
            </div>
          </section>

          <section aria-label="Every step">
            <h3 className="mc-label">Every step</h3>
            {c.events && c.events.length > 0 ? (
              <div className="mc-rows">
                {c.events.map((e) => (
                  <article
                    key={e.id}
                    className="mc-row"
                    aria-label={e.type_label}
                  >
                    <div className="mc-main">
                      <div className="mc-title">{e.type_label}</div>
                      <div className="mc-meta">
                        {SIDE_LABEL[e.side] ?? e.side} ·{" "}
                        {formatZoned(e.at, zone)}
                      </div>
                      {e.note && <div className="mc-hint">{e.note}</div>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mc-hint">No steps are recorded yet.</div>
            )}
          </section>

          <CaseNotes
            caseId={c.id}
            hasResponder={c.responder !== null}
            zone={zone}
          />

          {action ? (
            <CaseActionForm
              c={c}
              action={action}
              onBack={() => setAction(null)}
              onDone={(text) => {
                setAction(null);
                onNotice(text);
                onClose();
              }}
            />
          ) : (
            (canClose(c) || canCancel(c)) && (
              <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
              >
                {canCancel(c) && (
                  <button
                    type="button"
                    className="mc-btn-ghost"
                    onClick={() => setAction("cancel")}
                  >
                    Cancel the case
                  </button>
                )}
                {canClose(c) && (
                  <button
                    type="button"
                    className="mc-btn-dark"
                    onClick={() => setAction("close")}
                  >
                    Close the case
                  </button>
                )}
              </div>
            )
          )}
        </div>
      )}
    </Modal>
  );
}
