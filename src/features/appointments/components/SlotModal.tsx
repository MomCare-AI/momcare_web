"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import { useNow } from "@/shared/lib/useNow";
import { isoToZonedInput, zonedInputToIso } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useCreateSlot, useUpdateSlot } from "../hooks";
import type {
  AppointmentMode,
  AppointmentType,
  Slot,
  SlotInput,
} from "../types";
import { MODES, TYPES, zoneFor } from "../words";

export interface StaffChoice {
  id: string;
  name: string;
}
export interface LocationChoice {
  id: string;
  name: string;
  timezone: string;
}

const MAX_HOURS = 12;

/** A window of time a clinician can be booked in, entered on the branch's own clock. */
export function SlotModal({
  slot,
  locations,
  staff,
  askWho,
  hospitalZone,
  onClose,
}: {
  slot?: Slot;
  locations: LocationChoice[];
  staff: StaffChoice[];
  /** A hospital admin names the clinician; a clinician always makes their own. */
  askWho: boolean;
  hospitalZone: string | null;
  onClose: () => void;
}) {
  const now = useNow();
  const create = useCreateSlot();
  const update = useUpdateSlot();
  const [location, setLocation] = useState(
    slot?.location_id ?? locations[0]?.id ?? ""
  );
  const tz = zoneFor(locations, location, hospitalZone);
  const [who, setWho] = useState(slot?.staff_id ?? "");
  const [start, setStart] = useState(
    slot ? isoToZonedInput(slot.starts_at, tz) : ""
  );
  const [end, setEnd] = useState(slot ? isoToZonedInput(slot.ends_at, tz) : "");
  const [type, setType] = useState<AppointmentType | "">(
    slot?.appointment_type ?? ""
  );
  const [mode, setMode] = useState<AppointmentMode>(slot?.mode ?? "in_person");
  const [notes, setNotes] = useState(slot?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  const startIso = zonedInputToIso(start, tz);
  const endIso = zonedInputToIso(end, tz);
  let problem: string | null = null;
  if (startIso && endIso) {
    const hours =
      (new Date(endIso).getTime() - new Date(startIso).getTime()) / 3_600_000;
    if (hours <= 0) problem = "The slot must end after it starts.";
    else if (hours > MAX_HOURS)
      problem = `A slot can be at most ${MAX_HOURS} hours long.`;
    else if (!slot && new Date(startIso).getTime() <= now)
      problem = "A new slot must start in the future.";
  }
  const ready =
    !!location && !!startIso && !!endIso && !problem && (!askWho || !!who);
  const busy = create.isPending || update.isPending;

  const submit = () => {
    if (!startIso || !endIso) return;
    setError(null);
    setFields({});
    const input: SlotInput = {
      location,
      staff: askWho ? who : "",
      starts_at: startIso,
      ends_at: endIso,
      appointment_type: type,
      mode,
      notes,
    };
    const onError = (e: unknown) => {
      setError(e instanceof Error ? e.message : "Could not save this slot.");
      if (e instanceof ApiError) setFields(e.fields);
    };
    if (slot) {
      // Only what changed, so a branch move is never sent by accident.
      const changes: Partial<SlotInput> = {};
      if (location !== slot.location_id) changes.location = location;
      if (askWho && who && who !== slot.staff_id) changes.staff = who;
      if (startIso !== new Date(slot.starts_at).toISOString())
        changes.starts_at = startIso;
      if (endIso !== new Date(slot.ends_at).toISOString())
        changes.ends_at = endIso;
      if (type !== slot.appointment_type) changes.appointment_type = type;
      if (mode !== slot.mode) changes.mode = mode;
      if (notes.trim() !== slot.notes) changes.notes = notes.trim();
      if (Object.keys(changes).length === 0) return onClose();
      update.mutate({ id: slot.id, changes }, { onSuccess: onClose, onError });
    } else {
      create.mutate(input, { onSuccess: onClose, onError });
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={slot ? "Edit this slot" : "Add availability"}
      subtitle="Times are on the clock of the branch you choose. A booked slot cannot be changed: cancel the appointment first."
    >
      <label className="mc-label" htmlFor="slot-location">
        Branch <span className="mc-req">*</span>
      </label>
      <select
        id="slot-location"
        className="mc-input"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      {fields.location && (
        <div className="mc-field-error">{fields.location[0]}</div>
      )}

      {askWho && (
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="slot-staff">
            Clinician <span className="mc-req">*</span>
          </label>
          <select
            id="slot-staff"
            className="mc-input"
            value={who}
            onChange={(e) => setWho(e.target.value)}
          >
            <option value="">Choose…</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          {fields.staff && (
            <div className="mc-field-error">{fields.staff[0]}</div>
          )}
        </div>
      )}

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="slot-start">
            Starts <span className="mc-req">*</span>
          </label>
          <input
            id="slot-start"
            type="datetime-local"
            className="mc-input"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          {fields.starts_at && (
            <div className="mc-field-error">{fields.starts_at[0]}</div>
          )}
        </div>
        <div>
          <label className="mc-label" htmlFor="slot-end">
            Ends <span className="mc-req">*</span>
          </label>
          <input
            id="slot-end"
            type="datetime-local"
            className="mc-input"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
          {fields.ends_at && (
            <div className="mc-field-error">{fields.ends_at[0]}</div>
          )}
        </div>
      </div>
      {problem && <div className="mc-field-error">{problem}</div>}
      <p className="mc-hint">Clock: {tz ?? "this device"}</p>

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="slot-type">
            Kind of visit
          </label>
          <select
            id="slot-type"
            className="mc-input"
            value={type}
            onChange={(e) => setType(e.target.value as AppointmentType | "")}
          >
            <option value="">Any kind</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mc-label" htmlFor="slot-mode">
            How
          </label>
          <select
            id="slot-mode"
            className="mc-input"
            value={mode}
            onChange={(e) => setMode(e.target.value as AppointmentMode)}
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          {fields.mode && (
            <div className="mc-field-error">{fields.mode[0]}</div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="slot-notes">
          Note (optional)
        </label>
        <input
          id="slot-notes"
          className="mc-input"
          maxLength={300}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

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
          disabled={!ready || busy}
          onClick={submit}
        >
          {busy ? "Saving…" : slot ? "Save changes" : "Add slot"}
        </button>
      </div>
    </Modal>
  );
}
