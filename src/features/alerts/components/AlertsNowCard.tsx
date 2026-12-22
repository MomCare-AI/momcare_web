"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { riskLabel } from "@/features/monitoring/types";
import { Face } from "@/shared/faces/Face";
import { useAlerts } from "../hooks/useAlerts";
import { raisedAgo, shortReason } from "../types";

/** How many alerts fit before "See all". */
const SHOWN = 5;

/**
 * Who is waiting for an answer: the open alerts, most serious first. It reads
 * the same live query as the bell, so it costs no request of its own and the
 * two can never disagree.
 */
export function AlertsNowCard() {
  const alerts = useAlerts("live");
  const waiting = (alerts.data?.results ?? []).filter(
    (alert) => alert.status === "open"
  );
  const count = alerts.data?.unacknowledged;

  return (
    <section
      className="mc-chart mc-chart-now"
      aria-label="Alerts waiting for an answer"
    >
      <div className="mc-chart-head">
        <h2 className="mc-chart-title">
          Alerts to answer
          {/* Never a failure shown as silence: "none" and "we could not find
              out" are opposite messages to a clinician. */}
          <span className="mc-chart-count">
            {alerts.isError ? "?" : (count ?? "–")}
          </span>
        </h2>
        <Link
          href="/dashboard/alerts"
          className="mc-chart-open"
          aria-label="See all alerts"
        >
          <ArrowUpRight size={19} strokeWidth={1.9} aria-hidden />
        </Link>
      </div>

      {alerts.isError ? (
        <p className="mc-chart-empty">
          Alerts could not be loaded. This is not confirmation that there are
          none.
        </p>
      ) : waiting.length > 0 ? (
        <ul className="mc-feed">
          {waiting.slice(0, SHOWN).map((alert) => (
            <li key={alert.id}>
              <Link
                href={`/dashboard/patients/${alert.patient_id}`}
                className="mc-feed-row"
              >
                <Face id={alert.patient_id} size={42} />
                <span className="mc-feed-text">
                  <b>{alert.patient_name}</b>
                  <span title={alert.reasons.join("\n")}>
                    {shortReason(alert.reasons[0]) || alert.tier_label}
                  </span>
                </span>
                <span className="mc-feed-end">
                  <span
                    className="mc-level"
                    data-level={riskLabel(alert.level).toLowerCase()}
                  >
                    {riskLabel(alert.level)}
                  </span>
                  <span>{raisedAgo(alert.raised_at)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        !alerts.isPending && (
          <p className="mc-chart-empty">
            Every alert has been answered. A new one appears here when a reading
            crosses a clinical threshold, or stops arriving.
          </p>
        )
      )}
    </section>
  );
}
