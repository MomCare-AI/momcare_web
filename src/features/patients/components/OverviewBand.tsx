"use client";

import { HeartPulse } from "lucide-react";

import type { DashboardKpis } from "../types";

const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** "Monday 22 December", on the hospital's clock when it has one. */
function today(zone: string | null): string {
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    day: "numeric",
    month: "long",
  };
  try {
    return new Date().toLocaleDateString("en-GB", {
      ...options,
      timeZone: zone || undefined,
    });
  } catch {
    // An unknown zone name: the reader's own clock is better than nothing.
    return new Date().toLocaleDateString("en-GB", options);
  }
}

/**
 * One line on the brand blue above the Overview's filters: how many patients
 * are being monitored and how many wait for a risk review, from the same
 * counts as the filters. While they load it says so; if they fail it says
 * that, rather than showing nothing.
 */
export function OverviewBand({
  kpis,
  loading,
  failed,
  mine,
  zone,
}: {
  kpis: DashboardKpis | undefined;
  loading: boolean;
  failed: boolean;
  /** A clinician sees only the patients on their care team. */
  mine: boolean;
  zone: string | null;
}) {
  let text: string;
  if (kpis) {
    const watched = plural(kpis.active_patients, "patient", "patients");
    const review = kpis.workflow.risk_review;
    text = `${watched} ${mine ? "in your care" : "under monitoring"} · ${
      review === 0
        ? "nobody waiting for a risk review"
        : `${review.toLocaleString("en-GB")} waiting for a risk review`
    }`;
  } else if (failed) {
    text = "We could not load today's numbers.";
  } else {
    text = loading ? "Loading today's numbers…" : "";
  }

  return (
    <section className="mc-band" aria-label="Today at a glance">
      <span className="mc-band-icon" aria-hidden>
        <HeartPulse size={20} strokeWidth={2} />
      </span>
      <p className="mc-band-text" title={text}>
        {text}
      </p>
      <span className="mc-band-date">{today(zone)}</span>
    </section>
  );
}
