"use client";

import Link from "next/link";
import { CalendarRange, ChevronDown, ClipboardList } from "lucide-react";

import { PRIORITY_LABEL } from "@/features/tasks/words";
import { Face } from "@/shared/faces/Face";
import { formatDay, formatZoned } from "@/shared/lib/zoned";

import { GROUP_OF } from "../groups";
import type { Reminder } from "../types";
import { STATE_LABEL, actionSummary, canMakeTask, windowText } from "../words";
import s from "./reminders.module.css";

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
  for (const sc of c.screenings ?? [])
    lines.push(
      `${sc.instrument.toUpperCase()} completed ${formatDay(sc.completed_at.slice(0, 10))} (${sc.phase})`
    );
  if (c.next_contact)
    lines.push(
      `Next: postnatal contact ${c.next_contact.number}, ${c.next_contact.label.toLowerCase()}`
    );
  if (lines.length === 0 && !c.note) return null;
  return (
    <>
      {c.note && <p>{c.note}</p>}
      {lines.length > 0 && (
        <ul>
          {lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
    </>
  );
}
const NO = "—";

/**
 * One reminder: its name and state in words, why it is showing, its window,
 * what was last recorded and the two actions. Its purpose, the evidence, what
 * it never does, the earlier entries and the sources sit behind two toggles.
 */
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
  const dates = windowText(r.window);
  const earlier = r.history.filter((h) => h.id !== r.current_action?.id);
  const done = r.current_action;
  return (
    <article className={s.card} aria-label={r.label}>
      <div className={s.cardHead}>
        <h3>{r.label}</h3>
        <span className={s.state} data-state={r.state}>
          {STATE_LABEL[r.state]}
        </span>
      </div>
      {r.reason && <p className={s.reason}>{r.reason}</p>}
      {dates && (
        <p className={s.line}>
          <CalendarRange size={16} strokeWidth={1.9} aria-hidden />
          Window: {dates}
        </p>
      )}

      {done && (
        <div className={s.recorded}>
          <p>Recorded: {actionSummary(done)}</p>
          <p className={s.by}>
            {done.recorded_by && (
              <Face kind="staff" id={done.recorded_by.id} size={24} />
            )}
            {done.recorded_by ? `${done.recorded_by.name}, ` : ""}
            {formatZoned(done.created_at, zone)}
          </p>
        </div>
      )}
      {r.open_task && (
        <p className={s.task}>
          <ClipboardList size={16} strokeWidth={1.9} aria-hidden />
          <span>
            Task open ({PRIORITY_LABEL[r.open_task.priority].toLowerCase()}
            {r.open_task.due_at
              ? `, due ${formatZoned(r.open_task.due_at, zone)}`
              : ""}
            )
          </span>
          <Link href="/dashboard/tasks" className="mc-link">
            Open the tasks
          </Link>
        </p>
      )}

      <div className={s.more}>
        <details>
          <summary>
            Why
            <ChevronDown size={15} strokeWidth={2} aria-hidden />
          </summary>
          <div className={s.panel}>
            <p>{r.purpose}</p>
            <Context r={r} />
            <p className={s.never}>{r.never_does}</p>
          </div>
        </details>
        {(earlier.length > 0 || r.sources.length > 0) && (
          <details>
            <summary>
              History and sources
              <ChevronDown size={15} strokeWidth={2} aria-hidden />
            </summary>
            <div className={s.panel}>
              {earlier.length > 0 && (
                <>
                  <h4>Recorded before</h4>
                  <ul>
                    {earlier.map((h) => (
                      <li key={h.id}>
                        {`${actionSummary(h)} (recorded ${h.recorded_by ? `by ${h.recorded_by.name}, ` : ""}${formatZoned(h.created_at, zone)})`}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {r.sources.length > 0 && (
                <>
                  <h4>Sources</h4>
                  <ul>
                    {r.sources.map((src) => (
                      <li key={src}>{sourceTexts[src] ?? src}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </details>
        )}
      </div>

      {canRecord && r.actions_allowed && (
        <div className={s.actions}>
          {/* Blue only where something is to be done now; a closed or later reminder keeps the quiet button. */}
          <button
            type="button"
            className={
              GROUP_OF[r.state] === "act" || GROUP_OF[r.state] === "due"
                ? "mc-btn mc-btn-sm"
                : "mc-btn-ghost mc-btn-sm"
            }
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
