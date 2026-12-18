"use client";

import { useState } from "react";

import { useCurrentCarePlan } from "@/features/care-plans/hooks/useCarePlan";
import { addDays, formatDay } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useExerciseLogs, useTimeline } from "../hooks";
import type { Schedule } from "../types";
import {
  DAY_BADGE,
  DAY_LABEL,
  describeSchedule,
  DOSE_BADGE,
  DOSE_LABEL,
  RANGES,
} from "../words";
import { ScheduleModal, StopModal } from "./ScheduleModals";
import { SelectField } from "@/shared/ui/SelectField";

type Dialog =
  | {
      kind: "set";
      medicationId: string;
      medication: string;
      existing?: Schedule;
    }
  | { kind: "stop"; schedule: Schedule }
  | null;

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
  const schedules = (base.data?.schedules ?? []).filter((s) => s.is_active);
  const byMedicine = new Map(schedules.map((s) => [s.medication_id, s]));
  const inPlan = new Set(medicines.map((m) => m.id));
  const orphaned = schedules.filter((s) => !inPlan.has(s.medication_id));

  return (
    <>
      <Card>
        <CardHeader>
          <h2 className="mc-card-title">Medicine reminders</h2>
          <p className="mc-card-sub">
            {canSchedule
              ? "Choose the times she is reminded for each medicine in her care plan."
              : "Only a doctor can set or stop reminders. You can see what was set."}
          </p>
        </CardHeader>
        <CardBody>
          {plan.isPending || base.isPending ? (
            <RowSkeleton count={2} variant="plain" />
          ) : plan.isError ? (
            // Not "no medicines": her care plan simply did not load.
            <EmptyState
              title="Could not load her care plan's medicines"
              text={
                plan.error instanceof Error
                  ? plan.error.message
                  : "Try again in a moment."
              }
            />
          ) : base.isError ? (
            <EmptyState
              title="Could not load the reminders"
              text={
                base.error instanceof Error
                  ? base.error.message
                  : "Try again in a moment."
              }
            />
          ) : medicines.length === 0 && orphaned.length === 0 ? (
            <EmptyState
              title="No medicines to remind her about"
              text="A doctor adds medicines in her care plan, then sets the times here."
            />
          ) : (
            <div className="mc-rows">
              {medicines.map((m) => {
                const s = byMedicine.get(m.id);
                return (
                  <div
                    key={m.id}
                    className="mc-row"
                    style={{ alignItems: "flex-start" }}
                  >
                    <div className="mc-row-main">
                      <div className="mc-row-title">{m.text}</div>
                      <div className="mc-row-meta">
                        {s
                          ? describeSchedule(s.times, s.start_date, s.end_date)
                          : "No reminders set"}
                      </div>
                    </div>
                    {canSchedule && planId && (
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="mc-btn-ghost mc-btn-sm"
                          onClick={() =>
                            setDialog({
                              kind: "set",
                              medicationId: m.id,
                              medication: m.text,
                              existing: s,
                            })
                          }
                        >
                          {s ? "Change times" : "Set times"}
                        </button>
                        {s && (
                          <button
                            type="button"
                            className="mc-btn-ghost mc-btn-sm"
                            onClick={() =>
                              setDialog({ kind: "stop", schedule: s })
                            }
                          >
                            Stop
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {orphaned.map((s) => (
                <div
                  key={s.id}
                  className="mc-row"
                  style={{ alignItems: "flex-start" }}
                >
                  <div className="mc-row-main">
                    <div className="mc-row-title">{s.medication}</div>
                    <div className="mc-row-meta">
                      {describeSchedule(s.times, s.start_date, s.end_date)} · no
                      longer in this week&apos;s care plan
                    </div>
                  </div>
                  {canSchedule && planId && (
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      onClick={() => setDialog({ kind: "stop", schedule: s })}
                    >
                      Stop
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div style={{ marginTop: 12 }}>
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">Did she take them?</h2>
            <p className="mc-card-sub">
              She confirms each dose in her app, for today or yesterday only.
            </p>
          </CardHeader>
          <CardBody>
            <div style={{ marginBottom: 12 }}>
              <label className="mc-label" htmlFor="adh-range">
                Period
              </label>
              <SelectField
                id="adh-range"
                className="mc-input"
                style={{ maxWidth: 220 }}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                {RANGES.map((r) => (
                  <option key={r.days} value={r.days}>
                    {r.label}
                  </option>
                ))}
              </SelectField>
            </div>
            {timeline.isPending ? (
              <RowSkeleton count={3} variant="plain" />
            ) : timeline.isError ? (
              <EmptyState
                title="Could not load her doses"
                text={
                  timeline.error instanceof Error
                    ? timeline.error.message
                    : "Try again in a moment."
                }
              />
            ) : (
              <>
                {timeline.data.missed_flag && (
                  <div
                    className="mc-alert mc-alert-error"
                    role="alert"
                    style={{ marginBottom: 12 }}
                  >
                    She has not taken her medicines for 3 days in a row, since{" "}
                    {formatDay(timeline.data.missed_flag.first_missed_day)}. Her
                    care team was told.
                  </div>
                )}
                <p style={{ margin: "0 0 12px", fontSize: 14 }}>
                  {timeline.data.adherence_pct === null
                    ? "No dose has come due in this period, so there is nothing to measure yet."
                    : `${timeline.data.adherence_pct}% of the doses that were due were taken.`}{" "}
                  Taken {timeline.data.counts.taken}, skipped{" "}
                  {timeline.data.counts.skipped}, not confirmed{" "}
                  {timeline.data.counts.missed}, not yet due{" "}
                  {timeline.data.counts.pending}.
                </p>
                {timeline.data.days.every((d) => d.doses.length === 0) ? (
                  <EmptyState
                    title="No doses in this period"
                    text="Reminders have not been set, or had not started yet."
                  />
                ) : (
                  <div className="mc-rows">
                    {[...timeline.data.days]
                      .reverse()
                      .filter((d) => d.doses.length > 0)
                      .map((d) => (
                        <div
                          key={d.date}
                          className="mc-row"
                          style={{ alignItems: "flex-start" }}
                        >
                          <div className="mc-row-main">
                            <div className="mc-row-title">
                              {formatDay(d.date)}
                            </div>
                            <div className="mc-row-meta">
                              {d.doses.map((x) => (
                                <span key={x.id} style={{ marginRight: 12 }}>
                                  {x.medication} {x.slot}{" "}
                                  <span
                                    className={`mc-badge ${DOSE_BADGE[x.status]}`}
                                  >
                                    {DOSE_LABEL[x.status]}
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                          <span className={`mc-badge ${DAY_BADGE[d.summary]}`}>
                            {DAY_LABEL[d.summary]}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <div style={{ marginTop: 12 }}>
        <Card>
          <CardHeader>
            <h2 className="mc-card-title">Exercise she marked done</h2>
            <p className="mc-card-sub">
              The last 14 days, from the activities in her care plan.
            </p>
          </CardHeader>
          <CardBody>
            {exercise.isPending ? (
              <RowSkeleton count={2} variant="plain" />
            ) : exercise.isError ? (
              <EmptyState
                title="Could not load her exercise"
                text={
                  exercise.error instanceof Error
                    ? exercise.error.message
                    : "Try again in a moment."
                }
              />
            ) : exercise.data.logs.length === 0 ? (
              <EmptyState
                title="Nothing logged"
                text="She has not marked any exercise in this period."
              />
            ) : (
              <>
                <p style={{ margin: "0 0 12px", fontSize: 14 }}>
                  She exercised on {exercise.data.days_with_exercise} of the
                  last 14 days.
                </p>
                <div className="mc-rows">
                  {exercise.data.logs.map((l) => (
                    <div key={l.id} className="mc-row">
                      <div className="mc-row-main">
                        <div className="mc-row-title">{l.label}</div>
                        <div className="mc-row-meta">{formatDay(l.date)}</div>
                      </div>
                      <span
                        className={`mc-badge ${l.done ? "mc-badge-stable" : "mc-badge-neutral"}`}
                      >
                        {l.done ? "Done" : "Not done"}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>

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
    </>
  );
}
