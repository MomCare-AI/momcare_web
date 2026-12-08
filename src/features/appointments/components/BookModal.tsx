"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import {
  PatientSearch,
  type PatientRef,
} from "@/features/patients/components/PatientSearch";
import { Modal } from "@/shared/ui/Modal";

import { useBook } from "../hooks";
import type { AppointmentType, Slot } from "../types";
import { TYPES } from "../words";
import { SlotPicker } from "./SlotPicker";

/** Book a free slot for a patient: the clinician's side of what her app does for herself. */
export function BookModal({
  patient: fixed,
  hospitalZone,
  locations,
  onClose,
}: {
  patient?: PatientRef;
  hospitalZone: string | null;
  locations: { id: string; timezone: string }[] | undefined;
  onClose: () => void;
}) {
  const book = useBook();
  const [patient, setPatient] = useState<PatientRef | null>(fixed ?? null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [type, setType] = useState<AppointmentType | "">("");
  const [reason, setReason] = useState("");
  const [terms, setTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const needsType = !!slot && !slot.appointment_type;
  const isVideo = slot?.mode === "video";
  const ready =
    !!patient && !!slot && (!needsType || !!type) && (!isVideo || terms);

  const submit = () => {
    if (!patient || !slot) return;
    setError(null);
    setFields({});
    book.mutate(
      {
        slot: slot.id,
        patient: patient.id,
        appointment_type: needsType ? type : "",
        reason,
        videoTermsAcknowledged: isVideo && terms,
      },
      {
        onSuccess: onClose,
        onError: (e) => {
          setError(
            e instanceof Error ? e.message : "Could not book this appointment."
          );
          if (e instanceof ApiError) setFields(e.fields);
        },
      }
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Book an appointment"
      subtitle="Pick a free slot. She sees it in her app and is reminded the day before."
    >
      <label className="mc-label" htmlFor="book-patient">
        Patient <span className="mc-req">*</span>
      </label>
      {fixed ? (
        <div className="mc-row">
          <div className="mc-row-main">
            <div className="mc-row-title">{fixed.name}</div>
          </div>
        </div>
      ) : (
        <PatientSearch
          id="book-patient"
          value={patient}
          onChange={setPatient}
        />
      )}
      {fields.patient && (
        <div className="mc-field-error">{fields.patient[0]}</div>
      )}

      <div style={{ marginTop: 14 }}>
        <SlotPicker
          value={slot}
          onChange={setSlot}
          hospitalZone={hospitalZone}
          locations={locations}
        />
        {fields.slot && <div className="mc-field-error">{fields.slot[0]}</div>}
      </div>

      {needsType && (
        <div style={{ marginTop: 14 }}>
          <label className="mc-label" htmlFor="book-type">
            Type of visit <span className="mc-req">*</span>
          </label>
          <select
            id="book-type"
            className="mc-input"
            value={type}
            onChange={(e) => setType(e.target.value as AppointmentType | "")}
          >
            <option value="">Choose…</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          {fields.appointment_type && (
            <div className="mc-field-error">{fields.appointment_type[0]}</div>
          )}
        </div>
      )}

      <div style={{ marginTop: 14 }}>
        <label className="mc-label" htmlFor="book-reason">
          Reason (optional)
        </label>
        <textarea
          id="book-reason"
          className="mc-input"
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>

      {isVideo && (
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
      {fields.video_terms_acknowledged && (
        <div className="mc-field-error">
          {fields.video_terms_acknowledged[0]}
        </div>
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
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 16,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!ready || book.isPending}
          onClick={submit}
        >
          {book.isPending ? "Booking…" : "Book appointment"}
        </button>
      </div>
    </Modal>
  );
}
