"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { isoToZonedInput } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useSaveBirth } from "../hooks";
import type { BirthRecord, Complication } from "../types";
import {
  ATTENDANTS,
  COMPLICATIONS,
  DOSES,
  DOSE_ANSWERS,
  MAX_BABIES,
  MODES,
  NOTES_MAX,
  OUTCOMES,
  PLACES,
  SEXES,
  TRI_STATES,
  birthFormFrom,
  birthProblem,
  bornAlive,
  buildBirthInput,
  emptyBaby,
  emptyBirthForm,
  type BabyForm,
  type BirthForm,
} from "../words";
import { nowInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./postnatal.module.css";

/**
 * Record the birth, or correct it within 72 hours. Recording it turns her episode postnatal; it never
 * ends it. A baby on the record can be corrected but never removed.
 */
export function BirthFormModal({
  pregnancyId,
  birth,
  zone,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  /** Given when correcting. */
  birth?: BirthRecord;
  zone: string | null;
  onClose: () => void;
  onSaved: (b: BirthRecord, created: boolean) => void;
}) {
  const correcting = Boolean(birth);
  const save = useSaveBirth(pregnancyId);
  const [now] = useState(() => new Date().toISOString());
  const [f, setF] = useState<BirthForm>(() =>
    birth
      ? birthFormFrom(birth, zone)
      : emptyBirthForm(isoToZonedInput(now, zone))
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const set = <K extends keyof BirthForm>(k: K, v: BirthForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const setBaby = (i: number, changes: Partial<BabyForm>) =>
    setF((p) => ({
      ...p,
      babies: p.babies.map((b, j) => (j === i ? { ...b, ...changes } : b)),
    }));

  const toggleComplication = (c: Complication, on: boolean) =>
    set(
      "complications",
      on ? [...f.complications, c] : f.complications.filter((x) => x !== c)
    );

  const submit = () => {
    setRefused([]);
    const p = birthProblem(f, zone);
    setProblem(p);
    if (p) return;
    save.mutate(buildBirthInput(f, zone), {
      onSuccess: (b) => onSaved(b as BirthRecord, !correcting),
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not save the birth.")),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={correcting ? "Correct the birth record" : "Record the birth"}
      subtitle={
        correcting
          ? "The birth can be corrected for 72 hours after it was saved. A baby on the record cannot be removed."
          : "Recording the birth starts her postnatal care. Her care continues until you end it."
      }
    >
      <div className={ui.dialog}>
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="birth-when">
              Born at <span className="mc-req">*</span>
            </label>
            <input
              id="birth-when"
              type="datetime-local"
              className="mc-input"
              value={f.deliveredAt}
              max={nowInput()}
              onChange={(e) => set("deliveredAt", e.target.value)}
            />
            <p className="mc-hint">Clock: {zone ?? "this device"}</p>
          </div>
          <div>
            <label className="mc-label" htmlFor="birth-place">
              Where <span className="mc-req">*</span>
            </label>
            <SelectField
              id="birth-place"
              className="mc-input"
              value={f.place}
              onChange={(e) =>
                set("place", e.target.value as BirthForm["place"])
              }
            >
              <option value="">Choose…</option>
              {PLACES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          {f.place === "other_facility" && (
            <div>
              <label className="mc-label" htmlFor="birth-facility">
                Name of the facility
              </label>
              <input
                id="birth-facility"
                className="mc-input"
                maxLength={200}
                value={f.facility}
                onChange={(e) => set("facility", e.target.value)}
              />
            </div>
          )}
          <div>
            <label className="mc-label" htmlFor="birth-mode">
              How she gave birth <span className="mc-req">*</span>
            </label>
            <SelectField
              id="birth-mode"
              className="mc-input"
              value={f.mode}
              onChange={(e) => set("mode", e.target.value as BirthForm["mode"])}
            >
              <option value="">Choose…</option>
              {MODES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          <div>
            <label className="mc-label" htmlFor="birth-attendant">
              Who attended
            </label>
            <SelectField
              id="birth-attendant"
              className="mc-input"
              value={f.attendedBy}
              onChange={(e) =>
                set("attendedBy", e.target.value as BirthForm["attendedBy"])
              }
            >
              {ATTENDANTS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          <div>
            <label className="mc-label" htmlFor="birth-loss">
              Estimated blood loss <span className="mc-unit">(ml)</span>
            </label>
            <input
              maxLength={5}
              id="birth-loss"
              className="mc-input"
              inputMode="numeric"
              value={f.bloodLoss}
              onChange={(e) => set("bloodLoss", e.target.value)}
            />
          </div>
        </div>

        <fieldset
          style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
        >
          <legend
            className="mc-card-title"
            style={{ padding: 0, marginBottom: 10 }}
          >
            Complications
          </legend>
          <div className="mc-formgrid">
            {COMPLICATIONS.map((c) => (
              <label key={c.value} className="mc-check">
                <input
                  type="checkbox"
                  checked={f.complications.includes(c.value)}
                  onChange={(e) =>
                    toggleComplication(c.value, e.target.checked)
                  }
                />
                {c.label}
              </label>
            ))}
          </div>
          {f.complications.includes("other") && (
            <div style={{ marginTop: 10 }}>
              <label className="mc-label" htmlFor="birth-other">
                Describe the other complication{" "}
                <span className="mc-req">*</span>
              </label>
              <input
                id="birth-other"
                className="mc-input"
                maxLength={255}
                value={f.complicationsOther}
                onChange={(e) => set("complicationsOther", e.target.value)}
              />
            </div>
          )}
        </fieldset>

        {f.babies.map((b, i) => (
          <BabyFields
            key={b.order}
            index={i}
            baby={b}
            many={f.babies.length > 1}
            onChange={(c) => setBaby(i, c)}
            // Only the last baby, and only one not yet saved: birth order stays 1, 2, 3 with no gap.
            onRemove={
              b.saved || i !== f.babies.length - 1 || i === 0
                ? undefined
                : () => setF((p) => ({ ...p, babies: p.babies.slice(0, -1) }))
            }
          />
        ))}
        {f.babies.length < MAX_BABIES && (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            style={{ marginTop: 10 }}
            onClick={() =>
              setF((p) => ({
                ...p,
                babies: [
                  ...p.babies,
                  emptyBaby(Math.max(...p.babies.map((b) => b.order)) + 1),
                ],
              }))
            }
          >
            Add another baby
          </button>
        )}

        <div style={{ marginTop: 14 }}>
          <label className="mc-label" htmlFor="birth-notes">
            Notes
          </label>
          <textarea
            id="birth-notes"
            className="mc-input"
            rows={3}
            maxLength={NOTES_MAX}
            value={f.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>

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
        <div className="mc-modal-actions" style={{ marginTop: 20 }}>
          <button type="button" className="mc-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="mc-btn"
            onClick={submit}
            disabled={save.isPending}
          >
            {save.isPending
              ? "Saving…"
              : correcting
                ? "Save the correction"
                : "Record the birth"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function BabyFields({
  index,
  baby: b,
  many,
  onChange,
  onRemove,
}: {
  index: number;
  baby: BabyForm;
  many: boolean;
  onChange: (c: Partial<BabyForm>) => void;
  onRemove?: () => void;
}) {
  const who = many ? `Baby ${index + 1}` : "The baby";
  const id = (name: string) => `baby-${index}-${name}`;
  const alive = bornAlive(b.outcome);
  return (
    <fieldset
      aria-label={who}
      style={{
        border: "1px solid var(--c-border)",
        borderRadius: "var(--r-card)",
        background: "var(--c-ground)",
        padding: "6px 16px 16px",
        margin: "16px 0 0",
        minWidth: 0,
      }}
    >
      <legend className="mc-card-title" style={{ padding: "0 6px" }}>
        {who}
      </legend>
      <div className="mc-formgrid">
        <div>
          <label className="mc-label" htmlFor={id("outcome")}>
            {who}: outcome <span className="mc-req">*</span>
          </label>
          <SelectField
            id={id("outcome")}
            className="mc-input"
            value={b.outcome}
            onChange={(e) =>
              onChange({ outcome: e.target.value as BabyForm["outcome"] })
            }
          >
            <option value="">Choose…</option>
            {OUTCOMES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor={id("sex")}>
            {who}: sex
          </label>
          <SelectField
            id={id("sex")}
            className="mc-input"
            value={b.sex}
            onChange={(e) =>
              onChange({ sex: e.target.value as BabyForm["sex"] })
            }
          >
            {SEXES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor={id("weight")}>
            {who}: birth weight <span className="mc-unit">(g)</span>
          </label>
          <input
            maxLength={6}
            id={id("weight")}
            className="mc-input"
            inputMode="numeric"
            value={b.weight}
            onChange={(e) => onChange({ weight: e.target.value })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor={id("apgar1")}>
            {who}: Apgar at 1 minute
          </label>
          <input
            maxLength={2}
            id={id("apgar1")}
            className="mc-input"
            inputMode="numeric"
            value={b.apgar1}
            onChange={(e) => onChange({ apgar1: e.target.value })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor={id("apgar5")}>
            {who}: Apgar at 5 minutes
          </label>
          <input
            maxLength={2}
            id={id("apgar5")}
            className="mc-input"
            inputMode="numeric"
            value={b.apgar5}
            onChange={(e) => onChange({ apgar5: e.target.value })}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor={id("resus")}>
            {who}: needed resuscitation
          </label>
          <SelectField
            id={id("resus")}
            className="mc-input"
            value={b.resuscitated}
            onChange={(e) =>
              onChange({
                resuscitated: e.target.value as BabyForm["resuscitated"],
              })
            }
          >
            {TRI_STATES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </div>
        {alive && (
          <div>
            <label className="mc-label" htmlFor={id("fed")}>
              {who}: breastfed within the first hour
            </label>
            <SelectField
              id={id("fed")}
              className="mc-input"
              value={b.breastfed}
              onChange={(e) =>
                onChange({ breastfed: e.target.value as BabyForm["breastfed"] })
              }
            >
              <option value="">Not recorded</option>
              {TRI_STATES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </div>

      {alive && (
        <div className="mc-formgrid" style={{ marginTop: 10 }}>
          {DOSES.map((d) => (
            <div key={d.code}>
              <label className="mc-label" htmlFor={id(d.code)}>
                {who}: {d.label}
              </label>
              <SelectField
                id={id(d.code)}
                className="mc-input"
                value={b.doses[d.code] ?? ""}
                onChange={(e) =>
                  onChange({
                    doses: { ...b.doses, [d.code]: e.target.value as "" },
                  })
                }
              >
                {DOSE_ANSWERS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </SelectField>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 10 }}>
        <label className="mc-label" htmlFor={id("notes")}>
          {who}: notes
        </label>
        <textarea
          id={id("notes")}
          className="mc-input"
          rows={2}
          maxLength={NOTES_MAX}
          value={b.notes}
          onChange={(e) => onChange({ notes: e.target.value })}
        />
      </div>
      {onRemove && (
        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          style={{ marginTop: 8 }}
          onClick={onRemove}
        >
          Remove {who.toLowerCase()}
        </button>
      )}
    </fieldset>
  );
}
