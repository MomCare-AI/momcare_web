"use client";

import Link from "next/link";

import { PRIORITY_LABEL } from "@/features/tasks/words";
import { formatDay, formatZoned } from "@/shared/lib/zoned";

import type { Reminder } from "../types";
import {
  STATE_BADGE,
  STATE_LABEL,
  actionSummary,
  canMakeTask,
  windowText,
} from "../words";

/** The facts the server shows beside a reminder. Possible evidence is only shown, never counted as an answer. */
function Context({ r }: { r: Reminder }) {
  const c = r.context;
  const lines: string[] = [];
  for (const g of c.glucose_readings ?? [])
    lines.push(
      `Glucose ${g.blood_glucose_mg_dl ?? NO} mg/dL${g.glucose_context ? ` (${g.glucose_context.replace(/_/g, " ")})` : ""}, reading of ${formatDay(g.recorded_at.slice(0, 10))}`
    );
  for (const l of c.glucose_lab_results ?? [])
    lines.push(
      `Lab ${l.analyte.replace(/_/g, " ")} ${Number(l.value)} ${l.unit}${l.glucose_context ? ` (${l.glucose_context.replace(/_/g, " ")})` : ""}, collected ${formatDay(l.collected_on)}`
    );
  if (c.high_risk_factors?.length)
    lines.push(
      `Recorded: ${c.high_risk_factors.map((f) => f.label).join("; ")}`
    );
  if (c.unanswered_factors?.length)
    lines.push(
      `Not yet answered: ${c.unanswered_factors.map((f) => f.label).join("; ")}`
    );
  for (const d of c.doses ?? [])
    lines.push(
      `Dose ${d.dose_number ?? NO} given ${d.done_on ? formatDay(d.done_on) : NO}${d.next_due_on ? `, next due ${formatDay(d.next_due_on)}` : ""}`
    );
  for (const s of c.screenings ?? [])
    lines.push(
      `${s.instrument.toUpperCase()} completed ${formatDay(s.completed_at.slice(0, 10))} (${s.phase})`
    );
  if (c.next_contact)
    lines.push(
      `Next: postnatal contact ${c.next_contact.number}, ${c.next_contact.label.toLowerCase()}`
    );
  if (lines.length === 0 && !c.note) return null;
  return (
    <>
      {c.note && <div className="mc-meta">{c.note}</div>}
      {lines.length > 0 && (
        <ul
          className="mc-meta"
          style={{ paddingLeft: 18, margin: "4px 0", listStyle: "disc" }}
        >
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </>
  );
}
const NO = "—";

export function ReminderRow({
  reminder: r,
  zone,
  sourceTexts,
  canRecord,
  onRecord,
  onTask,
}: {
  reminder: Reminder;
  zone: string | null;
  sourceTexts: Record<string, string>;
  canRecord: boolean;
  onRecord: () => void;
  onTask: () => void;
}) {
  const window = windowText(r.window);
  const earlier = r.history.filter((h) => h.id !== r.current_action?.id);
  return (
    <article
      className="mc-row"
      aria-label={r.label}
      style={{ alignItems: "flex-start" }}
    >
      <div className="mc-main">
        <div className="mc-title">
          {r.label}{" "}
          <span
            className={`mc-badge ${STATE_BADGE[r.state]}`}
            style={{ marginLeft: 4, verticalAlign: "1px" }}
          >
            {STATE_LABEL[r.state]}
          </span>
        </div>
        {r.reason && (
          <div className="mc-meta" style={{ color: "var(--c-body)" }}>
            {r.reason}
          </div>
        )}
        <div className="mc-meta">{r.purpose}</div>
        {window && <div className="mc-meta">Window: {window}</div>}
        <Context r={r} />
        {r.current_action && (
          <div className="mc-meta">
            Recorded: {actionSummary(r.current_action)}
            {r.current_action.recorded_by
              ? ` · by ${r.current_action.recorded_by.name}`
              : ""}{" "}
            · {formatZoned(r.current_action.created_at, zone)}
          </div>
        )}
        {r.open_task && (
          <div className="mc-meta">
            Task open ({PRIORITY_LABEL[r.open_task.priority].toLowerCase()}
            {r.open_task.due_at
              ? `, due ${formatZoned(r.open_task.due_at, zone)}`
              : ""}
            ) ·{" "}
            <Link href="/dashboard/tasks" className="mc-link">
              Open the tasks
            </Link>
          </div>
        )}
        <div className="mc-hint" style={{ fontStyle: "italic" }}>
          {r.never_does}
        </div>
        {(earlier.length > 0 || r.sources.length > 0) && (
          <details style={{ marginTop: 6 }}>
            <summary
              className="mc-link"
              style={{ cursor: "pointer", fontSize: 13, width: "fit-content" }}
            >
              History and sources
            </summary>
            {earlier.length > 0 && (
              <ul
                className="mc-hint"
                style={{ paddingLeft: 18, listStyle: "disc" }}
              >
                {earlier.map((h) => (
                  <li key={h.id}>
                    {actionSummary(h)}
                    {h.recorded_by ? ` · by ${h.recorded_by.name}` : ""} ·{" "}
                    {formatZoned(h.created_at, zone)}
                  </li>
                ))}
              </ul>
            )}
            {r.sources.length > 0 && (
              <ul
                className="mc-hint"
                style={{ paddingLeft: 18, listStyle: "disc" }}
              >
                {r.sources.map((s) => (
                  <li key={s}>{sourceTexts[s] ?? s}</li>
                ))}
              </ul>
            )}
          </details>
        )}
      </div>
      {canRecord && r.actions_allowed && (
        <div className="mc-row-actions" style={{ flexWrap: "wrap" }}>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={onRecord}
          >
            Record what was done
          </button>
          {canMakeTask(r) && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={onTask}
            >
              Make a task
            </button>
          )}
        </div>
      )}
    </article>
  );
}
