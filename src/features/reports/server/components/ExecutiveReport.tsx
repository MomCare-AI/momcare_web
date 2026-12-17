"use client";

import { StatusDonut } from "@/shared/charts/StatusDonut";
import { formatDay } from "@/shared/lib/zoned";
import { formatDateTime } from "@/shared/lib/formatDateTime";

import type { ExecutiveReport as Report } from "../types";
import {
  ALERT_LEVELS,
  ALERT_SOURCES,
  APPOINTMENT_STATUS,
  BIRTH_MODES,
  BIRTH_OUTCOMES,
  PREGNANCY_STATUS,
  RESOLUTIONS,
  ROLE_NAMES,
  countText,
  hoursText,
  minutesText,
  percentText,
  pick,
} from "../words";
import {
  Breakdown,
  EVEN_GRID,
  NUM,
  Notes,
  SUBHEAD,
  Section,
  Stat,
  Stats,
} from "./ReportParts";

const entries = (m: Record<string, number>, names: Record<string, string>) =>
  Object.entries(m).map(([code, n]) => ({
    label: pick(names, code),
    value: n,
  }));

const RISK_COLOURS = { high: "#c0392b", medium: "#d98e04", low: "#2f8a72" };

/** The highest level each pregnancy reached in the period, as one bar split by level. */
function PeakLevels({
  peaks,
}: {
  peaks: Report["risk"]["period"]["pregnancies_by_peak_level"];
}) {
  const parts = [
    {
      key: "high",
      label: "Peaked High",
      count: peaks.high,
      colour: RISK_COLOURS.high,
    },
    {
      key: "medium",
      label: "Peaked Medium",
      count: peaks.medium,
      colour: RISK_COLOURS.medium,
    },
    {
      key: "low",
      label: "Stayed Low",
      count: peaks.low,
      colour: RISK_COLOURS.low,
    },
  ];
  const total = parts.reduce((sum, p) => sum + p.count, 0);
  return (
    <div className="mc-peak">
      <div className="mc-peak-title">Highest level each pregnancy reached</div>
      {total === 0 ? (
        <p className="mc-hint" style={{ margin: 0 }}>
          No pregnancy was assessed in this period.
        </p>
      ) : (
        <>
          <div
            className="mc-peak-bar"
            role="img"
            aria-label={parts.map((p) => `${p.label} ${p.count}`).join(", ")}
          >
            {parts
              .filter((p) => p.count > 0)
              .map((p) => (
                <span
                  key={p.key}
                  style={{ flexGrow: p.count, background: p.colour }}
                />
              ))}
          </div>
          <ul className="mc-peak-legend">
            {parts.map((p) => (
              <li key={p.key}>
                <span
                  className="mc-riskbar-dot"
                  style={{ background: p.colour }}
                  aria-hidden
                />
                {p.label}
                <strong>{p.count}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function ExecutiveReport({ report }: { report: Report }) {
  const { risk, enrolment, alerts, device_coverage: devices } = report;
  const cur = risk.current;
  return (
    <>
      <p className="mc-hint" style={{ marginTop: 0 }}>
        {formatDay(report.period.from)} to {formatDay(report.period.to)}
        {report.period.days ? ` · ${report.period.days} days` : ""} · times in{" "}
        {report.period.timezone} · built {formatDateTime(report.generated_at)}
        {report.scope.location_ids
          ? ` · ${report.scope.location_ids.length} branch${report.scope.location_ids.length === 1 ? "" : "es"}`
          : " · whole hospital"}
      </p>

      <Section
        title="Risk"
        sub="The platform's final level (model plus safety net)."
      >
        <div className="mc-risk-layout">
          <div>
            <h3 className="mc-risk-heading">Right now</h3>
            <StatusDonut
              centerLabel="active pregnancies"
              slices={[
                {
                  key: "high",
                  label: "High",
                  count: cur.high,
                  color: RISK_COLOURS.high,
                },
                {
                  key: "medium",
                  label: "Medium",
                  count: cur.medium,
                  color: RISK_COLOURS.medium,
                },
                {
                  key: "low",
                  label: "Low",
                  count: cur.low,
                  color: RISK_COLOURS.low,
                },
                {
                  key: "not_assessed",
                  label: "Not assessed yet",
                  count: cur.not_assessed,
                  color: "#9aa5b1",
                },
              ]}
              emptyText="No active pregnancies."
            />
            <p className="mc-risk-callout">
              <strong>{countText(cur.needing_attention)}</strong>
              <span>
                {cur.needing_attention === 1 ? "needs" : "need"} attention now
                (High and Medium)
              </span>
            </p>
          </div>
          <div className="mc-risk-period">
            <h3 className="mc-risk-heading">In this period</h3>
            <div className="mc-kpis mc-kpis-compact mc-risk-tiles">
              <Stat
                label="Assessments"
                value={countText(risk.period.assessments)}
              />
              <Stat
                label="Level changes"
                value={countText(risk.period.level_changes)}
              />
              <Stat
                label="Raised by the safety net"
                value={countText(risk.period.raised_by_safety_net)}
              />
              <Stat
                label="Flagged, low confidence"
                value={countText(risk.period.flagged_low_confidence)}
              />
            </div>
            <PeakLevels peaks={risk.period.pregnancies_by_peak_level} />
          </div>
        </div>
      </Section>

      <Section title="Enrolment and transfers">
        <Stats>
          <Stat
            label="Active pregnancies now"
            value={countText(enrolment.active_pregnancies_now)}
          />
          <Stat
            label="New pregnancies"
            value={countText(enrolment.totals.new_pregnancies)}
          />
          <Stat
            label="New patients"
            value={countText(enrolment.totals.new_patients)}
          />
          <Stat
            label="Transferred in"
            value={countText(enrolment.totals.transferred_in)}
          />
          <Stat
            label="Transferred out"
            value={countText(enrolment.totals.transferred_out)}
          />
        </Stats>
        {enrolment.trend.length === 0 ? (
          <p className="mc-hint">No months in this period.</p>
        ) : (
          <div className="mc-dtable-wrap">
            <table className="mc-dtable" aria-label="Enrolment by month">
              <thead>
                <tr>
                  <th>Month</th>
                  <th style={NUM}>New pregnancies</th>
                  <th style={NUM}>New patients</th>
                  <th style={NUM}>Transferred in</th>
                  <th style={NUM}>Transferred out</th>
                </tr>
              </thead>
              <tbody>
                {enrolment.trend.map((t) => (
                  <tr key={t.month}>
                    <td>{t.month}</td>
                    <td style={NUM}>{t.new_pregnancies}</td>
                    <td style={NUM}>{t.new_patients}</td>
                    <td style={NUM}>{t.transferred_in}</td>
                    <td style={NUM}>{t.transferred_out}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3 className="mc-card-title" style={{ ...SUBHEAD, marginTop: 20 }}>
          All pregnancies by status
        </h3>
        <Breakdown
          rows={entries(enrolment.pregnancies_by_status, PREGNANCY_STATUS)}
        />
      </Section>

      <Section title="Alerts" sub="Alerts raised in the period.">
        <Stats>
          <Stat label="Raised" value={countText(alerts.raised)} />
          <Stat label="Acknowledged" value={countText(alerts.acknowledged)} />
          <Stat label="Resolved" value={countText(alerts.resolved)} />
          <Stat label="Still open" value={countText(alerts.still_open)} />
          <Stat
            label="Median time to acknowledge"
            value={minutesText(alerts.time_to_acknowledge.median_minutes)}
            foot={`90% within ${minutesText(alerts.time_to_acknowledge.p90_minutes)}`}
          />
        </Stats>
        <div className="mc-grid-even" style={EVEN_GRID}>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              By level
            </h3>
            <Breakdown rows={entries(alerts.by_level, ALERT_LEVELS)} />
          </div>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              By source
            </h3>
            <Breakdown rows={entries(alerts.by_source, ALERT_SOURCES)} />
          </div>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              How they ended
            </h3>
            <Breakdown rows={entries(alerts.by_resolution, RESOLUTIONS)} />
          </div>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              Escalation
            </h3>
            <Breakdown
              rows={[
                {
                  label: "Reached tier 2",
                  value: alerts.alerts_that_reached_tier["2"] ?? 0,
                },
                {
                  label: "Reached tier 3",
                  value: alerts.alerts_that_reached_tier["3"] ?? 0,
                },
              ]}
            />
          </div>
        </div>
      </Section>

      <Section title="Care team workload">
        <Stats>
          <Stat
            label="Without a doctor"
            value={countText(
              report.staff_workload.active_pregnancies_without.provider
            )}
            foot="active pregnancies"
          />
          <Stat
            label="Without a nurse"
            value={countText(
              report.staff_workload.active_pregnancies_without.nurse
            )}
            foot="active pregnancies"
          />
          <Stat
            label="Without a care manager"
            value={countText(
              report.staff_workload.active_pregnancies_without.care_manager
            )}
            foot="active pregnancies"
          />
        </Stats>
        {report.staff_workload.members.length === 0 ? (
          <p className="mc-hint">No care-team members in this scope.</p>
        ) : (
          <div className="mc-dtable-wrap">
            <table className="mc-dtable" aria-label="Care team workload">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th style={NUM}>Active patients</th>
                  <th style={NUM}>Alerts acknowledged</th>
                </tr>
              </thead>
              <tbody>
                {report.staff_workload.members.map((m) => (
                  <tr key={m.staff_id}>
                    <td>{m.name || "—"}</td>
                    <td>{pick(ROLE_NAMES, m.role)}</td>
                    <td style={NUM}>{m.active_patients}</td>
                    <td style={NUM}>{m.alerts_acknowledged}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {report.staff_workload.alerts_acknowledged_by_others > 0 ? (
          <p className="mc-hint">
            {report.staff_workload.alerts_acknowledged_by_others} alert
            {report.staff_workload.alerts_acknowledged_by_others === 1
              ? " was"
              : "s were"}{" "}
            acknowledged by someone not on this list (a former member, or staff
            of another hospital). They are counted, never named.
          </p>
        ) : null}
      </Section>

      <Section
        title="Band coverage"
        sub="Days with at least one reading over the days a pregnancy was open here."
      >
        <Stats>
          <Stat
            label="Band coverage"
            value={percentText(devices.band_coverage_percent)}
            foot={`${devices.band_reading_days} of ${devices.patient_days} patient-days`}
          />
          <Stat
            label="Any reading"
            value={percentText(devices.any_reading_coverage_percent)}
            foot={`${devices.any_reading_days} of ${devices.patient_days} patient-days`}
          />
          <Stat
            label="With a band now"
            value={countText(devices.active_pregnancies_with_band_now)}
            foot="active pregnancies"
          />
        </Stats>
      </Section>

      <Section title="Lab reports">
        <Stats>
          <Stat
            label="Submitted"
            value={countText(report.lab_reviews.submitted)}
          />
          <Stat
            label="Verified"
            value={countText(report.lab_reviews.verified)}
          />
          <Stat
            label="Rejected"
            value={countText(report.lab_reviews.rejected)}
          />
          <Stat
            label="Waiting now"
            value={countText(report.lab_reviews.pending_now)}
          />
          <Stat
            label="Median time to verify"
            value={hoursText(report.lab_reviews.submit_to_verify.median_hours)}
            foot={`90% within ${hoursText(report.lab_reviews.submit_to_verify.p90_hours)}`}
          />
        </Stats>
      </Section>

      <Section
        title="Appointments"
        sub="Appointments whose time fell in the period and has passed."
      >
        <Stats>
          <Stat label="Kept" value={countText(report.appointments.kept)} />
          <Stat
            label="No show"
            value={countText(report.appointments.no_show)}
          />
          <Stat
            label="Kept, of those marked"
            value={percentText(report.appointments.kept_percent)}
          />
          <Stat
            label="Past, never marked"
            value={countText(report.appointments.past_still_unmarked)}
            foot="Counted, not guessed"
          />
        </Stats>
        <Breakdown
          rows={entries(report.appointments.by_status, APPOINTMENT_STATUS)}
        />
      </Section>

      <Section title="Births and postnatal contacts">
        <Stats>
          <Stat
            label="Births recorded"
            value={countText(report.births.births)}
          />
          <Stat label="Babies" value={countText(report.births.babies)} />
          <Stat
            label="Caesarean"
            value={percentText(report.births.caesarean_percent)}
          />
          <Stat
            label="Low birth weight"
            value={percentText(report.births.low_birth_weight.percent)}
            foot={`${report.births.low_birth_weight.babies} of ${report.births.low_birth_weight.of_weighed} weighed, under ${report.births.low_birth_weight.line_g} g`}
          />
          <Stat
            label="Postnatal contact within 24 h"
            value={percentText(report.births.pnc_within_24h.percent)}
            foot={`${report.births.pnc_within_24h.births} of ${report.births.pnc_within_24h.of}`}
          />
          <Stat
            label="Postnatal contact at 48–72 h"
            value={percentText(report.births.pnc_48_72h.percent)}
            foot={`${report.births.pnc_48_72h.births} of ${report.births.pnc_48_72h.of}`}
          />
        </Stats>
        <div className="mc-grid-even" style={EVEN_GRID}>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              How babies were born
            </h3>
            <Breakdown rows={entries(report.births.by_mode, BIRTH_MODES)} />
          </div>
          <div>
            <h3 className="mc-card-title" style={SUBHEAD}>
              Outcomes
            </h3>
            <Breakdown
              rows={entries(report.births.by_outcome, BIRTH_OUTCOMES)}
            />
          </div>
        </div>
        <p className="mc-hint">{report.births.definition}</p>
      </Section>

      <Section
        title="Mental-health screening"
        sub="Counts only. The administrator never sees a screening."
      >
        <Stats>
          <Stat
            label="Screenings"
            value={countText(report.mental_health_screening.screenings)}
          />
          <Stat
            label="Positive"
            value={countText(report.mental_health_screening.positive)}
          />
          <Stat
            label="Positive, followed up"
            value={countText(
              report.mental_health_screening.positive_followed_up
            )}
          />
          <Stat
            label="Self-harm answers"
            value={countText(report.mental_health_screening.self_harm_answers)}
          />
        </Stats>
        <p className="mc-hint">{report.mental_health_screening.note}</p>
      </Section>

      <Notes notes={report.notes} />
    </>
  );
}
