"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { isoToZonedInput } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useCorrectVisit, useRecordVisit } from "../hooks";
import { VitalsFieldset } from "./VitalsFieldset";
import type { AncSchedule, ChecklistRow, Visit } from "../types";
import {
  CHECKLIST_ANSWERS,
  DIPSTICK,
  MOVEMENTS,
  OEDEMA,
  PRESENTATIONS,
  PRESENTATION_FROM_WEEK,
  buildCorrection,
  buildVisitInput,
  emptyForm,
  formFromVisit,
  formProblem,
  type VisitForm,
} from "../words";
import { nowInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./visits.module.css";

/** The checklist items to ask for: those expected at the contact being recorded, else every item the plan knows. */
export function checklistFor(
  schedule: AncSchedule | undefined,
  contact: string
): ChecklistRow[] {
  if (!schedule) return [];
  const wanted = contact.trim()
    ? Number(contact)
    : (schedule.next_contact?.number ?? null);
  const row = schedule.contacts.find((c) => c.number === wanted);
  if (row) return row.checklist;
  return schedule.checklist_summary.map((s) => ({
    code: s.code,
    label: s.label,
    recommendation: s.recommendation,
    recorded: null,
  }));
}

/**
 * Record an antenatal visit, or correct one within its 24 hours. The vitals
 * become one reading, scored like any other (the server does that); a visit
 * records what was done and never prescribes anything.
 */
export function VisitFormModal({
  pregnancyId,
  visit,
  zone,
  weeks,
  schedule,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  /** Given when correcting. */
  visit?: Visit;
  zone: string | null;
  /** Her whole weeks of pregnancy, when she has a due date. */
  weeks: number | null;
  schedule?: AncSchedule;
  onClose: () => void;
  onSaved: (saved: Visit) => void;
}) {
  const correcting = Boolean(visit);
  const record = useRecordVisit(pregnancyId);
  const correct = useCorrectVisit();
  const [now] = useState(() => new Date().toISOString());
  const [f, setF] = useState<VisitForm>(() =>
    visit
      ? formFromVisit(visit, isoToZonedInput(visit.visited_at, zone))
      : emptyForm(isoToZonedInput(now, zone))
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const busy = record.isPending || correct.isPending;
  const set = <K extends keyof VisitForm>(k: K, v: VisitForm[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));

  const showPresentation = weeks === null || weeks >= PRESENTATION_FROM_WEEK;
  const items = checklistFor(schedule, f.contact);

  const onError = (e: unknown) =>
    setServerErrors(refusalMessages(e, "Could not save this visit."));

  const submit = () => {
    setServerErrors([]);
    const p = formProblem(f, { correcting });
    setProblem(p);
    if (p) return;
    if (visit) {
      const changes = buildCorrection(f, visit);
      if (Object.keys(changes).length === 0) return onClose();
      correct.mutate(
        { id: visit.id, changes },
        { onSuccess: (v) => onSaved(v as Visit), onError }
      );
    } else {
      record.mutate(buildVisitInput(f, zone), {
        onSuccess: (v) => onSaved(v as Visit),
        onError,
      });
    }
  };

  const num = (
    id: string,
    label: string,
    key: keyof VisitForm,
    unit: string,
    hint?: string
  ) => (
    <div>
      <label className="mc-label" htmlFor={id}>
        {label} <span className="mc-unit">({unit})</span>
      </label>
      <input
        maxLength={8}
        id={id}
        className="mc-input"
        inputMode="decimal"
        value={f[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint ? (
        <p className="mc-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={correcting ? "Correct this visit" : "Record an antenatal visit"}
      subtitle={
        correcting
          ? "A visit can be corrected for 24 hours. The time and the vitals cannot change here: a wrong reading is fixed by a new reading, a wrong date by a new visit."
          : "Leave out anything that was not done. The vitals are saved as one reading and scored like any other reading."
      }
    >
      <div className={ui.dialog}>
        {!correcting && (
          <div className="mc-formgrid">
            <div>
              <label className="mc-label" htmlFor="visit-when">
                When <span className="mc-req">*</span>
              </label>
              <input
                id="visit-when"
                type="datetime-local"
                className="mc-input"
                value={f.visitedAt}
                max={nowInput()}
                onChange={(e) => set("visitedAt", e.target.value)}
              />
              <p className="mc-hint">Clock: {zone ?? "this device"}</p>
            </div>
            <div>
              <label className="mc-label" htmlFor="visit-contact">
                Which check-up
              </label>
              <SelectField
                id="visit-contact"
                className="mc-input"
                value={f.contact}
                onChange={(e) => set("contact", e.target.value)}
              >
                <option value="">Chosen from her weeks of pregnancy</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    Contact {n}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
        )}
        {correcting && (
          <div style={{ maxWidth: 260 }}>
            <label className="mc-label" htmlFor="visit-contact">
              Which check-up
            </label>
            <SelectField
              id="visit-contact"
              className="mc-input"
              value={f.contact}
              onChange={(e) => set("contact", e.target.value)}
            >
              <option value="">Not set</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  Contact {n}
                </option>
              ))}
            </SelectField>
          </div>
        )}

        {!correcting && <VitalsFieldset f={f} set={set} />}

        <fieldset
          style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
        >
          <legend
            className="mc-card-title"
            style={{ padding: 0, marginBottom: 10 }}
          >
            Examination
          </legend>
          <div className="mc-formgrid">
            {num("v-weight", "Weight", "weight", "kg")}
            {num("v-fundal", "Fundal height", "fundalHeight", "cm")}
            {num("v-fhr", "Fetal heart rate", "fetalHeartRate", "bpm")}
            <div style={{ alignSelf: "end" }}>
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={f.fetalHeartNotHeard}
                  onChange={(e) => set("fetalHeartNotHeard", e.target.checked)}
                />
                Fetal heart not heard
              </label>
            </div>
            <div>
              <label className="mc-label" htmlFor="v-moves">
                Baby&apos;s movements
              </label>
              <SelectField
                id="v-moves"
                className="mc-input"
                value={f.movements}
                onChange={(e) =>
                  set("movements", e.target.value as VisitForm["movements"])
                }
              >
                {MOVEMENTS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </SelectField>
            </div>
            {showPresentation && (
              <div>
                <label className="mc-label" htmlFor="v-pres">
                  Baby&apos;s position
                </label>
                <SelectField
                  id="v-pres"
                  className="mc-input"
                  value={f.presentation}
                  onChange={(e) =>
                    set(
                      "presentation",
                      e.target.value as VisitForm["presentation"]
                    )
                  }
                >
                  {PRESENTATIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </SelectField>
                <p className="mc-hint">
                  Recorded from {PRESENTATION_FROM_WEEK} weeks.
                </p>
              </div>
            )}
            <div>
              <label className="mc-label" htmlFor="v-oedema">
                Swelling
              </label>
              <SelectField
                id="v-oedema"
                className="mc-input"
                value={f.oedema}
                onChange={(e) =>
                  set("oedema", e.target.value as VisitForm["oedema"])
                }
              >
                {OEDEMA.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="mc-label" htmlFor="v-uprot">
                Urine protein
              </label>
              <SelectField
                id="v-uprot"
                className="mc-input"
                value={f.urineProtein}
                onChange={(e) =>
                  set(
                    "urineProtein",
                    e.target.value as VisitForm["urineProtein"]
                  )
                }
              >
                {DIPSTICK.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="mc-label" htmlFor="v-uglu">
                Urine sugar
              </label>
              <SelectField
                id="v-uglu"
                className="mc-input"
                value={f.urineGlucose}
                onChange={(e) =>
                  set(
                    "urineGlucose",
                    e.target.value as VisitForm["urineGlucose"]
                  )
                }
              >
                {DIPSTICK.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
        </fieldset>

        {items.length > 0 && (
          <fieldset
            style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
          >
            <legend
              className="mc-card-title"
              style={{ padding: 0, marginBottom: 10 }}
            >
              WHO check-up list
            </legend>
            <p className="mc-hint">
              What is expected at this contact. Recording an item only notes
              what happened; it never orders or prescribes anything.
            </p>
            {items.map((item) => (
              <div key={item.code} style={{ marginBottom: 10 }}>
                <label className="mc-label" htmlFor={`cl-${item.code}`}>
                  {item.label}
                </label>
                <SelectField
                  id={`cl-${item.code}`}
                  className="mc-input"
                  value={f.checklist[item.code] ?? ""}
                  onChange={(e) =>
                    set("checklist", {
                      ...f.checklist,
                      [item.code]: e.target
                        .value as VisitForm["checklist"][string],
                    })
                  }
                >
                  {CHECKLIST_ANSWERS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </SelectField>
                <p className="mc-hint" style={{ margin: "2px 0 0" }}>
                  {item.recommendation}
                </p>
              </div>
            ))}
          </fieldset>
        )}

        <div style={{ marginTop: 16 }}>
          <label className="mc-label" htmlFor="v-notes">
            Notes
          </label>
          <textarea
            id="v-notes"
            className="mc-input"
            rows={3}
            maxLength={2000}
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
        {serverErrors.length > 0 && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 12 }}
          >
            {serverErrors.map((m) => (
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
            disabled={busy}
          >
            {busy
              ? "Saving…"
              : correcting
                ? "Save the correction"
                : "Save the visit"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
