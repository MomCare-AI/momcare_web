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
import s from "./mood.module.css";

/** Whether a follow-up is still owed, was done, or was never needed: in words, with its colour. */
export function FollowUpState({ screening }: { screening: Screening }) {
  return screening.follow_up_pending ? (
    <span className={s.state} data-state="pending">
      Follow-up needed
    </span>
  ) : screening.needs_follow_up ? (
    <span className={s.state} data-state="done">
      Followed up
    </span>
  ) : (
    <span className={s.state}>No follow-up needed</span>
  );
}

/** One screening: when, the score against its line, the answers, and what was done about it. */
export function ScreeningRow({
  screening: x,
  zone,
  canFollowUp,
  onFollowUp,
}: {
  screening: Screening;
  zone: string | null;
  canFollowUp: boolean;
  onFollowUp: () => void;
}) {
  const when = formatZoned(x.completed_at, zone);
  const band = x.interpretation.severity_band
    ? SEVERITY_LABEL[x.interpretation.severity_band]
    : null;
  return (
    <article
      className={s.row}
      aria-label={`${x.instrument_name} screening on ${when}`}
    >
      <div className={s.rowHead}>
        <h3>{x.instrument_name}</h3>
        <span className={s.when}>{when}</span>
        <FollowUpState screening={x} />
        {canFollowUp && x.needs_follow_up && (
          <span className={s.rowEnd}>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={onFollowUp}
            >
              {x.follow_ups.length > 0
                ? "Add a follow-up"
                : "Record the follow-up"}
            </button>
          </span>
        )}
      </div>
      <ul className={s.pills} aria-label="How it was asked">
        <li>{MODE_LABEL[x.mode]}</li>
        <li>
          {x.phase === "postnatal" ? "After the birth" : "During the pregnancy"}
        </li>
        {x.submitted_by && <li>{x.submitted_by.name}</li>}
      </ul>
      <p className={s.scoreLine} data-above={x.interpretation.above_threshold}>
        <b>{scoreText(x)}</b>
        <span>{lineText(x)}</span>
        {band && <em>{band}</em>}
      </p>
      {x.interpretation.self_harm_answered && (
        <p className={`mc-alert mc-alert-error ${s.harm}`}>
          She gave an answer other than &ldquo;never&rdquo; to the question
          about harming herself. A High alert was raised for her care team.{" "}
          {x.alert_id && (
            <Link href="/dashboard/alerts" className="mc-link">
              Open the alerts
            </Link>
          )}
        </p>
      )}
      <details className={s.answers}>
        <summary>Her answers</summary>
        <ol>
          {x.answers.map((a) => (
            <li key={a.number}>
              {a.question}: <strong>{a.answer}</strong>
              {a.score === null ? " (not scored)" : ` (${a.score})`}
            </li>
          ))}
        </ol>
        <p className={s.hint}>{x.interpretation.threshold_source}</p>
      </details>
      {x.follow_ups.map((f) => (
        <p key={f.id} className={s.followUp}>
          Follow-up: {outcomeLabel(f.outcome, f.outcome_display)}
          {f.note ? `. ${f.note}` : ""}
          <small>
            {f.recorded_by ? `${f.recorded_by.name}, ` : ""}
            {formatZoned(f.created_at, zone)}
          </small>
        </p>
      ))}
      <p className={s.hint}>
        {NOT_A_DIAGNOSIS} {x.clinical_review}
      </p>
    </article>
  );
}
