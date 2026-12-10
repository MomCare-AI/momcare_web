"use client";

import { useState } from "react";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import { keepDigits } from "@/shared/lib/validation";
import { isoToZonedInput } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useRecordCheck } from "../hooks";
import {
  NOTES_MAX,
  REFERENCE_DEVICE_MAX,
  METHODS,
  STANDARD_NOTE,
  buildCheck,
  checkProblem,
  emptyForm,
  type CheckForm,
} from "../words";
import { nowInput } from "@/shared/lib/inputDates";

/** A cuff measurement taken beside her band. The server pairs it with the band's window of readings. */
export function RecordCheckModal({
  zone,
  onClose,
  onSaved,
}: {
  zone: string | null;
  onClose: () => void;
  onSaved: (matched: boolean) => void;
}) {
  const devices = useDevices();
  const record = useRecordCheck();
  const [f, setF] = useState<CheckForm>(() =>
    emptyForm(isoToZonedInput(new Date().toISOString(), zone))
  );
  const [problem, setProblem] = useState<string | null>(null);
  const set = (p: Partial<CheckForm>) => setF((x) => ({ ...x, ...p }));
  const onBands = (devices.data ?? []).filter((d) => d.status === "assigned");

  const submit = () => {
    const p = checkProblem(f, zone);
    setProblem(p);
    if (p) return;
    record.mutate(buildCheck(f, zone), {
      onSuccess: (c) => onSaved(c.match_status === "matched"),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Record a cuff check"
      subtitle="Measure her with a reference cuff while she wears the band, then enter it here. Differences are band minus cuff."
    >
      <div className="mc-grid-even">
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="mc-label" htmlFor="cc-device">
            Band <span className="mc-req">*</span>
          </label>
          <select
            id="cc-device"
            className="mc-input"
            value={f.device}
            onChange={(e) => set({ device: e.target.value })}
          >
            <option value="">Choose a band on a patient</option>
            {onBands.map((d) => (
              <option key={d.id} value={d.id}>
                {d.serial_number}
                {d.wearer_name ? ` · ${d.wearer_name}` : ""}
              </option>
            ))}
          </select>
          {devices.isSuccess && onBands.length === 0 && (
            <span className="mc-hint">
              No band is on a patient now, so there is nothing to check.
            </span>
          )}
        </div>
        <div>
          <label className="mc-label" htmlFor="cc-when">
            When the cuff measured her <span className="mc-req">*</span>
          </label>
          <input
            id="cc-when"
            type="datetime-local"
            className="mc-input"
            value={f.measuredAt}
            max={nowInput()}
            onChange={(e) => set({ measuredAt: e.target.value })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="cc-method">
            How it was measured
          </label>
          <select
            id="cc-method"
            className="mc-input"
            value={f.method}
            onChange={(e) =>
              set({ method: e.target.value as CheckForm["method"] })
            }
          >
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="mc-label" htmlFor="cc-cuff">
            Which cuff (make and model) <span className="mc-req">*</span>
          </label>
          <input
            id="cc-cuff"
            className="mc-input"
            maxLength={REFERENCE_DEVICE_MAX}
            value={f.referenceDevice}
            onChange={(e) => set({ referenceDevice: e.target.value })}
          />
          <span className="mc-hint">
            Ideally one on a validated-devices list.
          </span>
        </div>
        <div>
          <label className="mc-label" htmlFor="cc-sys">
            Systolic pressure (mmHg)
          </label>
          <input
            maxLength={6}
            id="cc-sys"
            className="mc-input"
            inputMode="numeric"
            value={f.systolic}
            onChange={(e) => set({ systolic: keepDigits(e.target.value) })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="cc-dia">
            Diastolic pressure (mmHg)
          </label>
          <input
            maxLength={6}
            id="cc-dia"
            className="mc-input"
            inputMode="numeric"
            value={f.diastolic}
            onChange={(e) => set({ diastolic: keepDigits(e.target.value) })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="cc-hr">
            Pulse (beats a minute)
          </label>
          <input
            maxLength={6}
            id="cc-hr"
            className="mc-input"
            inputMode="numeric"
            value={f.heartRate}
            onChange={(e) => set({ heartRate: keepDigits(e.target.value) })}
          />
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label className="mc-label" htmlFor="cc-notes">
            Notes
          </label>
          <textarea
            id="cc-notes"
            className="mc-input"
            rows={3}
            maxLength={NOTES_MAX}
            value={f.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
        </div>
      </div>
      <p className="mc-hint" style={{ marginTop: 10 }}>
        Give the blood pressure, the pulse or both. {STANDARD_NOTE}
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
      {record.isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {record.error instanceof Error
            ? record.error.message
            : "Could not save the check."}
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
          disabled={record.isPending}
          onClick={submit}
        >
          {record.isPending ? "Saving…" : "Save the check"}
        </button>
      </div>
    </Modal>
  );
}
