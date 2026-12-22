"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { VitalsFieldset } from "@/features/visits/components/VitalsFieldset";
import { isoToZonedInput } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import {
  useCorrectPncVisit,
  useNewbornSigns,
  useRecordPncVisit,
} from "../hooks";
import type { Newborn, PncVisit } from "../types";
import {
  BREASTS,
  FEEDING,
  FP_METHODS,
  LOCHIA,
  MOODS,
  NEWBORN_CORD,
  NEWBORN_FEEDING,
  NEWBORN_JAUNDICE,
  NOTES_MAX,
  PERINEUM,
  PNC_CONTACTS,
  UTERUS,
  babyName,
  bornAlive,
  buildPncCorrection,
  buildPncInput,
  emptyCheck,
  emptyPncForm,
  pncFormFrom,
  pncProblem,
  type CheckForm,
  type PncForm,
} from "../words";
import { nowInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./postnatal.module.css";

/**
 * Record a postnatal contact, or correct one within 24 hours. The vitals become one reading, scored like
 * any other; a finding left blank is "not examined", never "normal". Family-planning counselling is a
 * record of what was said: nothing here prescribes.
 */
export function PncVisitModal({
  pregnancyId,
  visit,
  babies,
  zone,
  onClose,
  onSaved,
}: {
  pregnancyId: string;
  /** Given when correcting. */
  visit?: PncVisit;
  /** Her babies on the birth record: only those born alive can be checked. */
  babies: Newborn[];
  zone: string | null;
  onClose: () => void;
  onSaved: (v: PncVisit) => void;
}) {
  const correcting = Boolean(visit);
  const record = useRecordPncVisit(pregnancyId);
  const correct = useCorrectPncVisit();
  const signs = useNewbornSigns();
  const [now] = useState(() => new Date().toISOString());
  const [f, setF] = useState<PncForm>(() =>
    visit
      ? pncFormFrom(visit, isoToZonedInput(visit.visited_at, zone))
      : emptyPncForm(isoToZonedInput(now, zone))
  );
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const busy = record.isPending || correct.isPending;
  const set = <K extends keyof PncForm>(k: K, v: PncForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const living = babies.filter((b) => bornAlive(b.outcome));
  const check = (id: string): CheckForm => f.checks[id] ?? emptyCheck();
  const setCheck = (id: string, changes: Partial<CheckForm>) =>
    setF((p) => ({
      ...p,
      checks: {
        ...p.checks,
        [id]: { ...(p.checks[id] ?? emptyCheck()), ...changes },
      },
    }));

  const onError = (e: unknown) =>
    setRefused(refusalMessages(e, "Could not save this visit."));

  const submit = () => {
    setRefused([]);
    const p = pncProblem(f, { correcting });
    setProblem(p);
    if (p) return;
    if (visit) {
      const changes = buildPncCorrection(f, visit);
      if (Object.keys(changes).length === 0) return onClose();
      correct.mutate(
        { id: visit.id, changes },
        { onSuccess: (v) => onSaved(v as PncVisit), onError }
      );
    } else {
      record.mutate(buildPncInput(f, zone), {
        onSuccess: (v) => onSaved(v as PncVisit),
        onError,
      });
    }
  };

  const select = <T extends string>(
    id: string,
    text: string,
    key: keyof PncForm,
    options: { value: T; label: string }[]
  ) => (
    <div>
      <label className="mc-label" htmlFor={id}>
        {text}
      </label>
      <SelectField
        id={id}
        className="mc-input"
        value={f[key] as string}
        onChange={(e) => set(key, e.target.value as never)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </SelectField>
    </div>
  );

  return (
    <Modal
      open
      onClose={onClose}
      title={
        correcting ? "Correct this postnatal visit" : "Record a postnatal visit"
      }
      subtitle={
        correcting
          ? "A visit can be corrected for 24 hours. The time and the vitals cannot change here: a wrong reading is fixed by a new reading, a wrong date by a new visit."
          : "Leave out anything that was not examined. The vitals are saved as one reading and scored like any other reading."
      }
    >
      <div className={ui.dialog}>
        {!correcting && (
          <div className="mc-formgrid">
            <div>
              <label className="mc-label" htmlFor="pnc-when">
                When <span className="mc-req">*</span>
              </label>
              <input
                id="pnc-when"
                type="datetime-local"
                className="mc-input"
                value={f.visitedAt}
                max={nowInput()}
                onChange={(e) => set("visitedAt", e.target.value)}
              />
              <p className="mc-hint">Clock: {zone ?? "this device"}</p>
            </div>
          </div>
        )}
        <div style={{ maxWidth: 360, marginTop: correcting ? 0 : 12 }}>
          <label className="mc-label" htmlFor="pnc-contact">
            Which contact
          </label>
          <SelectField
            id="pnc-contact"
            className="mc-input"
            value={f.contact}
            onChange={(e) => set("contact", e.target.value)}
          >
            <option value="">
              {correcting ? "Not set" : "Set from the time since birth"}
            </option>
            {Array.from({ length: PNC_CONTACTS }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Contact {n}
              </option>
            ))}
          </SelectField>
        </div>

        {!correcting && <VitalsFieldset f={f} set={(k, v) => set(k, v)} />}

        <fieldset
          style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
        >
          <legend
            className="mc-card-title"
            style={{ padding: 0, marginBottom: 10 }}
          >
            Her examination
          </legend>
          <div className="mc-formgrid">
            <div>
              <label className="mc-label" htmlFor="pnc-weight">
                Weight <span className="mc-unit">(kg)</span>
              </label>
              <input
                maxLength={6}
                id="pnc-weight"
                className="mc-input"
                inputMode="decimal"
                value={f.weight}
                onChange={(e) => set("weight", e.target.value)}
              />
            </div>
            {select("pnc-uterus", "Womb", "uterus", UTERUS)}
            {select(
              "pnc-lochia",
              "Bleeding after the birth (lochia)",
              "lochia",
              LOCHIA
            )}
            {select("pnc-perineum", "Perineum", "perineum", PERINEUM)}
            {select("pnc-breasts", "Breasts", "breasts", BREASTS)}
            {select("pnc-feeding", "Feeding", "breastfeeding", FEEDING)}
            {select("pnc-mood", "Mood", "mood", MOODS)}
          </div>
          {f.mood === "concern" && (
            <p className="mc-hint">
              A concern about her mood is a prompt to offer the EPDS or PHQ-9
              from the Mood screening tab: it is not a diagnosis.
            </p>
          )}
        </fieldset>

        {living.map((b) => {
          const c = check(b.id);
          const who = babyName(b, babies.length);
          const sid = (k: string) => `chk-${b.order}-${k}`;
          return (
            <fieldset
              key={b.id}
              aria-label={`${who}'s check`}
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
              <label className="mc-check">
                <input
                  type="checkbox"
                  checked={c.included}
                  onChange={(e) =>
                    setCheck(b.id, { included: e.target.checked })
                  }
                />
                {who} was examined at this visit
              </label>
              {c.included && (
                <>
                  <div className="mc-formgrid" style={{ marginTop: 10 }}>
                    <div>
                      <label className="mc-label" htmlFor={sid("weight")}>
                        {who}: weight <span className="mc-unit">(g)</span>
                      </label>
                      <input
                        maxLength={6}
                        id={sid("weight")}
                        className="mc-input"
                        inputMode="numeric"
                        value={c.weight}
                        onChange={(e) =>
                          setCheck(b.id, { weight: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label className="mc-label" htmlFor={sid("feeding")}>
                        {who}: feeding
                      </label>
                      <SelectField
                        id={sid("feeding")}
                        className="mc-input"
                        value={c.feeding}
                        onChange={(e) =>
                          setCheck(b.id, {
                            feeding: e.target.value as CheckForm["feeding"],
                          })
                        }
                      >
                        {NEWBORN_FEEDING.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                    <div>
                      <label className="mc-label" htmlFor={sid("cord")}>
                        {who}: cord
                      </label>
                      <SelectField
                        id={sid("cord")}
                        className="mc-input"
                        value={c.cord}
                        onChange={(e) =>
                          setCheck(b.id, {
                            cord: e.target.value as CheckForm["cord"],
                          })
                        }
                      >
                        {NEWBORN_CORD.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                    <div>
                      <label className="mc-label" htmlFor={sid("jaundice")}>
                        {who}: jaundice
                      </label>
                      <SelectField
                        id={sid("jaundice")}
                        className="mc-input"
                        value={c.jaundice}
                        onChange={(e) =>
                          setCheck(b.id, {
                            jaundice: e.target.value as CheckForm["jaundice"],
                          })
                        }
                      >
                        {NEWBORN_JAUNDICE.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                  </div>
                  <label className="mc-check" style={{ marginTop: 10 }}>
                    <input
                      type="checkbox"
                      checked={c.signsChecked}
                      onChange={(e) =>
                        setCheck(b.id, {
                          signsChecked: e.target.checked,
                          signsFound: e.target.checked ? c.signsFound : [],
                        })
                      }
                    />
                    {who}: danger signs were checked
                  </label>
                  {c.signsChecked && (
                    <div style={{ marginTop: 6 }}>
                      <p className="mc-hint" style={{ margin: "0 0 4px" }}>
                        Tick any sign that was found. Nothing ticked means none
                        was found.
                      </p>
                      <div className="mc-formgrid">
                        {(signs.data?.signs ?? []).map((s) => (
                          <label key={s.code} className="mc-check">
                            <input
                              type="checkbox"
                              checked={c.signsFound.includes(s.code)}
                              onChange={(e) =>
                                setCheck(b.id, {
                                  signsFound: e.target.checked
                                    ? [...c.signsFound, s.code]
                                    : c.signsFound.filter((x) => x !== s.code),
                                })
                              }
                            />
                            {s.label_en}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </fieldset>
          );
        })}

        <fieldset
          style={{ border: 0, padding: 0, margin: "22px 0 0", minWidth: 0 }}
        >
          <legend
            className="mc-card-title"
            style={{ padding: 0, marginBottom: 10 }}
          >
            Family planning
          </legend>
          <label className="mc-check">
            <input
              type="checkbox"
              checked={f.fpDone}
              onChange={(e) =>
                setF((p) => ({
                  ...p,
                  fpDone: e.target.checked,
                  fpMethod: e.target.checked ? p.fpMethod : "",
                }))
              }
            />
            Family-planning counselling was given
          </label>
          {f.fpDone && (
            <div style={{ marginTop: 8, maxWidth: 360 }}>
              {select("pnc-fp", "Method she chose", "fpMethod", FP_METHODS)}
              <p className="mc-hint">
                What she said. MomCare does not judge her eligibility and
                prescribes nothing.
              </p>
            </div>
          )}
        </fieldset>

        <div style={{ marginTop: 14 }}>
          <label className="mc-label" htmlFor="pnc-notes">
            Notes
          </label>
          <textarea
            id="pnc-notes"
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
