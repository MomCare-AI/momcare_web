"use client";

import { useState } from "react";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
  trimesterText,
  type RangeDays,
} from "../words";
import { DayCard } from "./DayCard";
import { SelectField } from "@/shared/ui/SelectField";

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

  const picker = (
    <div style={{ marginBottom: 14 }}>
      <label className="mc-label" htmlFor="nutrition-range">
        Show
      </label>
      <SelectField
        id="nutrition-range"
        className="mc-input"
        style={{ maxWidth: 220 }}
        value={days}
        onChange={(e) => setDays(Number(e.target.value) as RangeDays)}
      >
        {RANGES.map((n) => (
          <option key={n} value={n}>
            Last {n} days
          </option>
        ))}
      </SelectField>
    </div>
  );

  if (q.isError && isFeatureOff(q.error))
    return (
      <p className="mc-alert mc-alert-notice" role="status">
        {OFF_TEXT}
      </p>
    );

  return (
    <>
      <Card style={{ marginBottom: 18 }}>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Food log and nutrition score</h2>
            <p className="mc-card-sub">
              What she logged in her app. You cannot change her log.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {picker}
          {q.isPending ? (
            <RowSkeleton count={3} variant="plain" />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load the food log."}
            </p>
          ) : (
            <>
              <p className="mc-meta" style={{ marginTop: 0 }}>
                {dayTitle(q.data.from)} to {dayTitle(q.data.to)} · logged on{" "}
                {q.data.days_logged} of {q.data.days.length} days
                {q.data.average_score !== null
                  ? ` · average score ${q.data.average_score} out of 100`
                  : " · no score yet"}
              </p>
              {(q.data.gestational_age || q.data.conditions.length > 0) && (
                <p className="mc-meta">
                  {q.data.gestational_age
                    ? `Scored for ${q.data.gestational_age}${q.data.trimester ? ` (${trimesterText(q.data.trimester)})` : ""}.`
                    : ""}
                  {q.data.conditions.length > 0 &&
                    " Counted with her conditions:"}
                </p>
              )}
              {q.data.conditions.length > 0 && (
                <ul
                  aria-label="Conditions counted"
                  style={{ margin: "0 0 10px", paddingLeft: 18 }}
                >
                  {q.data.conditions.map((k: ConditionKey) => (
                    <li key={k} className="mc-meta">
                      <strong>{CONDITION_LABEL[k]}</strong>
                      {q.data.condition_evidence[k]?.rule
                        ? `: ${q.data.condition_evidence[k]?.rule}`
                        : ""}
                    </li>
                  ))}
                </ul>
              )}
              <p className="mc-hint">{NOT_REVIEWED}</p>
            </>
          )}
        </CardBody>
      </Card>

      {q.data &&
        (q.data.days_logged === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                title="Nothing logged"
                text="She has not logged any food in this time."
              />
            </CardBody>
          </Card>
        ) : (
          q.data.days.map((d) => <DayCard key={d.date} day={d} />)
        ))}
    </>
  );
}
