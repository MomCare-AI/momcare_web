"use client";

import { useState } from "react";

import { ApiError } from "@/core/api/request";
import { addDays, formatClock, formatZoned, todayIn } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";
import { SelectField } from "@/shared/ui/SelectField";

import { useOpenWeeklySchedule, usePreviewWeeklySchedule } from "../hooks";
import type {
  AppointmentMode,
  AppointmentType,
  WeeklyScheduleInput,
  WeeklyScheduleResult,
} from "../types";
import { MODES, TYPES, zoneFor } from "../words";
import type { LocationChoice, StaffChoice } from "./SlotModal";

/** 0 = Monday, as the server counts them. */
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60];
const DEFAULT_WEEKS = 4;
const MAX_DAYS = 8 * 7;
const FIRST_SHOWN = 5;

const tooMany = (n: unknown) =>
  `That is too many times to open at once${
    typeof n === "number" ? ` (${n} asked for)` : ""
  }. Choose fewer days, a shorter date range or longer slots.`;

const TELECONSULT_OFF =
  "Video visits are switched off for this hospital. Choose in person, or ask your platform administrator.";

/** Whole days from one "YYYY-MM-DD" to another. */
const daysBetween = (a: string, b: string) =>
  Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000
  );

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

/** Weeks of slots from one pattern: the days, the hours and the slot length, on the branch's clock. */
export function WeeklyScheduleModal({
  locations,
  staff,
  askWho,
  hospitalZone,
  onClose,
  onOpened,
}: {
  locations: LocationChoice[];
  staff: StaffChoice[];
  /** A hospital admin must name the clinician; a clinician always opens their own. */
  askWho: boolean;
  hospitalZone: string | null;
  onClose: () => void;
  onOpened: (result: WeeklyScheduleResult) => void;
}) {
  const preview = usePreviewWeeklySchedule();
  const open = useOpenWeeklySchedule();
  const [location, setLocation] = useState(locations[0]?.id ?? "");
  const tz = zoneFor(locations, location, hospitalZone);
  const today = todayIn(tz);
  const [who, setWho] = useState("");
  const [type, setType] = useState<AppointmentType | "">("");
  const [mode, setMode] = useState<AppointmentMode>("in_person");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [slotMinutes, setSlotMinutes] = useState(30);
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(addDays(today, DEFAULT_WEEKS * 7));
  const [counted, setCounted] = useState<WeeklyScheduleResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  /** Any change makes the last count stale: it must be counted again before opening. */
  const changed =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setCounted(null);
    };

  let problem: string | null = null;
  if (days.length === 0) problem = "Choose at least one day of the week.";
  else if (!startTime || !endTime || endTime <= startTime)
    problem = "The day must end after it starts.";
  else if (!fromDate || !toDate || toDate < fromDate)
    problem = "The last date must be on or after the first.";
  else if (daysBetween(fromDate, toDate) >= MAX_DAYS)
    problem = "A schedule can cover at most 8 weeks at a time.";

  /** An admin names the clinician: left out, the slots would be the admin's own. */
  const ready = !!location && !problem && (!askWho || !!who);
  const busy = preview.isPending || open.isPending;

  const input = (): WeeklyScheduleInput => ({
    location,
    staff: askWho ? who : "",
    appointment_type: type,
    mode,
    days_of_week: days,
    start_time: startTime,
    end_time: endTime,
    slot_minutes: slotMinutes,
    from_date: fromDate,
    to_date: toDate,
  });

  const onError = (e: unknown) => {
    if (e instanceof ApiError && e.code === "too_many_slots") {
      setError(
        tooMany((e.body as { total_requested?: unknown }).total_requested)
      );
      return;
    }
    if (
      e instanceof ApiError &&
      e.code === "feature_disabled" &&
      (e.body as { feature?: unknown } | null)?.feature === "teleconsult"
    ) {
      setError(TELECONSULT_OFF);
      return;
    }
    setError(e instanceof Error ? e.message : "Could not open these times.");
    if (e instanceof ApiError) setFields(e.fields);
  };

  const runPreview = () => {
    setError(null);
    setFields({});
    setCounted(null);
    preview.mutate(input(), { onSuccess: setCounted, onError });
  };

  const runOpen = () => {
    setError(null);
    setFields({});
    open.mutate(input(), { onSuccess: onOpened, onError });
  };

  const fieldError = (name: string) =>
    fields[name] ? (
      <div className="mc-field-error">{fields[name][0]}</div>
    ) : null;

  return (
    <Modal
      open
      onClose={onClose}
      title="Open a weekly schedule"
      subtitle="Open the same times every week in one go. Times are on the clock of the branch you choose. Times already open are left as they are."
    >
      <label className="mc-label" htmlFor="week-location">
        Branch <span className="mc-req">*</span>
      </label>
      <SelectField
        id="week-location"
        className="mc-input"
        value={location}
        onChange={(e) => changed(setLocation)(e.target.value)}
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </SelectField>
      {fieldError("location")}

      {askWho && (
        <div style={{ marginTop: 12 }}>
          <label className="mc-label" htmlFor="week-staff">
            Clinician <span className="mc-req">*</span>
          </label>
          <SelectField
            id="week-staff"
            className="mc-input"
            value={who}
            onChange={(e) => changed(setWho)(e.target.value)}
          >
            <option value="">Choose…</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          {fieldError("staff")}
        </div>
      )}

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="week-type">
            Kind of visit
          </label>
          <SelectField
            id="week-type"
            className="mc-input"
            value={type}
            onChange={(e) =>
              changed(setType)(e.target.value as AppointmentType | "")
            }
          >
            <option value="">Any kind</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectField>
          {fieldError("appointment_type")}
        </div>
        <div>
          <label className="mc-label" htmlFor="week-mode">
            How
          </label>
          <SelectField
            id="week-mode"
            className="mc-input"
            value={mode}
            onChange={(e) =>
              changed(setMode)(e.target.value as AppointmentMode)
            }
          >
            {MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </SelectField>
          {fieldError("mode")}
        </div>
      </div>

      <div style={{ marginTop: 12 }}>
        <span className="mc-label" id="week-days-label">
          Days of the week <span className="mc-req">*</span>
        </span>
        <div
          className="mc-segmented"
          role="group"
          aria-labelledby="week-days-label"
        >
          {WEEKDAYS.map((label, i) => (
            <button
              key={label}
              type="button"
              className="mc-segment"
              aria-pressed={days.includes(i)}
              onClick={() =>
                changed(setDays)(
                  days.includes(i)
                    ? days.filter((d) => d !== i)
                    : [...days, i].sort((a, b) => a - b)
                )
              }
            >
              {label}
            </button>
          ))}
        </div>
        {fieldError("days_of_week")}
      </div>

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="week-start">
            From (time) <span className="mc-req">*</span>
          </label>
          <input
            id="week-start"
            type="time"
            className="mc-input"
            value={startTime}
            onChange={(e) => changed(setStartTime)(e.target.value)}
          />
          {fieldError("start_time")}
        </div>
        <div>
          <label className="mc-label" htmlFor="week-end">
            Until (time) <span className="mc-req">*</span>
          </label>
          <input
            id="week-end"
            type="time"
            className="mc-input"
            value={endTime}
            onChange={(e) => changed(setEndTime)(e.target.value)}
          />
          {fieldError("end_time")}
        </div>
        <div>
          <label className="mc-label" htmlFor="week-length">
            Each slot
          </label>
          <SelectField
            id="week-length"
            className="mc-input"
            value={String(slotMinutes)}
            onChange={(e) => changed(setSlotMinutes)(Number(e.target.value))}
          >
            {SLOT_LENGTHS.map((m) => (
              <option key={m} value={m}>
                {m} minutes
              </option>
            ))}
          </SelectField>
          {fieldError("slot_minutes")}
        </div>
      </div>

      <div className="mc-grid-even" style={{ marginTop: 12 }}>
        <div>
          <label className="mc-label" htmlFor="week-from">
            First date <span className="mc-req">*</span>
          </label>
          <input
            id="week-from"
            type="date"
            className="mc-input"
            value={fromDate}
            onChange={(e) => changed(setFromDate)(e.target.value)}
          />
          {fieldError("from_date")}
        </div>
        <div>
          <label className="mc-label" htmlFor="week-to">
            Last date <span className="mc-req">*</span>
          </label>
          <input
            id="week-to"
            type="date"
            className="mc-input"
            value={toDate}
            onChange={(e) => changed(setToDate)(e.target.value)}
          />
          {fieldError("to_date")}
        </div>
      </div>
      {problem && <div className="mc-field-error">{problem}</div>}
      <p className="mc-hint">
        Clock: {tz ?? "this device"}. At most 8 weeks at a time.
      </p>

      {counted && (
        <div
          className="mc-alert mc-alert-notice"
          role="status"
          style={{ marginTop: 12 }}
        >
          <div>
            This opens {plural(counted.created, "time")} (skips{" "}
            {counted.skipped_existing} already open, {counted.skipped_past} in
            the past).
          </div>
          {counted.first.length > 0 && (
            <ul className="mt-1.5 list-disc pl-5 tabular-nums">
              {counted.first.slice(0, FIRST_SHOWN).map((t) => (
                <li key={t.starts_at}>
                  {formatZoned(t.starts_at, tz)} – {formatClock(t.ends_at, tz)}
                </li>
              ))}
              {counted.created > FIRST_SHOWN && <li>and more…</li>}
            </ul>
          )}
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
      <div className="mc-modal-actions mt-4">
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={!ready || busy}
          onClick={runPreview}
        >
          {preview.isPending ? "Counting…" : "Preview"}
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!ready || busy || !counted || counted.created === 0}
          onClick={runOpen}
        >
          {open.isPending ? "Opening…" : "Open these times"}
        </button>
      </div>
    </Modal>
  );
}
