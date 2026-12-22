"use client";

import { useState } from "react";

import { useCreatePregnancy, useUpdatePregnancy } from "../hooks/usePatients";
import type { Pregnancy, PregnancyUpdateInput } from "../types";
import { formatDay } from "@/shared/lib/zoned";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./pregnancy.module.css";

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

/** A pregnancy is counted as 280 days, 40 weeks, from the last period. */
const TERM_DAYS = 280;

/** How far along she is: days done, days left (below nought after the due
 *  date) and where today sits on the 40 weeks, from 0 to 100. */
export function termOf(
  weeks: number | null | undefined,
  days: number | null | undefined
) {
  if (weeks === null || weeks === undefined) return null;
  const done = weeks * 7 + (days ?? 0);
  const left = TERM_DAYS - done;
  return {
    done,
    left,
    at: Math.min(100, Math.max(0, (done / TERM_DAYS) * 100)),
  };
}

/** 61 days is "8w 5d". */
const weeksAndDays = (n: number) => `${Math.floor(n / 7)}w ${n % 7}d`;

/** The due date and how far through the 40 weeks she is. */
function DueBlock({ pregnancy }: { pregnancy: Pregnancy }) {
  const term = termOf(
    pregnancy.gestational_age_weeks,
    pregnancy.gestational_age_days
  );
  const source = SOURCES.find((x) => x.value === pregnancy.edd_source);
  return (
    <div className={`${s.due} mc-tone-main`} aria-label="Her due date">
      <h2>Due date</h2>
      <p className={s.dueDate}>
        {pregnancy.edd ? formatDay(pregnancy.edd) : "Not set"}
      </p>
      <p className={s.dueHow}>
        {pregnancy.edd
          ? ((pregnancy.edd_source_display || source?.label) ?? "")
          : "Add her last period or a due date to date this pregnancy."}
      </p>
      {term ? (
        <>
          <ul className={s.figs}>
            <li>
              <b>{weeksAndDays(term.done)}</b>
              Weeks done
            </li>
            <li>
              {term.left >= 0 ? (
                <>
                  <b>{weeksAndDays(term.left)}</b>
                  Weeks left
                </>
              ) : (
                <>
                  <b>
                    {-term.left} <small>days</small>
                  </b>
                  Past the due date
                </>
              )}
            </li>
          </ul>
          <div className={s.term} aria-hidden>
            <div className={s.rail}>
              <span className={s.gone} style={{ width: `${term.at}%` }} />
              <span className={s.mark} style={{ left: "35%" }} />
              <span className={s.mark} style={{ left: "70%" }} />
            </div>
            <span className={s.today} style={{ left: `${term.at}%` }} />
            <div className={s.thirds}>
              <span>First trimester</span>
              <span>Second</span>
              <span>Third</span>
            </div>
          </div>
        </>
      ) : pregnancy.edd ? (
        <p className={s.dueHow}>
          {pregnancy.gestational_age_display || "Gestation unknown"}
        </p>
      ) : null}
    </div>
  );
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
    <section className={s.dating} data-opening={opening}>
      {!opening && <DueBlock pregnancy={pregnancy} />}
      <div className={s.card}>
        <div className={s.head}>
          <div>
            <h2>{opening ? "Open a pregnancy" : "Dating"}</h2>
            <p>
              {opening
                ? "Readings, risk, visits and her care plan all belong to an active pregnancy."
                : `Due ${pregnancy.edd ? formatDay(pregnancy.edd) : "date not set"}, ${pregnancy.gestational_age_display || "gestation unknown"}. Correcting the dates changes her gestational age, ANC schedule and reminders.`}
            </p>
          </div>
        </div>
        <div className={s.fields}>
          <label>
            <span className="mc-label">How the due date was worked out</span>
            <SelectField
              className="mc-input"
              value={fields.edd_source}
              disabled={!canWrite}
              onChange={(e) => set({ edd_source: e.target.value as EddSource })}
            >
              {SOURCES.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label>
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
            <label>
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
          <label>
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
          <label>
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

        {(canWrite || mutation.isError || saved) && (
          <div className={s.foot}>
            {canWrite && (
              <button
                type="button"
                className="mc-btn"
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
            {mutation.isError && (
              <p className="mc-alert mc-alert-error">
                {mutation.error instanceof Error
                  ? mutation.error.message
                  : "Could not save the dates."}
              </p>
            )}
            {saved && !mutation.isPending && (
              <p className="mc-alert mc-alert-success" role="status">
                {opening ? "Pregnancy opened." : "Saved."}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
