"use client";

import { formatZoned } from "@/shared/lib/zoned";

import type { PncSchedule } from "../types";
import { PNC_STATUS_BADGE, PNC_STATUS_LABEL, nextContactText } from "../words";

/** The four WHO postnatal contacts and where she stands against them. The status rule is ours and said so. */
export function PncSchedulePanel({
  schedule: s,
  zone,
}: {
  schedule: PncSchedule;
  zone: string | null;
}) {
  const next = nextContactText(s);
  return (
    <>
      {next && (
        <p className="mc-note-line" style={{ margin: "0 0 8px" }}>
          {next}
        </p>
      )}
      <div className="mc-rows [&>.mc-row]:px-0!">
        {s.contacts.map((c) => (
          <article
            key={c.number}
            className="mc-row"
            aria-label={`Contact ${c.number}`}
            style={{ alignItems: "flex-start" }}
          >
            <div className="mc-main">
              <div className="mc-title">
                Contact {c.number}: {c.label}{" "}
                <span
                  className={`mc-badge ${PNC_STATUS_BADGE[c.status]}`}
                  style={{ marginLeft: 4, verticalAlign: "1px" }}
                >
                  {PNC_STATUS_LABEL[c.status]}
                </span>
              </div>
              <div className="mc-meta tabular-nums">
                Window {formatZoned(c.window.opens_at, zone)} to{" "}
                {formatZoned(c.window.closes_at, zone)}
              </div>
              {c.visits.length > 0 && (
                <div className="mc-meta">
                  Seen{" "}
                  {c.visits
                    .map((v) => formatZoned(v.visited_at, zone))
                    .join("; ")}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      <p
        className="mc-hint"
        style={{
          marginTop: 8,
          paddingTop: 10,
          borderTop: "1px solid var(--c-border-soft)",
        }}
      >
        {s.rule} {s.clinical_review}
      </p>
    </>
  );
}
