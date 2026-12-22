"use client";

import { useState } from "react";
import { SearchX, UserRound } from "lucide-react";

import { DayLeaf, Dot, Empty, Figures } from "../../components/blocks";
import { Drawer, DrawerPart } from "../../components/Drawer";
import { ListSkeleton } from "../../components/NgoSkeletons";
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
import { Face } from "@/shared/faces/Face";
import { Loader } from "@/shared/ui/Loader";
import { dayTime } from "../../components/when";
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

function Outcome({
  outcome,
  onRefer,
}: {
  outcome: ScreeningOutcome;
  onRefer: (p: ReferralPrefill) => void;
}) {
  if (outcome.status === "rejected" || !outcome.data)
    return <ErrorNote error={new Error(rejectionText(outcome.errors))} />;
  const d = outcome.data;
  return (
    <div className="ngo-box ngo-answer">
      <div className="ngo-actions">
        {d.level && (
          <Pill tone={LEVEL_TONE[d.level]}>{LEVEL_TEXT[d.level]}</Pill>
        )}
        <span>
          {outcome.status === "duplicate" ? "Already recorded." : "Recorded."}
        </span>
      </div>
      {d.reasons.length > 0 && (
        <ul>
          {d.reasons.map((r) => (
            <li key={r.metric}>
              {r.label}: {r.value} {r.unit}{" "}
              <span className="ngo-hint">({r.rule})</span>
            </li>
          ))}
        </ul>
      )}
      {d.advice && <p>{d.advice}</p>}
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
    <>
      <DrawerPart title="Figures">
        <ErrorNote error={summary.error} />
        {summary.isLoading && (
          <Loader kind="report" size="sm" label="Loading figures" />
        )}
        {s && (
          <>
            <Figures
              items={[
                { label: "Screened", value: s.screened, tone: "main" },
                { label: "In your register", value: s.registered_women },
                { label: "Walk-ins", value: s.walk_ins },
                {
                  label: "Out of range",
                  value: s.out_of_range,
                  tone: "medium",
                },
                { label: "Refer today", value: s.refer_today, tone: "high" },
                { label: "Referred", value: s.referred },
                { label: "Enrolled", value: s.enrolled },
              ]}
            />
            <p className="ngo-hint">
              Counts of 1 to 4 people show as &quot;&lt;5&quot;. Levels come
              from MomCare&apos;s general safety table, not from a
              hospital&apos;s settings; they guide who to refer and are not a
              diagnosis.
            </p>
          </>
        )}
      </DrawerPart>

      {referring && (
        <NewReferral prefill={referring} onDone={() => setReferring(null)} />
      )}

      <DrawerPart title="Record a screening">
        {cancelled ? (
          <p className="ngo-text">
            This camp was cancelled, so nothing can be recorded for it.
          </p>
        ) : form === null ? (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(blank());
              setProblem(null);
            }}
          >
            Record a screening
          </button>
        ) : (
          <form onSubmit={submit} className="ngo-box ngo-form">
            <label className="ngo-field ngo-wide">
              Who was measured
              <SelectField
                value={form.member}
                onChange={(e) => set({ member: e.target.value })}
                className={field}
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
              <p className="ngo-hint ngo-wide">
                Her values count in the camp&apos;s figures only. With her
                agreement, add her to your register first so a referral can be
                sent for her.
              </p>
            )}
            <label className="ngo-field ngo-wide">
              Measured at
              <input
                required
                type="datetime-local"
                value={form.measured_at}
                max={nowInput()}
                onChange={(e) => set({ measured_at: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Systolic blood pressure (mmHg)
              <input
                type="number"
                inputMode="numeric"
                value={form.systolic}
                min={VITAL_LIMITS.systolic_bp.min}
                max={VITAL_LIMITS.systolic_bp.max}
                onChange={(e) => set({ systolic: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Diastolic blood pressure (mmHg)
              <input
                type="number"
                inputMode="numeric"
                value={form.diastolic}
                min={VITAL_LIMITS.diastolic_bp.min}
                max={VITAL_LIMITS.diastolic_bp.max}
                onChange={(e) => set({ diastolic: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Heart rate (beats per minute)
              <input
                type="number"
                inputMode="numeric"
                value={form.heart_rate}
                min={VITAL_LIMITS.heart_rate.min}
                max={VITAL_LIMITS.heart_rate.max}
                onChange={(e) => set({ heart_rate: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Temperature (°F)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.temp}
                min={VITAL_LIMITS.body_temp_f.min}
                max={VITAL_LIMITS.body_temp_f.max}
                onChange={(e) => set({ temp: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Haemoglobin (g/dL)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.hb}
                min={VITAL_LIMITS.hemoglobin.min}
                max={VITAL_LIMITS.hemoglobin.max}
                onChange={(e) => set({ hb: e.target.value })}
                className={field}
              />
            </label>
            <label className="ngo-field">
              Blood glucose (mg/dL)
              <input
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.glucose}
                min={VITAL_LIMITS.blood_glucose.min}
                max={VITAL_LIMITS.blood_glucose.max}
                onChange={(e) => set({ glucose: e.target.value })}
                className={field}
              />
            </label>
            {form.glucose.trim() !== "" && (
              <label className="ngo-field ngo-wide">
                When the glucose was taken
                <SelectField
                  value={form.glucose_context}
                  onChange={(e) => set({ glucose_context: e.target.value })}
                  className={field}
                >
                  {GLUCOSE_CONTEXTS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </SelectField>
              </label>
            )}
            <div className="ngo-wide ngo-stackgap">
              <p className="ngo-hint">
                This is a record of a screening, not a reading in a hospital
                chart, and it raises no alert.
              </p>
              {problem && <ErrorNote error={new Error(problem)} />}
              <ErrorNote error={record.error} />
              {outcome?.status === "rejected" && (
                <Outcome outcome={outcome} onRefer={setReferring} />
              )}
              <div className="ngo-actions">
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
          <div className="ngo-gaptop">
            <Outcome outcome={outcome} onRefer={setReferring} />
          </div>
        )}
      </DrawerPart>

      <DrawerPart title="Everyone screened here">
        <div className="ngo-pairrow">
          <SelectField
            aria-label="Filter by level"
            value={filters.level}
            onChange={(e) =>
              setFilters({
                ...filters,
                level: e.target.value as ScreeningFilters["level"],
              })
            }
            className={field}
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
            className={field}
          >
            <option value="">Everyone</option>
            <option value="false">Women in your register</option>
            <option value="true">Walk-ins</option>
          </SelectField>
        </div>
        <ErrorNote error={list.error} />
        {list.isLoading && <ListSkeleton rows={3} />}
        {list.data?.length === 0 && (
          <Empty icon={SearchX} title="Nobody matches." />
        )}
        <ul className="ngo-boxes">
          {list.data?.map((r) => {
            // A screening a later entry corrected is never referred from
            // (review batch 46): the hospital's frozen summary would carry the
            // values that were corrected away.
            const corrected = list.data?.some((o) => o.corrects === r.id);
            const prefill = corrected ? null : prefillOf(r);
            return (
              <li key={r.id} className="ngo-box">
                <div className="ngo-part-head">
                  <span className="ngo-who">
                    {r.member ? (
                      <Face id={r.member.id} size={40} palette="ngo" />
                    ) : (
                      <Dot icon={UserRound} size={18} />
                    )}
                    <span className="ngo-who-name">
                      {r.member ? r.member.name : "Walk-in"}
                    </span>
                  </span>
                  {r.level && (
                    <Pill tone={LEVEL_TONE[r.level]}>
                      {LEVEL_TEXT[r.level]}
                    </Pill>
                  )}
                </div>
                <p className="ngo-text">{valuesText(r)}</p>
                <p className="ngo-hint">
                  {dayTime(r.measured_at)} · by {r.measured_by}
                  {r.corrects ? " · corrects an earlier entry" : ""}
                </p>
                {r.referral && (
                  <p className="ngo-hint">
                    Referral {r.referral.status.replace(/_/g, " ")}
                  </p>
                )}
                {prefill && (
                  <button
                    type="button"
                    className={`${btnSmall} ngo-gaptop`}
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
      </DrawerPart>
      <InfoNote>
        Sending a referral is always a person&apos;s choice, with her agreement.
        Nothing here reaches a hospital by itself.
      </InfoNote>
    </>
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
    <Drawer
      label="Camp screenings"
      title={camp.title}
      lead={<DayLeaf iso={camp.starts_at} tone="lime" />}
      badges={camp.address}
      onClose={onClose}
    >
      <Body camp={camp} />
    </Drawer>
  );
}
