"use client";

import { useState } from "react";

import { useUpdatePregnancy } from "../hooks/usePatients";
import {
  PRE_WEIGHT_SOURCES,
  RISK_FACTORS,
  type PreWeightSource,
  type Pregnancy,
  type RiskAnswer,
  type RiskFactorField,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const ANSWERS: { value: RiskAnswer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
  { value: "unknown", label: "Unknown" },
];

function fromPregnancy(p: Pregnancy): Record<RiskFactorField, RiskAnswer> {
  return Object.fromEntries(
    RISK_FACTORS.map(({ field }) => [field, p[field]])
  ) as Record<RiskFactorField, RiskAnswer>;
}

/** The measurements and the date beside the answers, as the inputs hold them. */
type Measures = {
  previous_birth_date: string;
  height_cm: string;
  pre_pregnancy_weight_kg: string;
  pre_pregnancy_weight_source: PreWeightSource | "";
};

function measuresFrom(p: Pregnancy): Measures {
  return {
    previous_birth_date: p.previous_birth_date ?? "",
    height_cm: p.height_cm ?? "",
    pre_pregnancy_weight_kg: p.pre_pregnancy_weight_kg ?? "",
    pre_pregnancy_weight_source: p.pre_pregnancy_weight_source ?? "",
  };
}

/** "158" and "158.0" are the same height: compare numbers, not text. */
function sameNumber(a: string, b: string): boolean {
  if (a.trim() === "" || b.trim() === "") return a.trim() === b.trim();
  return Number(a) === Number(b);
}

/**
 * The obstetric-history answers, editable after enrolment. Unknown is a
 * real answer ("nobody asked") and stays distinct from No — recording No for
 * something never asked would hide risk, so nothing here defaults to it.
 */
export function RiskHistoryEditor({
  patientId,
  pregnancy,
  canWrite,
}: {
  patientId: string;
  pregnancy: Pregnancy;
  canWrite: boolean;
}) {
  const [answers, setAnswers] = useState(() => fromPregnancy(pregnancy));
  const [measures, setMeasures] = useState(() => measuresFrom(pregnancy));
  const [saved, setSaved] = useState(false);
  const update = useUpdatePregnancy(patientId, pregnancy.id);
  const stored = measuresFrom(pregnancy);

  // Review batch 42: height, pre-pregnancy weight and the previous birth date
  // were stored by the server but no screen could set them, so the weight-gain
  // chart and the interpregnancy interval could never be worked out.
  const measuresDirty =
    measures.previous_birth_date !== stored.previous_birth_date ||
    !sameNumber(measures.height_cm, stored.height_cm) ||
    !sameNumber(
      measures.pre_pregnancy_weight_kg,
      stored.pre_pregnancy_weight_kg
    ) ||
    measures.pre_pregnancy_weight_source !== stored.pre_pregnancy_weight_source;
  const dirty =
    measuresDirty ||
    RISK_FACTORS.some(({ field }) => answers[field] !== pregnancy[field]);
  const unanswered = RISK_FACTORS.filter(
    ({ field }) => answers[field] === "unknown"
  ).length;

  const save = () => {
    setSaved(false);
    const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());
    update.mutate(
      {
        ...answers,
        previous_birth_date: blankToNull(measures.previous_birth_date),
        height_cm: blankToNull(measures.height_cm),
        pre_pregnancy_weight_kg: blankToNull(measures.pre_pregnancy_weight_kg),
        pre_pregnancy_weight_source: measures.pre_pregnancy_weight_source,
      },
      { onSuccess: () => setSaved(true) }
    );
  };

  return (
    <section className="mc-card" style={{ marginTop: 18 }}>
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">Obstetric history</div>
          <div className="mc-card-sub">
            Leave as Unknown if it wasn&apos;t asked — that is different from
            No, and recording it as No would hide risk.
          </div>
        </div>
        {unanswered > 0 && (
          <span className="mc-badge mc-badge-neutral">
            {unanswered} not answered
          </span>
        )}
      </div>
      <div className="mc-card-body">
        <div className="mc-risklist">
          {RISK_FACTORS.map(({ field, label }) => (
            <div key={field} className="mc-riskrow">
              <span className="mc-riskrow-label">{label}</span>
              <div className="mc-segmented" role="group" aria-label={label}>
                {ANSWERS.map(({ value, label: text }) => (
                  <button
                    key={value}
                    type="button"
                    className="mc-segment"
                    aria-pressed={answers[field] === value}
                    disabled={!canWrite}
                    onClick={() =>
                      setAnswers((a) => ({ ...a, [field]: value }))
                    }
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mc-grid-even" style={{ marginTop: 16, gap: 12 }}>
          <label style={{ display: "block" }}>
            <span className="mc-label">Date of her last birth</span>
            <input
              type="date"
              className="mc-input"
              value={measures.previous_birth_date}
              max={new Date().toISOString().slice(0, 10)}
              disabled={!canWrite}
              onChange={(e) =>
                setMeasures((m) => ({
                  ...m,
                  previous_birth_date: e.target.value,
                }))
              }
            />
          </label>
          <label style={{ display: "block" }}>
            <span className="mc-label">Height (cm)</span>
            <input
              type="number"
              inputMode="decimal"
              min={100}
              max={220}
              step="0.1"
              className="mc-input"
              value={measures.height_cm}
              disabled={!canWrite}
              onChange={(e) =>
                setMeasures((m) => ({ ...m, height_cm: e.target.value }))
              }
            />
          </label>
          <label style={{ display: "block" }}>
            <span className="mc-label">Weight before pregnancy (kg)</span>
            <input
              type="number"
              inputMode="decimal"
              min={30}
              max={200}
              step="0.1"
              className="mc-input"
              value={measures.pre_pregnancy_weight_kg}
              disabled={!canWrite}
              onChange={(e) =>
                setMeasures((m) => ({
                  ...m,
                  pre_pregnancy_weight_kg: e.target.value,
                }))
              }
            />
          </label>
          <label style={{ display: "block" }}>
            <span className="mc-label">Where that weight came from</span>
            <SelectField
              className="mc-input"
              value={measures.pre_pregnancy_weight_source}
              disabled={!canWrite}
              onChange={(e) =>
                setMeasures((m) => ({
                  ...m,
                  pre_pregnancy_weight_source: e.target.value as
                    PreWeightSource | "",
                }))
              }
            >
              <option value="">Not recorded</option>
              {PRE_WEIGHT_SOURCES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </label>
        </div>
        <p className="mc-hint" style={{ marginTop: 8 }}>
          Height and the weight before pregnancy give the weight-gain range; the
          last birth&apos;s date gives the gap between pregnancies.
        </p>

        {update.isError && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
            {update.error instanceof Error
              ? update.error.message
              : "Could not save the obstetric history."}
          </p>
        )}
        {saved && !update.isPending && !dirty && (
          <p className="mc-alert mc-alert-success" style={{ marginTop: 12 }}>
            Saved.
          </p>
        )}

        {canWrite && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            style={{ marginTop: 14 }}
            disabled={!dirty || update.isPending}
            onClick={save}
          >
            {update.isPending ? "Saving…" : "Save obstetric history"}
          </button>
        )}
      </div>
    </section>
  );
}
