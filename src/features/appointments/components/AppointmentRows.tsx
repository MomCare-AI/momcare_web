"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Video } from "lucide-react";

import { ApiError } from "@/core/api/request";
import { Face } from "@/shared/faces/Face";
import { useNow } from "@/shared/lib/useNow";
import { formatClock, formatZoned } from "@/shared/lib/zoned";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { Modal } from "@/shared/ui/Modal";

import { appointmentsApi } from "../api";
import {
  useCancel,
  useComplete,
  useNoShow,
  useReschedule,
  useStaffNotes,
} from "../hooks";
import type { Appointment, JoinInfo, Slot } from "../types";
import {
  hasStarted,
  isOpen,
  JOIN_REFUSALS,
  STATUS_BADGE,
  zoneFor,
} from "../words";
import { SlotPicker } from "./SlotPicker";
import { StaffFace } from "./StaffFace";
import s from "./visits.module.css";

type Zone = {
  hospitalZone: string | null;
  locations: { id: string; timezone: string }[] | undefined;
};

const message = (e: unknown, fallback: string) =>
  e instanceof Error ? e.message : fallback;

function CancelModal({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const cancel = useCancel();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Cancel this appointment"
      subtitle="The slot becomes free again. The reason is kept with the appointment."
    >
      <label className="mc-label" htmlFor="appt-cancel-reason">
        Reason (optional)
      </label>
      <textarea
        id="appt-cancel-reason"
        className="mc-input"
        rows={3}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div className="mc-modal-actions mt-4">
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Keep it
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={cancel.isPending}
          onClick={() =>
            cancel.mutate(
              { id: a.id, reason },
              {
                onSuccess: onClose,
                onError: (e) => setError(message(e, "Could not cancel.")),
              }
            )
          }
        >
          {cancel.isPending ? "Cancelling…" : "Cancel appointment"}
        </button>
      </div>
    </Modal>
  );
}

function NotesModal({ a, onClose }: { a: Appointment; onClose: () => void }) {
  const save = useStaffNotes();
  const [notes, setNotes] = useState(a.staff_notes);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Notes for the care team"
      subtitle="Staff only. She never sees these."
    >
      <label className="mc-label" htmlFor="appt-notes">
        Notes
      </label>
      <textarea
        id="appt-notes"
        className="mc-input"
        rows={5}
        maxLength={2000}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div className="mc-modal-actions mt-4">
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              { id: a.id, notes },
              {
                onSuccess: onClose,
                onError: (e) =>
                  setError(message(e, "Could not save the notes.")),
              }
            )
          }
        >
          {save.isPending ? "Saving…" : "Save notes"}
        </button>
      </div>
    </Modal>
  );
}

function RescheduleModal({
  a,
  zone,
  onClose,
}: {
  a: Appointment;
  zone: Zone;
  onClose: () => void;
}) {
  const move = useReschedule();
  const [slot, setSlot] = useState<Slot | null>(null);
  const [reason, setReason] = useState("");
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const video = slot?.mode === "video";
  return (
    <Modal
      open
      onClose={onClose}
      title="Move this appointment"
      subtitle="The old time is kept in her history as moved, and the new one is booked in the same step."
    >
      <SlotPicker
        value={slot}
        onChange={setSlot}
        hospitalZone={zone.hospitalZone}
        locations={zone.locations}
      />
      <div style={{ marginTop: 14 }}>
        <label className="mc-label" htmlFor="appt-move-reason">
          Reason (optional)
        </label>
        <textarea
          id="appt-move-reason"
          className="mc-input"
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {video && (
        <label className="mc-check" style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => setTerms(e.target.checked)}
          />
          <span>
            She has agreed to a video visit: it is not recorded and it is not
            for an emergency.
          </span>
        </label>
      )}
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div className="mc-modal-actions mt-4">
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!slot || (video && !terms) || move.isPending}
          onClick={() =>
            slot &&
            move.mutate(
              {
                id: a.id,
                slot: slot.id,
                reason,
                videoTermsAcknowledged: video && terms,
              },
              {
                onSuccess: onClose,
                onError: (e) =>
                  setError(message(e, "Could not move the appointment.")),
              }
            )
          }
        >
          {move.isPending ? "Moving…" : "Move appointment"}
        </button>
      </div>
    </Modal>
  );
}

function JoinModal({
  a,
  tz,
  onClose,
}: {
  a: Appointment;
  tz: string | null;
  onClose: () => void;
}) {
  const [info, setInfo] = useState<JoinInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const open = async () => {
    setBusy(true);
    setError(null);
    try {
      setInfo(await appointmentsApi.join(a.id));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : undefined;
      setError(
        (code && JOIN_REFUSALS[code]) || message(e, "Could not open the call.")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Video call"
      subtitle={`${a.patient_name} · ${formatZoned(a.starts_at, tz)}`}
    >
      {!info && (
        <>
          <p className="mc-modal-text">
            Opening the link is logged. It is not recorded, and it is not for an
            emergency: if she needs help now, use the emergency button instead.
          </p>
          {error && (
            <div className="mc-alert mc-alert-error" role="alert">
              {error}
            </div>
          )}
          <div className="mc-modal-actions mt-4">
            <button type="button" className="mc-btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="mc-btn"
              disabled={busy}
              onClick={() => void open()}
            >
              {busy ? "Opening…" : "Get the call link"}
            </button>
          </div>
        </>
      )}
      {info && (
        <>
          {info.demo_service && (
            <div className="mc-alert" role="note" style={{ marginBottom: 12 }}>
              This is a free demonstration video service. Do not use it for real
              care.
            </div>
          )}
          {info.join_url ? (
            <a
              className="mc-btn"
              href={info.join_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open the call
            </a>
          ) : (
            <p style={{ margin: 0, fontSize: 14 }}>
              There is no video link for this visit: call her by phone.
            </p>
          )}
          <p className="mc-hint" style={{ marginTop: 12 }}>
            {info.instructions}
          </p>
          <p className="mc-hint">{info.limits}</p>
          <p className="mc-hint">
            Open from {formatClock(info.opens_at, tz)} to{" "}
            {formatClock(info.closes_at, tz)}. Not recorded.
          </p>
          <div className="mc-modal-actions mt-4">
            <button type="button" className="mc-btn-ghost" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

/** In person or by video, said in words; a video call also stands out. */
export function Mode({ video }: { video: boolean }) {
  return (
    <span className={s.mode} data-video={video || undefined}>
      {video && <Video size={15} strokeWidth={1.9} aria-hidden />}
      {video ? "Video call" : "In person"}
    </span>
  );
}

type Dialog =
  "cancel" | "notes" | "move" | "join" | "no-show" | "complete" | null;

export function AppointmentRow({
  a,
  zone,
  myStaffId,
  showPatient = true,
}: {
  a: Appointment;
  zone: Zone;
  /** The signed-in clinician's staff id: only they may open their own video visits. */
  myStaffId?: string;
  showPatient?: boolean;
}) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [error, setError] = useState<string | null>(null);
  const noShow = useNoShow();
  const complete = useComplete();
  const tz = zoneFor(zone.locations, a.location_id, zone.hospitalZone);
  const booked = isOpen(a.status);
  const now = useNow();
  const started = hasStarted(a.starts_at, now);
  const inWindow =
    !!a.join_window &&
    now >= new Date(a.join_window.opens_at).getTime() &&
    now <= new Date(a.join_window.closes_at).getTime();
  const canJoin =
    booked &&
    a.mode === "video" &&
    inWindow &&
    (!myStaffId || myStaffId === a.staff_id);
  const close = () => setDialog(null);
  const onFail = (e: unknown) => {
    setError(message(e, "That did not go through."));
    close();
  };

  const when = formatZoned(a.starts_at, tz);

  return (
    <div className={s.row} id={`visit-${a.id}`}>
      <div className={s.time}>
        <b>{when.split(", ")[1]}</b>
        <span>to {formatClock(a.ends_at, tz)}</span>
        <span>{when.split(", ")[0]}</span>
      </div>
      <div className={s.who}>
        {showPatient && <Face id={a.patient_id} size={46} />}
        <div>
          {showPatient && (
            <div>
              <Link
                href={`/dashboard/patients/${a.patient_id}`}
                className={s.name}
              >
                {a.patient_name}
              </Link>{" "}
              {a.mrn && <span className={s.quiet}>MRN {a.mrn}</span>}
            </div>
          )}
          <div className={s.kind}>
            {a.appointment_type_display}
            <Mode video={a.mode === "video"} />
          </div>
          {a.reason && <div className={s.said}>“{a.reason}”</div>}
          {a.status === "cancelled" && a.cancel_reason && (
            <div className={s.said}>Cancelled: {a.cancel_reason}</div>
          )}
          {a.staff_notes && (
            <div className={s.quiet}>Notes: {a.staff_notes}</div>
          )}
          {error && (
            <div className="mc-field-error" role="alert">
              {error}
            </div>
          )}
        </div>
      </div>
      <div className={s.facts}>
        <StaffFace staffId={a.staff_id} name={a.staff_name} size={36} />
        <span>
          <b>{a.staff_name}</b>
          {a.location_name}
        </span>
      </div>
      <span
        className={`mc-badge ${STATUS_BADGE[a.status]} ${s.state}`}
        data-status={a.status}
      >
        {a.status_display}
      </span>
      <div className={s.buttons}>
        {canJoin && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            onClick={() => setDialog("join")}
          >
            <Video size={16} strokeWidth={1.9} aria-hidden />
            Join call
          </button>
        )}
        {booked && started && (
          <>
            <button
              type="button"
              className={`mc-btn mc-btn-sm ${s.done}`}
              disabled={complete.isPending}
              onClick={() => {
                setError(null);
                complete.mutate(a.id, { onError: onFail });
              }}
            >
              <Check size={16} strokeWidth={1.9} aria-hidden />
              Mark done
            </button>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setDialog("no-show")}
            >
              Did not attend
            </button>
          </>
        )}
        {booked && !started && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setDialog("move")}
          >
            Move
          </button>
        )}
        {booked && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setDialog("cancel")}
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => setDialog("notes")}
        >
          {a.staff_notes ? "Edit notes" : "Add notes"}
        </button>
      </div>

      {dialog === "cancel" && <CancelModal a={a} onClose={close} />}
      {dialog === "notes" && <NotesModal a={a} onClose={close} />}
      {dialog === "move" && (
        <RescheduleModal a={a} zone={zone} onClose={close} />
      )}
      {dialog === "join" && <JoinModal a={a} tz={tz} onClose={close} />}
      <ConfirmDialog
        open={dialog === "no-show"}
        title="Mark as did not attend"
        message={`Record that ${a.patient_name} did not come to this visit. This cannot be undone.`}
        confirmLabel="Did not attend"
        busy={noShow.isPending}
        onConfirm={() => {
          setError(null);
          noShow.mutate(a.id, { onSuccess: close, onError: onFail });
        }}
        onClose={close}
      />
    </div>
  );
}

export function AppointmentRows({
  items,
  zone,
  myStaffId,
  showPatient = true,
}: {
  items: Appointment[];
  zone: Zone;
  myStaffId?: string;
  showPatient?: boolean;
}) {
  return (
    <>
      {items.map((a) => (
        <AppointmentRow
          key={a.id}
          a={a}
          zone={zone}
          myStaffId={myStaffId}
          showPatient={showPatient}
        />
      ))}
    </>
  );
}
