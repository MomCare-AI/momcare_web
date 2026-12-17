"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useContractions } from "../hooks";
import { OFF, contractionLine, isFeatureOff } from "../words";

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
  const note = q.data?.results[0]?.numbers_note;
  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Contractions</h2>
          <p className="mc-card-sub">
            The sessions she timed in her app, newest first.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {q.isPending ? (
          <RowSkeleton count={3} />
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
        ) : q.data.results.length === 0 ? (
          <EmptyState
            title="No contraction sessions"
            text="She has not timed any contractions in her app."
          />
        ) : (
          <>
            {note && (
              <p className="mc-hint" style={{ margin: "0 0 10px" }}>
                {note}
              </p>
            )}
            <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
              {q.data.results.map((s) => (
                <article
                  key={s.id}
                  className="mc-row"
                  aria-label={`Contraction session on ${formatZoned(s.started_at, zone)}`}
                >
                  <div className="mc-main">
                    <div className="mc-title tabular-nums">
                      {formatZoned(s.started_at, zone)}{" "}
                      {s.before_37_weeks === true && (
                        <span
                          className="mc-badge mc-badge-medium"
                          style={{ marginLeft: 4, verticalAlign: "1px" }}
                        >
                          Before 37 weeks
                        </span>
                      )}
                    </div>
                    <div className="mc-meta">
                      {contractionLine(s.numbers)}
                      {s.gestational_age ? ` · ${s.gestational_age}` : ""}
                    </div>
                    {s.note && (
                      <div className="mc-meta" style={{ marginTop: 4 }}>
                        Her note: {s.note}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <Pager
              page={page}
              totalPages={q.data.total_pages}
              count={q.data.count}
              onPage={setPage}
            />
          </>
        )}
      </CardBody>
    </Card>
  );
}
