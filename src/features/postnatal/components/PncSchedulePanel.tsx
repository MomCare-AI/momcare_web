"use client";

import { CalendarClock } from "lucide-react";

import { formatZoned } from "@/shared/lib/zoned";

import type { PncSchedule } from "../types";
import { PNC_STATUS_LABEL, nextContactText } from "../words";
import s from "./postnatal.module.css";

/** The four WHO postnatal contacts and where she stands against them. The status rule is ours and said so. */
export function PncSchedulePanel({
  schedule: plan,
  zone,
}: {
  schedule: PncSchedule;
  zone: string | null;
}) {
  const next = nextContactText(plan);
  return (
    <>
      {next && (
        <p className={s.next}>
          <CalendarClock size={16} strokeWidth={1.9} aria-hidden />
          {next}
        </p>
      )}
      <ol className={s.contacts}>
        {plan.contacts.map((c) => (
          <li key={c.number}>
            <article
              className={s.contact}
              data-state={c.status}
              aria-label={`Contact ${c.number}`}
            >
              <div className={s.contactTop}>
                <span className={s.num} aria-hidden>
                  {c.number}
                </span>
                <span className={s.state}>{PNC_STATUS_LABEL[c.status]}</span>
              </div>
              <h3>{c.label}</h3>
              <span className="tabular-nums">
                Window {formatZoned(c.window.opens_at, zone)} to{" "}
                {formatZoned(c.window.closes_at, zone)}
              </span>
              {c.visits.length > 0 && (
                <span className={s.seen}>
                  Seen{" "}
                  {c.visits
                    .map((v) => formatZoned(v.visited_at, zone))
                    .join("; ")}
                </span>
              )}
            </article>
          </li>
        ))}
      </ol>
      <p className={s.rule}>
        {plan.rule} {plan.clinical_review}
      </p>
    </>
  );
}
