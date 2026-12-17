"use client";

import Link from "next/link";
import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useMovements } from "../hooks";
import { OFF, isFeatureOff, movementLine } from "../words";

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
  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Baby movements</h2>
          <p className="mc-card-sub">
            What she logged in her app, newest first. There is no number to
            judge a log by: less than usual is what counts.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {q.isPending ? (
          <RowSkeleton count={3} />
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
        ) : q.data.results.length === 0 ? (
          <EmptyState
            title="No movement logs"
            text="She has not logged her baby's movements in her app."
          />
        ) : (
          <>
            <div className="mc-rows -my-2 [&>.mc-row]:px-0!">
              {q.data.results.map((l) => (
                <article
                  key={l.id}
                  className="mc-row"
                  aria-label={`Movement log on ${formatZoned(l.started_at, zone)}`}
                >
                  <div className="mc-main">
                    <div className="mc-title tabular-nums">
                      {formatZoned(l.started_at, zone)}{" "}
                      <span
                        style={{ marginLeft: 4, verticalAlign: "1px" }}
                        className={
                          l.pattern === "as_usual"
                            ? "mc-badge mc-badge-stable"
                            : "mc-badge mc-badge-high"
                        }
                      >
                        {l.pattern_display}
                      </span>
                    </div>
                    <div className="mc-meta">
                      {movementLine(l)}
                      {l.gestational_age ? ` · ${l.gestational_age}` : ""}
                    </div>
                    {l.note && (
                      <div className="mc-meta" style={{ marginTop: 4 }}>
                        Her note: {l.note}
                      </div>
                    )}
                    {l.reported_as_danger_sign && (
                      <div className="mc-hint">
                        Filed as a danger sign.{" "}
                        {l.alert_id && (
                          <Link href="/dashboard/alerts" className="mc-link">
                            Open the alerts
                          </Link>
                        )}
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
