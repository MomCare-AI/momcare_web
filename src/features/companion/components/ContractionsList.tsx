"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { AxisBars } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useContractions } from "../hooks";
import type { ContractionSession } from "../types";
import {
  OFF,
  contractionLine,
  intervalBars,
  isFeatureOff,
  secondsText,
} from "../words";
import s from "./companion.module.css";

/** The newest session drawn: how far apart her contractions started. Numbers only, no conclusion. */
function Newest({
  session,
  zone,
}: {
  session: ContractionSession;
  zone: string | null;
}) {
  const n = session.numbers;
  return (
    <figure className={s.figure}>
      <ul
        className={s.figs}
        aria-label={`Her newest session, ${formatZoned(session.started_at, zone)}`}
      >
        <li>
          <span>Contractions timed</span>
          <b>{n.count}</b>
        </li>
        <li>
          <span>Average length</span>
          <b>{secondsText(n.average_duration_seconds) ?? "Not known"}</b>
        </li>
        <li>
          <span>Starting every</span>
          <b>
            {n.count < 2
              ? "No gap"
              : (secondsText(n.average_interval_seconds) ?? "Not known")}
          </b>
        </li>
      </ul>
      {n.intervals_seconds.length > 0 ? (
        <AxisBars
          label="Minutes from the start of one contraction to the start of the next, in her newest session"
          yLabel="Minutes apart"
          xLabel="Contractions"
          height={170}
          series={[{ key: "gap", label: "Minutes apart", tone: "main" }]}
          bars={intervalBars(n)}
        />
      ) : (
        <p className={s.quiet}>
          There is no gap to draw: she timed fewer than two contractions in her
          newest session.
        </p>
      )}
      <figcaption className={s.chartNote}>
        Her newest session, started {formatZoned(session.started_at, zone)}.
      </figcaption>
    </figure>
  );
}

/** The contraction-timer sessions she saved. Arithmetic only: when to come in is the maternity unit's advice, not a number's. */
export function ContractionsList({
  pregnancyId,
  zone,
}: {
  pregnancyId: string;
  zone: string | null;
}) {
  const [page, setPage] = useState(1);
  const q = useContractions(pregnancyId, page);
  const sessions = q.data?.results ?? [];
  const note = sessions[0]?.numbers_note;
  return (
    <section className={s.card} aria-label="Contractions">
      <div className={s.head}>
        <div>
          <h2>Contractions</h2>
          <p>The sessions she timed in her app, newest first.</p>
        </div>
      </div>
      {q.isPending ? (
        <Loader kind="pulse" label="Loading her contraction sessions" />
      ) : q.isError ? (
        isFeatureOff(q.error) ? (
          <EmptyState
            title={OFF.contraction_timer.title}
            text={OFF.contraction_timer.text}
          />
        ) : (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the contraction sessions."}
          </p>
        )
      ) : sessions.length === 0 ? (
        <p className={s.quiet}>
          <b>No contraction sessions</b>
          She has not timed any contractions in her app.
        </p>
      ) : (
        <>
          {note && <p className={s.numbersNote}>{note}</p>}
          {page === 1 && <Newest session={sessions[0]} zone={zone} />}
          <ul className={s.list}>
            {sessions.map((x) => {
              const when = formatZoned(x.started_at, zone);
              return (
                <li key={x.id}>
                  <article
                    className={s.entry}
                    aria-label={`Contraction session on ${when}`}
                  >
                    <div className={s.entryHead}>
                      <h3>{when}</h3>
                      {x.gestational_age && (
                        <span className={s.plain}>{x.gestational_age}</span>
                      )}
                      {x.before_37_weeks === true && (
                        <span className={s.pill} data-tone="note">
                          Before 37 weeks
                        </span>
                      )}
                    </div>
                    <p className={s.line}>{contractionLine(x.numbers)}</p>
                    {x.note && <p className={s.line}>Her note: {x.note}</p>}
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
