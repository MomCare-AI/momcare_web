"use client";

import { CalendarClock, ChevronDown } from "lucide-react";

import { formatDay } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useAncSchedule } from "../hooks";
import {
  CHECKLIST_LABEL,
  CONTACT_LABEL,
  FEATURE_OFF_TEXT,
  isFeatureOff,
} from "../words";
import s from "./visits.module.css";

/** The WHO eight-contact plan: where she is in it, what is next, and what each contact expects. */
export function SchedulePanel({ pregnancyId }: { pregnancyId: string }) {
  const q = useAncSchedule(pregnancyId);
  if (q.isPending) return <RowSkeleton count={3} />;
  if (q.isError)
    return (
      <p
        className={
          isFeatureOff(q.error)
            ? "mc-alert mc-alert-notice"
            : "mc-alert mc-alert-error"
        }
        role="alert"
      >
        {isFeatureOff(q.error)
          ? FEATURE_OFF_TEXT
          : q.error instanceof Error
            ? q.error.message
            : "Could not load the plan."}
      </p>
    );
  const plan = q.data;
  const next = plan.next_contact;
  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Check-up plan</h2>
          <p className="mc-card-sub">
            The World Health Organization&apos;s eight contacts. The windows are
            MomCare&apos;s own rule and have not been reviewed by an
            obstetrician.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {plan.edd === null ? (
          <p className="mc-alert mc-alert-notice">
            She has no due date yet, so the contacts cannot be dated. Add a due
            date on the Pregnancy tab.
          </p>
        ) : next ? (
          <p className={s.nextLine} role="status">
            <CalendarClock size={18} strokeWidth={2} aria-hidden />
            <span>
              Next: contact {next.number}
              {next.target_date
                ? ` around ${formatDay(next.target_date)}`
                : ""}{" "}
              (week {next.target_week}),{" "}
              {CONTACT_LABEL[next.status].toLowerCase()}.
            </span>
          </p>
        ) : (
          <p className={s.nextLine} role="status">
            <CalendarClock size={18} strokeWidth={2} aria-hidden />
            <span>No contact is waiting.</span>
          </p>
        )}
        <div className="mc-rows [&>.mc-row]:px-0!">
          {plan.contacts.map((c) => (
            <article
              key={c.number}
              className="mc-row"
              aria-label={`Contact ${c.number}`}
              style={{ alignItems: "flex-start" }}
            >
              <span className={s.num} data-state={c.status} aria-hidden>
                {c.number}
              </span>
              <div className="mc-main">
                <div className="mc-title tabular-nums">
                  Contact {c.number} · week {c.target_week}
                  {c.target_date ? ` · ${formatDay(c.target_date)}` : ""}
                </div>
                <div className="mc-meta">
                  {c.window.due_from && c.window.due_until
                    ? `Due ${formatDay(c.window.due_from)} to ${formatDay(c.window.due_until)}`
                    : "No window without a due date"}
                  {c.visits.length > 0
                    ? ` · seen ${c.visits.map((v) => formatDay(v.visited_on)).join(", ")}`
                    : ""}
                  {c.measurements
                    ? ` · blood pressure ${c.measurements.blood_pressure ? "taken" : "not taken"}, weight ${c.measurements.weight ? "taken" : "not taken"}`
                    : ""}
                </div>
                {c.before_booking && (
                  <div className="mc-meta">
                    She first came here after this contact&apos;s window had
                    closed.
                  </div>
                )}
                {c.visits.length > 0 && c.checklist.some((i) => i.recorded) && (
                  <div className="mc-meta">
                    {c.checklist
                      .filter((i) => i.recorded)
                      .map(
                        (i) =>
                          `${i.label}: ${CHECKLIST_LABEL[i.recorded!].toLowerCase()}`
                      )
                      .join(" · ")}
                  </div>
                )}
              </div>
              <span className={s.chip} data-state={c.status}>
                {CONTACT_LABEL[c.status]}
              </span>
            </article>
          ))}
        </div>
        <details className={s.why}>
          <summary>
            How the windows work and where they come from
            <ChevronDown size={16} strokeWidth={2} aria-hidden />
          </summary>
          <p className="mc-hint">{plan.rule}</p>
          <ul className="mc-hint" style={{ paddingLeft: 18 }}>
            {Object.entries(plan.sources).map(([k, v]) => (
              <li key={k}>{v}</li>
            ))}
          </ul>
          <p className="mc-hint">{plan.clinical_review}</p>
        </details>
      </CardBody>
    </Card>
  );
}
