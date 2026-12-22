"use client";

import { useState } from "react";
import { AlarmClock, Pill } from "lucide-react";

import { useCurrentCarePlan } from "@/features/care-plans/hooks/useCarePlan";
import { addDays, formatDay } from "@/shared/lib/zoned";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { Switch } from "@/shared/ui/Switch";

import { useExerciseLogs, useTimeline } from "../hooks";
import type { Schedule } from "../types";
import {
  DAY_LABEL,
  DOSE_LABEL,
  DOSE_ORDER,
  RANGES,
  doseBars,
  exerciseBars,
  scheduleSpan,
} from "../words";
import { ScheduleModal, StopModal } from "./ScheduleModals";
import s from "./adherence.module.css";

type Dialog =
  | {
      kind: "set";
      medicationId: string;
      medication: string;
      existing?: Schedule;
    }
  | { kind: "stop"; schedule: Schedule }
  | null;

/**
 * The same colours as the dots beside the figures above the chart: taken in blue, skipped in a
 * lighter blue, not confirmed in ink, not yet due in grey. A dose is not a clinical risk, so the
 * amber and red of risk stay out of this chart, and lime is left for the one highlighted bar.
 */
const DOSE_TONE = {
  taken: "main",
  skipped: "soft",
  missed: "ink",
  pending: "none",
} as const;

/** The colour a day's summary takes: all taken, a dose missed, or still running. */
const DAY_DOSE = {
  taken: "taken",
  missed: "missed",
  pending: "pending",
  none: "pending",
} as const;

/** A load that failed: said as a failure, never as "nothing here". */
function Failed({ title, error }: { title: string; error: unknown }) {
  return (
    <div className={s.failed} role="alert">
      <b>{title}</b>
      <span>
        {error instanceof Error ? error.message : "Try again in a moment."}
      </span>
    </div>
  );
}

/** Her medicines: when she is reminded, whether she took them, and what exercise she marked done. */
export function AdherencePanel({
  pregnancyId,
  canSchedule,
}: {
  pregnancyId: string;
  canSchedule: boolean;
}) {
  const [days, setDays] = useState<number>(14);
  const [dialog, setDialog] = useState<Dialog>(null);
  const base = useTimeline(pregnancyId);
  // Wider ranges count back from her own "today", which only the server knows.
  const today = base.data?.today;
  const wide = useTimeline(
    pregnancyId,
    today ? addDays(today, -(days - 1)) : undefined,
    today,
    days !== 14 && !!today
  );
  const timeline = days === 14 ? base : wide;
  const plan = useCurrentCarePlan(pregnancyId);
  const exercise = useExerciseLogs(pregnancyId);

  const planId = plan.data?.care_plan?.id;
  const medicines = plan.data?.care_plan?.medications ?? [];
  const schedules = (base.data?.schedules ?? []).filter((x) => x.is_active);
  const byMedicine = new Map(schedules.map((x) => [x.medication_id, x]));
  const inPlan = new Set(medicines.map((m) => m.id));
  const orphaned = schedules.filter((x) => !inPlan.has(x.medication_id));

  const t = timeline.data;
  const dosed = t
    ? [...t.days].reverse().filter((d) => d.doses.length > 0)
    : [];

  const times = (x: Schedule, name: string) => (
    <>
      <ul className={s.times} aria-label={`Reminder times for ${name}`}>
        {[...x.times].sort().map((time) => (
          <li key={time}>
            <AlarmClock size={14} strokeWidth={2} aria-hidden />
            {time}
          </li>
        ))}
      </ul>
      <p>{scheduleSpan(x.start_date, x.end_date)}</p>
    </>
  );

  return (
    <div className={s.page}>
      <section
        className={`${s.card} ${s.taken}`}
        data-alone={dosed.length === 0}
        aria-label="Did she take them?"
      >
        <div className={s.head}>
          <div>
            <h2>Did she take them?</h2>
            <p>
              She confirms each dose in her app, for today or yesterday only.
            </p>
          </div>
          <Switch
            label="Period"
            options={RANGES.map((r) => ({
              value: String(r.days),
              label: r.label,
            }))}
            value={String(days)}
            onChange={(v) => setDays(Number(v))}
          />
        </div>
        {timeline.isPending ? (
          <Loader kind="report" label="Loading her doses" />
        ) : timeline.isError ? (
          <Failed title="Could not load her doses" error={timeline.error} />
        ) : (
          <>
            {t!.missed_flag && (
              <div className="mc-alert mc-alert-error" role="alert">
                She has not taken her medicines for 3 days in a row, since{" "}
                {formatDay(t!.missed_flag.first_missed_day)}. Her care team was
                told.
              </div>
            )}
            <ul className={s.figs} aria-label="Her doses in this period">
              <li className={s.lead} data-empty={t!.adherence_pct === null}>
                {t!.adherence_pct === null ? (
                  <>
                    <b>Nothing due yet</b>
                    <span>
                      No dose has come due in this period, so there is nothing
                      to measure yet.
                    </span>
                  </>
                ) : (
                  <>
                    <b>{t!.adherence_pct}%</b>
                    <span>of the doses that were due were taken</span>
                  </>
                )}
              </li>
              {DOSE_ORDER.map((state) => (
                <li key={state} data-dose={state}>
                  <span>{DOSE_LABEL[state]}</span>
                  <b>{t!.counts[state]}</b>
                </li>
              ))}
            </ul>
            {dosed.length === 0 ? (
              <p className={s.quiet}>
                <span>
                  <b>No doses in this period</b>
                  Reminders have not been set, or had not started yet.
                </span>
              </p>
            ) : (
              <AxisBars
                label="Her doses on each day of the period"
                yLabel="Doses"
                xLabel="Day"
                height={240}
                series={DOSE_ORDER.map((state) => ({
                  key: state,
                  label: DOSE_LABEL[state],
                  tone: DOSE_TONE[state],
                }))}
                bars={doseBars(t!.days)}
              />
            )}
          </>
        )}
      </section>

      {dosed.length > 0 && (
        <section className={`${s.card} ${s.days}`} aria-label="Day by day">
          <div className={s.head}>
            <div>
              <h2>Day by day</h2>
              <p>Newest first. Days without a dose are left out.</p>
            </div>
          </div>
          <ul className={s.dayList}>
            {dosed.map((d) => (
              <li key={d.date} className={s.day}>
                <div className={s.dayHead}>
                  <b>{formatDay(d.date)}</b>
                  <span className={s.state} data-dose={DAY_DOSE[d.summary]}>
                    {DAY_LABEL[d.summary]}
                  </span>
                </div>
                <ul className={s.doses}>
                  {d.doses.map((x) => (
                    <li key={x.id}>
                      <span className={s.time}>{x.slot}</span>
                      <span>{x.medication}</span>
                      <span className={s.state} data-dose={x.status}>
                        {DOSE_LABEL[x.status]}
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        className={`${s.card} ${s.meds}`}
        aria-label="Medicine reminders"
      >
        <div className={s.head}>
          <div>
            <h2>Medicine reminders</h2>
            <p>
              {canSchedule
                ? "Choose the times she is reminded for each medicine in her care plan."
                : "Only a doctor can set or stop reminders. You can see what was set."}
            </p>
          </div>
        </div>
        {plan.isPending || base.isPending ? (
          <RowSkeleton count={2} variant="plain" />
        ) : plan.isError ? (
          // Not "no medicines": her care plan simply did not load.
          <Failed
            title="Could not load her care plan's medicines"
            error={plan.error}
          />
        ) : base.isError ? (
          <Failed title="Could not load the reminders" error={base.error} />
        ) : medicines.length === 0 && orphaned.length === 0 ? (
          <p className={s.quiet}>
            <span className="mc-dot" aria-hidden>
              <Pill size={20} strokeWidth={1.9} />
            </span>
            <span>
              <b>No medicines to remind her about</b>A doctor adds medicines in
              her care plan, then sets the times here.
            </span>
          </p>
        ) : (
          <ul className={s.medList}>
            {medicines.map((m) => {
              const x = byMedicine.get(m.id);
              return (
                <li key={m.id} className={s.med}>
                  <span
                    className="mc-dot"
                    data-tone={x ? "soft" : undefined}
                    aria-hidden
                  >
                    <Pill size={20} strokeWidth={1.9} />
                  </span>
                  <div>
                    <h3>{m.text}</h3>
                    {x ? times(x, m.text) : <p>No reminders set</p>}
                  </div>
                  {canSchedule && planId && (
                    <div className={s.medActions}>
                      <button
                        type="button"
                        className={
                          x ? "mc-btn-ghost mc-btn-sm" : "mc-btn mc-btn-sm"
                        }
                        onClick={() =>
                          setDialog({
                            kind: "set",
                            medicationId: m.id,
                            medication: m.text,
                            existing: x,
                          })
                        }
                      >
                        {x ? "Change times" : "Set times"}
                      </button>
                      {x && (
                        <button
                          type="button"
                          className="mc-btn-ghost mc-btn-sm"
                          onClick={() =>
                            setDialog({ kind: "stop", schedule: x })
                          }
                        >
                          Stop
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            {orphaned.map((x) => (
              <li key={x.id} className={s.med}>
                <span className="mc-dot" aria-hidden>
                  <Pill size={20} strokeWidth={1.9} />
                </span>
                <div>
                  <h3>{x.medication}</h3>
                  {times(x, x.medication)}
                  <span className={s.gone}>
                    No longer in this week&apos;s care plan
                  </span>
                </div>
                {canSchedule && planId && (
                  <div className={s.medActions}>
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      onClick={() => setDialog({ kind: "stop", schedule: x })}
                    >
                      Stop
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className={`${s.card} ${s.exercise}`}
        aria-label="Exercise she marked done"
      >
        <div className={s.head}>
          <div>
            <h2>Exercise she marked done</h2>
            <p>The last 14 days, from the activities in her care plan.</p>
          </div>
        </div>
        {exercise.isPending ? (
          <Loader kind="water" size="sm" label="Loading her exercise" />
        ) : exercise.isError ? (
          <Failed title="Could not load her exercise" error={exercise.error} />
        ) : exercise.data.logs.length === 0 ? (
          <p className={s.quiet}>
            <span>
              <b>Nothing logged</b>
              She has not marked any exercise in this period.
            </span>
          </p>
        ) : (
          <>
            <p className={s.exLead}>
              <b>{exercise.data.days_with_exercise}</b> of the last 14 days with
              exercise
            </p>
            <AxisBars
              label="Activities she marked on each of the last 14 days"
              yLabel="Activities"
              height={170}
              series={[
                { key: "done", label: "Marked done", tone: "main" },
                { key: "not", label: "Marked not done", tone: "none" },
              ]}
              bars={exerciseBars(
                exercise.data.logs,
                exercise.data.from,
                exercise.data.to
              )}
            />
            <ul className={s.logs} aria-label="Exercise she marked">
              {exercise.data.logs.map((l) => (
                <li key={l.id}>
                  <span>
                    {l.label}
                    <small>{formatDay(l.date)}</small>
                  </span>
                  <span
                    className={s.state}
                    data-dose={l.done ? "taken" : "pending"}
                  >
                    {l.done ? "Done" : "Not done"}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {dialog?.kind === "set" && planId && (
        <ScheduleModal
          planId={planId}
          medicationId={dialog.medicationId}
          medication={dialog.medication}
          existing={dialog.existing}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "stop" && planId && (
        <StopModal
          planId={planId}
          schedule={dialog.schedule}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
