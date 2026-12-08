"use client";

import Link from "next/link";

import { formatZoned } from "@/shared/lib/zoned";

import type { Screening } from "../types";
import {
  MODE_LABEL,
  NOT_A_DIAGNOSIS,
  SEVERITY_LABEL,
  lineText,
  outcomeLabel,
  scoreText,
} from "../words";

/** One screening: when, the score against its line, the answers, and what was done about it. */
export function ScreeningRow({
  screening: s,
  zone,
  canFollowUp,
  onFollowUp,
}: {
  screening: Screening;
  zone: string | null;
  canFollowUp: boolean;
  onFollowUp: () => void;
}) {
  const when = formatZoned(s.completed_at, zone);
  const band = s.interpretation.severity_band
    ? SEVERITY_LABEL[s.interpretation.severity_band]
    : null;
  return (
    <article
      className="mc-row"
      aria-label={`${s.instrument_name} screening on ${when}`}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {s.instrument_name} · {when}{" "}
          {s.follow_up_pending ? (
            <span className="mc-badge mc-badge-medium">Follow-up needed</span>
          ) : s.needs_follow_up ? (
            <span className="mc-badge mc-badge-stable">Followed up</span>
          ) : (
            <span className="mc-badge mc-badge-neutral">
              No follow-up needed
            </span>
          )}
        </div>
        <div className="mc-meta">
          {MODE_LABEL[s.mode]} ·{" "}
          {s.phase === "postnatal" ? "After the birth" : "During the pregnancy"}
          {s.submitted_by ? ` · ${s.submitted_by.name}` : ""}
        </div>
        <div className="mc-meta">
          {scoreText(s)} · {lineText(s)}
          {band ? ` · ${band}` : ""}
        </div>
        {s.interpretation.self_harm_answered && (
          <p className="mc-alert mc-alert-error" style={{ margin: "8px 0" }}>
            She gave an answer other than &ldquo;never&rdquo; to the question
            about harming herself. A High alert was raised for her care team.{" "}
            {s.alert_id && (
              <Link href="/dashboard/alerts" className="mc-link">
                Open the alerts
              </Link>
            )}
          </p>
        )}
        <details style={{ marginTop: 6 }}>
          <summary className="mc-link" style={{ cursor: "pointer" }}>
            Her answers
          </summary>
          <ol style={{ margin: "6px 0 0", paddingLeft: 20 }}>
            {s.answers.map((a) => (
              <li key={a.number} className="mc-meta">
                {a.question}: <strong>{a.answer}</strong>
                {a.score === null ? " (not scored)" : ` (${a.score})`}
              </li>
            ))}
          </ol>
          <p className="mc-hint">{s.interpretation.threshold_source}</p>
        </details>
        {s.follow_ups.map((f) => (
          <div key={f.id} className="mc-meta">
            Follow-up: {outcomeLabel(f.outcome, f.outcome_display)}
            {f.note ? `. ${f.note}` : ""}
            <span className="mc-hint">
              {" "}
              {f.recorded_by ? `· ${f.recorded_by.name} ` : "· "}
              {formatZoned(f.created_at, zone)}
            </span>
          </div>
        ))}
        <div className="mc-hint">
          {NOT_A_DIAGNOSIS} {s.clinical_review}
        </div>
      </div>
      {canFollowUp && s.needs_follow_up && (
        <div className="mc-actions">
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onFollowUp}
          >
            {s.follow_ups.length > 0
              ? "Add a follow-up"
              : "Record the follow-up"}
          </button>
        </div>
      )}
    </article>
  );
}
