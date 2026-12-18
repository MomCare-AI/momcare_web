"use client";

import { useState } from "react";

import { useCreatePregnancy, useUpdatePregnancy } from "../hooks/usePatients";
import type { Pregnancy, PregnancyUpdateInput } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

type EddSource = Pregnancy["edd_source"];

const SOURCES: { value: EddSource; label: string }[] = [
  { value: "lmp", label: "From her last period (LMP)" },
  { value: "ultrasound", label: "Ultrasound" },
  { value: "clinical", label: "Clinical estimate" },
];

type Fields = {
  lmp: string;
  edd: string;
  edd_source: EddSource;
  gravida: string;
  para: string;
};

function fieldsFrom(p: Pregnancy | null): Fields {
  return {
    lmp: p?.lmp ?? "",
    edd: p?.edd ?? "",
    edd_source: p?.edd_source ?? "lmp",
    gravida: p?.gravida == null ? "" : String(p.gravida),
    para: p?.para == null ? "" : String(p.para),
  };
}

/** What the server is sent: dated from the LMP, the due date is derived by
 *  the server (never typed); otherwise the due date itself is the dating. */
function body(f: Fields): PregnancyUpdateInput {
  const count = (v: string) => (v.trim() === "" ? null : Number(v));
  const dating: PregnancyUpdateInput =
    f.edd_source === "lmp"
      ? { lmp: f.lmp || null, edd_source: "lmp" }
      : { lmp: f.lmp || null, edd: f.edd || null, edd_source: f.edd_source };
  return { ...dating, gravida: count(f.gravida), para: count(f.para) };
}

/**
 * Dating for one pregnancy: open a new one (no `pregnancy`) or correct the
 * current one's LMP, due date and gravida/para.
 *
 * Review batch 42: the backend has always taken both (`POST` and `PATCH`
 * `/api/patients/{id}/pregnancies/`), but no screen called either, so a
 * mistyped LMP at onboarding kept her gestational age, ANC schedule and
 * reminders wrong, and a patient without an active pregnancy could never be
 * given one.
 */
export function PregnancyDatingForm({
  patientId,
  pregnancy,
  canWrite,
}: {
  patientId: string;
  pregnancy: Pregnancy | null;
  canWrite: boolean;
}) {
  const [fields, setFields] = useState(() => fieldsFrom(pregnancy));
  const [saved, setSaved] = useState(false);
  const create = useCreatePregnancy(patientId);
  const update = useUpdatePregnancy(patientId, pregnancy?.id ?? "");
  const mutation = pregnancy ? update : create;
  const opening = pregnancy === null;

  const stored = fieldsFrom(pregnancy);
  const dirty = (Object.keys(fields) as (keyof Fields)[]).some(
    (k) => fields[k] !== stored[k]
  );
  const dated =
    fields.edd_source === "lmp" ? fields.lmp !== "" : fields.edd !== "";
  const set = (patch: Partial<Fields>) => {
    setSaved(false);
    setFields((f) => ({ ...f, ...patch }));
  };

  if (opening && !canWrite) return null;

  const submit = () => {
    setSaved(false);
    mutation.mutate(body(fields), { onSuccess: () => setSaved(true) });
  };

  return (
    <section className="mc-card" style={{ marginTop: opening ? 0 : 18 }}>
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">
            {opening ? "Open a pregnancy" : "Dating"}
          </div>
          <div className="mc-card-sub">
            {opening
              ? "Readings, risk, visits and her care plan all belong to an active pregnancy."
              : `Due ${pregnancy.edd ?? "date not set"} · ${pregnancy.gestational_age_display || "gestation unknown"}. Correcting the dates changes her gestational age, ANC schedule and reminders.`}
          </div>
        </div>
      </div>
      <div className="mc-card-body">
        <div className="mc-grid-even" style={{ gap: 12 }}>
          <label style={{ display: "block" }}>
            <span className="mc-label">How the due date was worked out</span>
            <SelectField
              className="mc-input"
              value={fields.edd_source}
              disabled={!canWrite}
              onChange={(e) => set({ edd_source: e.target.value as EddSource })}
            >
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label style={{ display: "block" }}>
            <span className="mc-label">First day of her last period</span>
            <input
              type="date"
              className="mc-input"
              value={fields.lmp}
              disabled={!canWrite}
              onChange={(e) => set({ lmp: e.target.value })}
            />
          </label>
          {fields.edd_source !== "lmp" && (
            <label style={{ display: "block" }}>
              <span className="mc-label">Due date</span>
              <input
                type="date"
                className="mc-input"
                value={fields.edd}
                disabled={!canWrite}
                onChange={(e) => set({ edd: e.target.value })}
              />
            </label>
          )}
          <label style={{ display: "block" }}>
            <span className="mc-label">Gravida</span>
            <input
              type="number"
              min={1}
              max={20}
              className="mc-input"
              value={fields.gravida}
              disabled={!canWrite}
              onChange={(e) => set({ gravida: e.target.value })}
            />
          </label>
          <label style={{ display: "block" }}>
            <span className="mc-label">Para</span>
            <input
              type="number"
              min={0}
              max={20}
              className="mc-input"
              value={fields.para}
              disabled={!canWrite}
              onChange={(e) => set({ para: e.target.value })}
            />
          </label>
        </div>

        {mutation.isError && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
            {mutation.error instanceof Error
              ? mutation.error.message
              : "Could not save the dates."}
          </p>
        )}
        {saved && !mutation.isPending && (
          <p className="mc-alert mc-alert-success" style={{ marginTop: 12 }}>
            {opening ? "Pregnancy opened." : "Saved."}
          </p>
        )}

        {canWrite && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            style={{ marginTop: 14 }}
            disabled={!dated || (!opening && !dirty) || mutation.isPending}
            onClick={submit}
          >
            {mutation.isPending
              ? "Saving…"
              : opening
                ? "Open pregnancy"
                : "Save dates"}
          </button>
        )}
      </div>
    </section>
  );
}
