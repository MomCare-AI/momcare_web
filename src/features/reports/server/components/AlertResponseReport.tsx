"use client";

import { formatDay } from "@/shared/lib/zoned";
import { formatDateTime } from "@/shared/lib/formatDateTime";

import type { AlertResponseReport as Report, AlertResponseRow } from "../types";
import { countText, minutesText } from "../words";
import { NUM, Notes, Section, Stat, Stats } from "./ReportParts";

const DEFINITION_NAMES: Record<string, string> = {
  cohort: "Which alerts",
  clock: "When the clock starts",
  time_to_acknowledge: "Time to acknowledge",
  time_to_resolve: "Time to resolve",
  clinician: "Who is named",
};

function Cells({ row }: { row: AlertResponseRow }) {
  return (
    <>
      <td style={NUM}>{row.alerts}</td>
      <td style={NUM}>{row.acknowledged}</td>
      <td style={NUM}>{minutesText(row.time_to_acknowledge.median_minutes)}</td>
      <td style={NUM}>{minutesText(row.time_to_acknowledge.p90_minutes)}</td>
      <td style={NUM}>{row.resolved_by_clinician}</td>
      <td style={NUM}>{minutesText(row.time_to_resolve.median_minutes)}</td>
      <td style={NUM}>{row.resolved_by_recovery}</td>
      <td style={NUM}>{row.still_open}</td>
      <td style={NUM}>{row.reached_tier_3}</td>
    </>
  );
}

export function AlertResponseReport({ report }: { report: Report }) {
  const t = report.totals;
  return (
    <>
      <p className="mc-hint" style={{ marginTop: 0 }}>
        {formatDay(report.period.from)} to {formatDay(report.period.to)}
        {report.period.days ? ` · ${report.period.days} days` : ""} · times in{" "}
        {report.period.timezone} · built {formatDateTime(report.generated_at)}
      </p>

      <Stats>
        <Stat label="Alerts raised" value={countText(t.alerts)} />
        <Stat
          label="Median time to acknowledge"
          value={minutesText(t.time_to_acknowledge.median_minutes)}
          foot={`90% within ${minutesText(t.time_to_acknowledge.p90_minutes)}`}
        />
        <Stat
          label="Median time to resolve"
          value={minutesText(t.time_to_resolve.median_minutes)}
          foot="Resolved by a clinician only"
        />
        <Stat label="Still open" value={countText(t.still_open)} />
        <Stat label="Reached tier 3" value={countText(t.reached_tier_3)} />
      </Stats>

      <Section title="By group">
        {report.groups.length === 0 ? (
          <p className="mc-hint">No alerts were raised in this period.</p>
        ) : (
          <div className="mc-dtable-wrap">
            <table className="mc-dtable" aria-label="Alert response by group">
              <thead>
                <tr>
                  <th>Group</th>
                  <th style={NUM}>Alerts</th>
                  <th style={NUM}>Acknowledged</th>
                  <th style={NUM}>Median ack.</th>
                  <th style={NUM}>90% ack. within</th>
                  <th style={NUM}>Resolved by clinician</th>
                  <th style={NUM}>Median resolve</th>
                  <th style={NUM}>Recovered</th>
                  <th style={NUM}>Still open</th>
                  <th style={NUM}>Tier 3</th>
                </tr>
              </thead>
              <tbody>
                {report.groups.map((g) => (
                  <tr key={g.key ?? "none"}>
                    <td style={NUM}>{g.label}</td>
                    <Cells row={g} />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="How to read this">
        <dl style={{ margin: 0 }}>
          {Object.entries(report.definitions).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 8 }}>
              <dt className="mc-label" style={{ marginBottom: 2 }}>
                {DEFINITION_NAMES[k] ?? k.replace(/_/g, " ")}
              </dt>
              <dd className="mc-hint" style={{ margin: 0 }}>
                {v}
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      <Notes notes={report.notes} />
    </>
  );
}
