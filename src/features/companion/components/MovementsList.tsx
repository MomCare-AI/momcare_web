"use client";

import Link from "next/link";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { AxisBars } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useMovements } from "../hooks";
import { OFF, isFeatureOff, movementBars } from "../words";
import s from "./companion.module.css";

const PATTERN_SERIES = [
  { key: "as_usual", label: "As usual", tone: "main" },
  { key: "less_than_usual", label: "Less than usual", tone: "medium" },
  { key: "none", label: "No movement", tone: "high" },
] as const;

/** The baby-movement logs she kept. There is no count to judge them by: a reduced pattern has already filed the danger sign. */
export function MovementsList({
  pregnancyId,
  zone,
}: {
  pregnancyId: string;
  zone: string | null;
}) {
  const [page, setPage] = useState(1);
  const q = useMovements(pregnancyId, page);
  const logs = q.data?.results ?? [];
  const reduced = logs.filter((l) => l.pattern !== "as_usual").length;
  const filed = logs.filter((l) => l.reported_as_danger_sign).length;
  return (
    <section className={s.card} aria-label="Baby movements">
      <div className={s.head}>
        <div>
          <h2>Baby movements</h2>
          <p>
            What she logged in her app, newest first. There is no number to
            judge a log by: less than usual is what counts.
          </p>
        </div>
      </div>
      {q.isPending ? (
        <Loader kind="pulse" label="Loading her movement logs" />
      ) : q.isError ? (
        isFeatureOff(q.error) ? (
          <EmptyState
            title={OFF.fetal_movements.title}
            text={OFF.fetal_movements.text}
          />
        ) : (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the movement logs."}
          </p>
        )
      ) : logs.length === 0 ? (
        <p className={s.quiet}>
          <b>No movement logs</b>
          She has not logged her baby&apos;s movements in her app.
        </p>
      ) : (
        <>
          <ul className={s.figs} aria-label="The logs on this page">
            <li>
              <span>Logs</span>
              <b>{logs.length}</b>
            </li>
            <li>
              <span>Less than usual or none</span>
              <b>{reduced}</b>
            </li>
            <li>
              <span>Filed as a danger sign</span>
              <b>{filed}</b>
            </li>
          </ul>
          <AxisBars
            label="Her movement logs on each day, by what she felt"
            yLabel="Logs"
            height={180}
            series={PATTERN_SERIES.map((x) => ({ ...x }))}
            bars={movementBars(logs, zone)}
          />
          <p className={s.chartNote}>
            Drawn from the logs on this page, by the day on the hospital&apos;s
            clock. A day with no bar has no log.
          </p>
          <ul className={s.list}>
            {logs.map((l) => {
              const when = formatZoned(l.started_at, zone);
              return (
                <li key={l.id}>
                  <article
                    className={s.entry}
                    aria-label={`Movement log on ${when}`}
                  >
                    <div className={s.entryHead}>
                      <h3>{when}</h3>
                      <span
                        className={s.pill}
                        data-tone={l.pattern === "as_usual" ? "ok" : "concern"}
                      >
                        {l.pattern_display}
                      </span>
                      {l.gestational_age && (
                        <span className={s.plain}>{l.gestational_age}</span>
                      )}
                    </div>
                    {(l.duration_minutes !== null ||
                      l.movements_counted !== null) && (
                      <ul className={s.facts}>
                        {l.duration_minutes !== null && (
                          <li>
                            <span>Watched for</span>
                            <b>{l.duration_minutes} minutes</b>
                          </li>
                        )}
                        {l.movements_counted !== null && (
                          <li>
                            <span>Movements she counted</span>
                            <b>{l.movements_counted}</b>
                          </li>
                        )}
                      </ul>
                    )}
                    {l.note && <p className={s.line}>Her note: {l.note}</p>}
                    {l.reported_as_danger_sign && (
                      <p className={s.filed}>
                        Filed as a danger sign.{" "}
                        {l.alert_id && (
                          <Link href="/dashboard/alerts" className="mc-link">
                            Open the alerts
                          </Link>
                        )}
                      </p>
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
          <Pager
            page={page}
            totalPages={q.data.total_pages}
            count={q.data.count}
            onPage={setPage}
          />
        </>
      )}
    </section>
  );
}
