"use client";

import { useState } from "react";

import { Drawer } from "../../components/Drawer";
import {
  ErrorNote,
  InfoNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "../../components/ui";
import { NewReferral } from "../../community/components/ReferralsTab";
import { useCommunityMembers } from "../../community/hooks";
import type { ReferralPrefill } from "../../community/types";
import { isoToLocal, localToIso } from "../../outreach/dates";
import type { Camp } from "../../outreach/types";
import {
  useCampScreenings,
  useCampSummary,
  useRecordScreening,
} from "../hooks";
import {
  LEVEL_TEXT,
  LEVEL_TONE,
  newClientId,
  rejectionText,
  valuesText,
} from "../format";
import {
  GLUCOSE_CONTEXTS,
  type CampScreening,
  type ScreeningEntry,
  type ScreeningFilters,
  type ScreeningOutcome,
} from "../types";
import { nowInput } from "@/shared/lib/inputDates";
import {
  VITAL_LIMITS,
  checkVitalValues,
} from "@/features/monitoring/vitalLimits";
import { SelectField } from "@/shared/ui/SelectField";

interface Form {
  member: string;
  measured_at: string;
  systolic: string;
  diastolic: string;
  heart_rate: string;
  temp: string;
  hb: string;
  glucose: string;
  glucose_context: string;
}

const blank = (): Form => ({
  member: "",
  measured_at: isoToLocal(new Date().toISOString()),
  systolic: "",
  diastolic: "",
  heart_rate: "",
  temp: "",
  hb: "",
  glucose: "",
  glucose_context: "random",
});

const num = (s: string) => (s.trim() === "" ? undefined : Number(s));

/** What a referral from this screening would carry, built the way the server's own prefill is. */
function prefillOf(s: CampScreening): ReferralPrefill | null {
  if (!s.member || !s.suggested_referral || s.referral) return null;
  return {
    member: s.member.id,
    screening: s.id,
    urgency: s.suggested_referral.urgency,
    note: `${s.suggested_referral.text} Screened at a camp.`,
  };
}

function Figure({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-lg font-semibold text-slate-900">{value}</p>
    </div>
  );
}

function Outcome({
  outcome,
  onRefer,
}: {
  outcome: ScreeningOutcome;
  onRefer: (p: ReferralPrefill) => void;
}) {
  if (outcome.status === "rejected" || !outcome.data)
    return (
      <p
        role="alert"
        className="rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
      >
        {rejectionText(outcome.errors)}
      </p>
    );
  const d = outcome.data;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        {d.level && (
          <Pill tone={LEVEL_TONE[d.level]}>{LEVEL_TEXT[d.level]}</Pill>
        )}
        <span className="text-slate-600">
          {outcome.status === "duplicate" ? "Already recorded." : "Recorded."}
        </span>
      </div>
      {d.reasons.length > 0 && (
        <ul className="space-y-1 text-slate-700">
          {d.reasons.map((r) => (
            <li key={r.metric}>
              {r.label}: {r.value} {r.unit}{" "}
              <span className="text-xs text-slate-500">({r.rule})</span>
            </li>
          ))}
        </ul>
      )}
      {d.advice && <p className="text-slate-700">{d.advice}</p>}
      {d.referral_prefill && (
        <button
          type="button"
          className={btnSmall}
          onClick={() => onRefer(d.referral_prefill as ReferralPrefill)}
        >
          Prepare a referral
        </button>
      )}
    </div>
  );
}

function Body({ camp }: { camp: Camp }) {
  const [filters, setFilters] = useState<ScreeningFilters>({
    level: "",
    walkIn: "",
  });
  const summary = useCampSummary(camp.id);
  const list = useCampScreenings(camp.id, filters);
  const members = useCommunityMembers({
    search: "",
    status: "active",
    worker: "",
  });
  const record = useRecordScreening(camp.id);
  const [form, setForm] = useState<Form | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ScreeningOutcome | null>(null);
  const [referring, setReferring] = useState<ReferralPrefill | null>(null);
  const cancelled = camp.status === "cancelled";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const sys = num(form.systolic);
    const dia = num(form.diastolic);
    const entry: ScreeningEntry = {
      client_id: newClientId(),
      member: form.member || null,
      measured_at: localToIso(form.measured_at),
      ...(sys !== undefined ? { systolic_bp: sys } : {}),
      ...(dia !== undefined ? { diastolic_bp: dia } : {}),
      ...(num(form.heart_rate) !== undefined
        ? { heart_rate: num(form.heart_rate) }
        : {}),
      ...(num(form.temp) !== undefined ? { body_temp_f: num(form.temp) } : {}),
      ...(num(form.hb) !== undefined ? { hemoglobin: num(form.hb) } : {}),
      ...(num(form.glucose) !== undefined
        ? {
            blood_glucose: num(form.glucose),
            glucose_context: form.glucose_context,
          }
        : {}),
    };
    const measured = [
      "systolic_bp",
      "diastolic_bp",
      "heart_rate",
      "body_temp_f",
      "hemoglobin",
      "blood_glucose",
    ].some((k) => k in entry);
    if (!measured) return setProblem("Enter at least one measurement.");
    if ((sys === undefined) !== (dia === undefined))
      return setProblem("Blood pressure needs both numbers.");
    // The platform's plausibility limits, as the hospital's vitals forms use (a temperature
    // of 986 was sent to the server before; validation audit, 10 Dec 2026).
    const vitalsProblem = checkVitalValues({
      systolic_bp: form.systolic,
      diastolic_bp: form.diastolic,
      heart_rate: form.heart_rate,
      body_temp_f: form.temp,
      hemoglobin: form.hb,
      blood_glucose: form.glucose,
    });
    if (vitalsProblem) return setProblem(vitalsProblem);
    setProblem(null);
    record.mutate(entry, {
      onSuccess: (res) => {
        const r = res.results[0];
        setOutcome(r);
        // A refused entry keeps the form so it can be corrected and sent again.
        if (r.status !== "rejected") setForm(null);
      },
    });
  };

  const s = summary.data;
  const set = (patch: Partial<Form>) => form && setForm({ ...form, ...patch });

  return (
    <div className="space-y-6 px-5 pb-8">
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Figures
        </h3>
        <ErrorNote error={summary.error} />
        {s && (
          <>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Figure label="Screened" value={s.screened} />
              <Figure label="In your register" value={s.registered_women} />
              <Figure label="Walk-ins" value={s.walk_ins} />
              <Figure label="Out of range" value={s.out_of_range} />
              <Figure label="Refer today" value={s.refer_today} />
              <Figure label="Referred" value={s.referred} />
              <Figure label="Enrolled" value={s.enrolled} />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Counts of 1 to 4 people show as &quot;&lt;5&quot;. Levels come
              from MomCare&apos;s general safety table, not from a
              hospital&apos;s settings; they guide who to refer and are not a
              diagnosis.
            </p>
          </>
        )}
      </section>

      {referring && (
        <NewReferral prefill={referring} onDone={() => setReferring(null)} />
      )}

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Record a screening
        </h3>
        {cancelled ? (
          <p className="mt-2 text-sm text-slate-600">
            This camp was cancelled, so nothing can be recorded for it.
          </p>
        ) : form === null ? (
          <button
            type="button"
            className={`${btnSmall} mt-2`}
            onClick={() => {
              setForm(blank());
              setProblem(null);
            }}
          >
            Record a screening
          </button>
        ) : (
          <form
            onSubmit={submit}
            className="mt-3 grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2"
          >
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Who was measured
              <SelectField
                value={form.member}
                onChange={(e) => set({ member: e.target.value })}
                className={`${field} mt-1`}
              >
                <option value="">A walk-in, no name kept</option>
                {members.data
                  ?.filter((m) => !m.deidentified)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </SelectField>
            </label>
            {form.member === "" && (
              <p className="text-xs text-slate-500 sm:col-span-2">
                Her values count in the camp&apos;s figures only. With her
                agreement, add her to your register first so a referral can be
                sent for her.
              </p>
            )}
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Measured at
              <input
                required
                type="datetime-local"
                value={form.measured_at}
                max={nowInput()}
                onChange={(e) => set({ measured_at: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Systolic blood pressure (mmHg)
              <input
                type="number"
                inputMode="numeric"
                value={form.systolic}
                min={VITAL_LIMITS.systolic_bp.min}
                max={VITAL_LIMITS.systolic_bp.max}
                onChange={(e) => set({ systolic: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Diastolic blood pressure (mmHg)
              <input
                type="number"
                inputMode="numeric"
                value={form.diastolic}
                min={VITAL_LIMITS.diastolic_bp.min}
                max={VITAL_LIMITS.diastolic_bp.max}
                onChange={(e) => set({ diastolic: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Heart rate (beats per minute)
              <input
                type="number"
                inputMode="numeric"
                value={form.heart_rate}
                min={VITAL_LIMITS.heart_rate.min}
                max={VITAL_LIMITS.heart_rate.max}
                onChange={(e) => set({ heart_rate: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Temperature (°F)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.temp}
                min={VITAL_LIMITS.body_temp_f.min}
                max={VITAL_LIMITS.body_temp_f.max}
                onChange={(e) => set({ temp: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Haemoglobin (g/dL)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.hb}
                min={VITAL_LIMITS.hemoglobin.min}
                max={VITAL_LIMITS.hemoglobin.max}
                onChange={(e) => set({ hb: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Blood glucose (mg/dL)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.glucose}
                min={VITAL_LIMITS.blood_glucose.min}
                max={VITAL_LIMITS.blood_glucose.max}
                onChange={(e) => set({ glucose: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            {form.glucose.trim() !== "" && (
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                When the glucose was taken
                <SelectField
                  value={form.glucose_context}
                  onChange={(e) => set({ glucose_context: e.target.value })}
                  className={`${field} mt-1`}
                >
                  {GLUCOSE_CONTEXTS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </SelectField>
              </label>
            )}
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">
                This is a record of a screening, not a reading in a hospital
                chart, and it raises no alert.
              </p>
              {problem && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-[var(--c-high-border)] bg-[var(--c-high-soft)] px-4 py-3 text-sm text-[var(--c-high-text)]"
                >
                  {problem}
                </p>
              )}
              <ErrorNote error={record.error} />
              {outcome?.status === "rejected" && (
                <div className="mt-3">
                  <Outcome outcome={outcome} onRefer={setReferring} />
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="submit"
                  className={btnPrimary}
                  disabled={record.isPending}
                >
                  {record.isPending ? "Saving…" : "Record"}
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    setForm(null);
                    setOutcome(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        )}
        {outcome && outcome.status !== "rejected" && (
          <div className="mt-3">
            <Outcome outcome={outcome} onRefer={setReferring} />
          </div>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Everyone screened here
        </h3>
        <div className="mt-2 flex flex-wrap gap-3">
          <SelectField
            aria-label="Filter by level"
            value={filters.level}
            onChange={(e) =>
              setFilters({
                ...filters,
                level: e.target.value as ScreeningFilters["level"],
              })
            }
            className={`${field} max-w-xs`}
          >
            <option value="">Any result</option>
            <option value="low">In range</option>
            <option value="medium">Refer to a health facility</option>
            <option value="high">Refer today</option>
          </SelectField>
          <SelectField
            aria-label="Filter by who"
            value={filters.walkIn}
            onChange={(e) =>
              setFilters({
                ...filters,
                walkIn: e.target.value as ScreeningFilters["walkIn"],
              })
            }
            className={`${field} max-w-xs`}
          >
            <option value="">Everyone</option>
            <option value="false">Women in your register</option>
            <option value="true">Walk-ins</option>
          </SelectField>
        </div>
        <ErrorNote error={list.error} />
        {list.isLoading && (
          <p className="mt-3 text-sm text-slate-500">Loading…</p>
        )}
        {list.data?.length === 0 && (
          <p className="mt-3 text-sm text-slate-500">Nobody matches.</p>
        )}
        <ul className="mt-3 space-y-2">
          {list.data?.map((r) => {
            // A screening a later entry corrected is never referred from
            // (review batch 46): the hospital's frozen summary would carry the
            // values that were corrected away.
            const corrected = list.data?.some((o) => o.corrects === r.id);
            const prefill = corrected ? null : prefillOf(r);
            return (
              <li
                key={r.id}
                className="rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">
                    {r.member ? r.member.name : "Walk-in"}
                  </span>
                  {r.level && (
                    <Pill tone={LEVEL_TONE[r.level]}>
                      {LEVEL_TEXT[r.level]}
                    </Pill>
                  )}
                </div>
                <p className="text-xs text-slate-600">{valuesText(r)}</p>
                <p className="text-xs text-slate-500">
                  {new Date(r.measured_at).toLocaleString()} · by{" "}
                  {r.measured_by}
                  {r.corrects ? " · corrects an earlier entry" : ""}
                </p>
                {r.referral && (
                  <p className="text-xs text-slate-600">
                    Referral {r.referral.status.replace(/_/g, " ")}
                  </p>
                )}
                {prefill && (
                  <button
                    type="button"
                    className={`${btnSmall} mt-2`}
                    aria-label={`Refer ${r.member?.name ?? "her"} from this screening`}
                    onClick={() => setReferring(prefill)}
                  >
                    Prepare a referral
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <InfoNote>
        Sending a referral is always a person&apos;s choice, with her agreement.
        Nothing here reaches a hospital by itself.
      </InfoNote>
    </div>
  );
}

export function CampScreeningsDrawer({
  camp,
  onClose,
}: {
  camp: Camp;
  onClose: () => void;
}) {
  return (
    <Drawer label="Camp screenings" title={camp.title} onClose={onClose}>
      <Body camp={camp} />
    </Drawer>
  );
}
