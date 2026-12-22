"use client";

import { useState } from "react";

import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";

import { useNutritionLog } from "../hooks";
import type { ConditionKey } from "../types";
import {
  CONDITION_LABEL,
  DEFAULT_RANGE,
  NOT_REVIEWED,
  OFF_TEXT,
  RANGES,
  dayTitle,
  fromFor,
  isFeatureOff,
  scoreBars,
  trimesterText,
  type RangeDays,
} from "../words";
import { DayCard } from "./DayCard";
import s from "./nutrition.module.css";

/**
 * What she ate, day by day, from her app, and the score each day earned. Read-only: staff never write her log.
 * The score is a prompt for a conversation about food, not a verdict or a diet.
 */
export function NutritionPanel({
  pregnancyId,
  zone,
}: {
  pregnancyId: string;
  zone: string | null;
}) {
  const [days, setDays] = useState<RangeDays>(DEFAULT_RANGE);
  const q = useNutritionLog(pregnancyId, fromFor(days, zone));

  if (q.isError && isFeatureOff(q.error))
    return (
      <p className="mc-alert mc-alert-notice" role="status">
        {OFF_TEXT}
      </p>
    );

  const log = q.data;
  return (
    <div className={s.page}>
      <section className={s.card} aria-label="Food log and nutrition score">
        <div className={s.head}>
          <div>
            <h2>Food log and nutrition score</h2>
            <p>What she logged in her app. You cannot change her log.</p>
          </div>
          <Switch
            label="Show"
            options={RANGES.map((n) => ({
              value: String(n),
              label: `Last ${n} days`,
            }))}
            value={String(days)}
            onChange={(v) => setDays(Number(v) as RangeDays)}
          />
        </div>
        {q.isPending ? (
          <Loader kind="water" label="Loading her food log" />
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the food log."}
          </p>
        ) : (
          <>
            <ul className={s.figs} aria-label="Her food log in figures">
              <li className={s.lead} data-empty={log!.average_score === null}>
                <span>Average score</span>
                <b>
                  {log!.average_score === null
                    ? "No score yet"
                    : log!.average_score}
                </b>
                {log!.average_score !== null && <span>out of 100</span>}
              </li>
              <li>
                <span>Days logged</span>
                <b>
                  {log!.days_logged} of {log!.days.length}
                </b>
              </li>
              <li>
                <span>From</span>
                <b>{dayTitle(log!.from)}</b>
              </li>
              <li>
                <span>To</span>
                <b>{dayTitle(log!.to)}</b>
              </li>
            </ul>
            {log!.days_logged > 0 && (
              <>
                <AxisBars
                  label="Her nutrition score on each day"
                  yLabel="Score out of 100"
                  height={200}
                  series={[{ key: "score", label: "Score", tone: "main" }]}
                  bars={scoreBars(log!.days)}
                />
                <p className={s.chartNote}>
                  A day with no bar had nothing logged or scored 0: its card
                  below says which.
                </p>
              </>
            )}
            {(log!.gestational_age || log!.conditions.length > 0) && (
              <p className={s.scored}>
                {log!.gestational_age
                  ? `Scored for ${log!.gestational_age}${log!.trimester ? ` (${trimesterText(log!.trimester)})` : ""}.`
                  : ""}
                {log!.conditions.length > 0 && " Counted with her conditions:"}
              </p>
            )}
            {log!.conditions.length > 0 && (
              <ul className={s.conditions} aria-label="Conditions counted">
                {log!.conditions.map((k: ConditionKey) => (
                  <li key={k}>
                    <strong>{CONDITION_LABEL[k]}</strong>
                    {log!.condition_evidence[k]?.rule
                      ? `: ${log!.condition_evidence[k]?.rule}`
                      : ""}
                  </li>
                ))}
              </ul>
            )}
            <p className={s.hint}>{NOT_REVIEWED}</p>
          </>
        )}
      </section>

      {log &&
        (log.days_logged === 0 ? (
          <section className={s.card} aria-label="Each day">
            <p className={s.none}>
              <b>Nothing logged</b>
              She has not logged any food in this time.
            </p>
          </section>
        ) : (
          <ul className={s.days} aria-label="Each day">
            {log.days.map((d) => (
              <li key={d.date}>
                <DayCard day={d} />
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
