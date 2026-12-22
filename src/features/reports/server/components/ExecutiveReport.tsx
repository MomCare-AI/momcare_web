"use client";

import { useState, type CSSProperties } from "react";
import { ChevronDown } from "lucide-react";

import { CountRows } from "@/features/reports/components/CountRows";
import {
  Figure,
  Figures,
  NoFigures,
  Panel,
  PanelRow,
} from "@/features/reports/components/Panel";
import { RowBars, type RowBar } from "@/features/reports/components/RowBars";
import { monthName } from "@/features/reports/lib/trends";
import { Face } from "@/shared/faces/Face";
import type { AxisSeries } from "@/shared/ui/charts";
import { Switch } from "@/shared/ui/Switch";

import { toSlices } from "../slices";
import type { ExecutiveReport as Report, TrendPoint } from "../types";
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
import { Group, JumpTo, NUM, Notes, ReportLine, Shares } from "./ReportParts";
import s from "./serverReports.module.css";

const GROUPS = [
  { id: "rep-risk", title: "Risk" },
  { id: "rep-enrolment", title: "Enrolment and transfers" },
  { id: "rep-alerts", title: "Alerts" },
  { id: "rep-team", title: "Care team workload" },
  { id: "rep-bands", title: "Bands and labs" },
  { id: "rep-visits", title: "Appointments" },
  { id: "rep-births", title: "Births and postnatal contacts" },
  { id: "rep-mind", title: "Mental-health screening" },
];

export function ExecutiveReport({ report }: { report: Report }) {
  return (
    <>
      <ReportLine
        period={report.period}
        generatedAt={report.generated_at}
        scope={report.scope}
      />
      <JumpTo groups={GROUPS} />
      <RiskGroup risk={report.risk} />
      <EnrolmentGroup enrolment={report.enrolment} />
      <AlertsGroup alerts={report.alerts} />
      <TeamGroup
        workload={report.staff_workload}
        active={report.enrolment.active_pregnancies_now}
      />
      <BandsAndLabs
        devices={report.device_coverage}
        labs={report.lab_reviews}
      />
      <VisitsGroup appointments={report.appointments} />
      <BirthsGroup births={report.births} />
      <MindGroup screening={report.mental_health_screening} />
      <Notes notes={report.notes} />
    </>
  );
}

/** A rate on 0 to 100%; with nothing to divide by it says so instead of drawing 0. */
const rate = (
  name: string,
  percent: number | null,
  counted: string
): RowBar => ({
  key: name,
  name,
  label: (
    <>
      {name}
      <span className={s.counted}>{counted}</span>
    </>
  ),
  parts: percent === null ? [] : [{ key: "rate", value: percent }],
  value: percentText(percent),
  none: percent === null ? "Nothing to divide by" : undefined,
});
const RATE: AxisSeries[] = [{ key: "rate", label: "", tone: "main" }];

function Rates({
  label,
  xLabel,
  rows,
}: {
  label: string;
  xLabel: string;
  rows: RowBar[];
}) {
  return (
    <RowBars
      label={label}
      xLabel={xLabel}
      rows={rows}
      series={RATE}
      max={100}
      format={(v) => `${v}%`}
    />
  );
}

const LEVELS = {
  high: "High",
  medium: "Medium",
  low: "Low",
  not_assessed: "Not assessed yet",
};
const PEAKS = {
  high: "Peaked High",
  medium: "Peaked Medium",
  low: "Stayed Low",
};

function RiskGroup({ risk }: { risk: Report["risk"] }) {
  const { current, period } = risk;
  const [by, setBy] = useState<"peak" | "all">("peak");
  const { high, medium, low } =
    by === "peak" ? period.pregnancies_by_peak_level : period.by_final_level;
  return (
    <Group
      id="rep-risk"
      title="Risk"
      note="The platform's final level (model plus safety net)."
    >
      <PanelRow>
        <Panel
          level={3}
          title="In this period"
          controls={
            <Switch
              label="What is counted"
              value={by}
              onChange={setBy}
              options={[
                { value: "peak", label: "Highest per pregnancy" },
                { value: "all", label: "Every assessment" },
              ]}
            />
          }
        >
          <Figures>
            <Figure label="Assessments" value={countText(period.assessments)} />
            <Figure
              label="Level changes"
              value={countText(period.level_changes)}
            />
            <Figure
              label="Raised by the safety net"
              value={countText(period.raised_by_safety_net)}
            />
            <Figure
              label="Flagged, low confidence"
              value={countText(period.flagged_low_confidence)}
            />
          </Figures>
          <Shares
            label={
              by === "peak"
                ? "Highest level each pregnancy reached"
                : "Assessments by level"
            }
            slices={toSlices(
              { high, medium, low },
              by === "peak" ? PEAKS : LEVELS
            )}
            empty="No pregnancy was assessed in this period."
          />
        </Panel>
        <Panel level={3} title="Right now">
          <p className={s.lead}>
            <strong>{countText(current.needing_attention)}</strong>
            <span>
              {current.needing_attention === 1 ? "needs" : "need"} attention now
              (High and Medium)
            </span>
          </p>
          <Shares
            label="Active pregnancies by risk"
            slices={toSlices(
              {
                high: current.high,
                medium: current.medium,
                low: current.low,
                not_assessed: current.not_assessed,
              },
              LEVELS
            )}
            empty="No active pregnancies."
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

type TrendView = "pregnancies" | "patients" | "transfers";
type TrendSeries = AxisSeries & { of: keyof TrendPoint };
const TREND: Record<
  TrendView,
  { label: string; yLabel: string; series: TrendSeries[] }
> = {
  pregnancies: {
    label: "Pregnancies",
    yLabel: "New pregnancies",
    series: [
      {
        key: "p",
        label: "New pregnancies",
        tone: "main",
        of: "new_pregnancies",
      },
    ],
  },
  patients: {
    label: "Patients",
    yLabel: "New patients",
    series: [
      { key: "n", label: "New patients", tone: "main", of: "new_patients" },
    ],
  },
  transfers: {
    label: "Transfers",
    yLabel: "Patients transferred",
    series: [
      {
        key: "in",
        label: "Transferred in",
        tone: "main",
        of: "transferred_in",
      },
      {
        key: "out",
        label: "Transferred out",
        tone: "pink",
        of: "transferred_out",
      },
    ],
  },
};

function EnrolmentGroup({ enrolment }: { enrolment: Report["enrolment"] }) {
  const [view, setView] = useState<TrendView>("pregnancies");
  const { series, yLabel } = TREND[view];
  const { totals, trend } = enrolment;
  return (
    <Group id="rep-enrolment" title="Enrolment and transfers">
      <PanelRow>
        <Panel
          level={3}
          title="Month by month"
          controls={
            <Switch
              label="What is counted"
              value={view}
              onChange={setView}
              options={(Object.keys(TREND) as TrendView[]).map((v) => ({
                value: v,
                label: TREND[v].label,
              }))}
            />
          }
        >
          <Figures>
            <Figure
              label="Active pregnancies now"
              value={countText(enrolment.active_pregnancies_now)}
            />
            <Figure
              label="New pregnancies"
              value={countText(totals.new_pregnancies)}
            />
            <Figure
              label="New patients"
              value={countText(totals.new_patients)}
            />
            <Figure
              label="Transferred in"
              value={countText(totals.transferred_in)}
            />
            <Figure
              label="Transferred out"
              value={countText(totals.transferred_out)}
            />
          </Figures>
          {trend.length === 0 ? (
            <NoFigures>No months in this period.</NoFigures>
          ) : (
            <>
              <CountRows
                key={view}
                label={`${yLabel} by month, newest first`}
                series={series}
                rows={[...trend].reverse().map((t) => ({
                  key: t.month,
                  label: monthName(t.month).slice(0, 3),
                  title: monthName(t.month),
                  parts: series.map((x) => ({
                    key: x.key,
                    value: Number(t[x.of]),
                  })),
                }))}
              />
              <TrendTable trend={trend} />
            </>
          )}
        </Panel>
        <Panel level={3} title="All pregnancies by status">
          <Shares
            label="All pregnancies by status"
            slices={toSlices(enrolment.pregnancies_by_status, PREGNANCY_STATUS)}
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

function TrendTable({ trend }: { trend: TrendPoint[] }) {
  return (
    <details className={s.table}>
      <summary>
        The numbers as a table
        <ChevronDown size={16} strokeWidth={1.9} aria-hidden />
      </summary>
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
            {trend.map((t) => (
              <tr key={t.month}>
                <td>{monthName(t.month)}</td>
                <td style={NUM}>{t.new_pregnancies}</td>
                <td style={NUM}>{t.new_patients}</td>
                <td style={NUM}>{t.transferred_in}</td>
                <td style={NUM}>{t.transferred_out}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

const STEPS: AxisSeries[] = [
  { key: "main", label: "Alerts", tone: "main" },
  { key: "teal", label: "Alerts", tone: "teal" },
  { key: "lime", label: "Alerts", tone: "lime" },
  { key: "pink", label: "Alerts", tone: "pink" },
  { key: "ink", label: "Alerts", tone: "ink" },
];

function AlertsGroup({ alerts }: { alerts: Report["alerts"] }) {
  const time = alerts.time_to_acknowledge;
  const step = (name: string, value: number, tone: string): RowBar => ({
    key: name,
    name,
    parts: [{ key: tone, value }],
  });
  return (
    <Group id="rep-alerts" title="Alerts" note="Alerts raised in the period.">
      <PanelRow>
        <Panel level={3} title="From raised to resolved">
          <Figures>
            <Figure label="Raised" value={countText(alerts.raised)} />
            <Figure
              label="Median time to acknowledge"
              value={minutesText(time.median_minutes)}
              note={`90% within ${minutesText(time.p90_minutes)}`}
            />
            <Figure label="Still open" value={countText(alerts.still_open)} />
          </Figures>
          {alerts.raised === 0 ? (
            <NoFigures>No alerts were raised in this period.</NoFigures>
          ) : (
            <RowBars
              label="Alerts by how far they got"
              xLabel="Alerts"
              legend={false}
              series={STEPS}
              rows={[
                step("Raised", alerts.raised, "main"),
                step("Acknowledged", alerts.acknowledged, "teal"),
                step("Resolved", alerts.resolved, "lime"),
                step("Still open", alerts.still_open, "pink"),
                step(
                  "Reached tier 2",
                  alerts.alerts_that_reached_tier["2"] ?? 0,
                  "ink"
                ),
                step(
                  "Reached tier 3",
                  alerts.alerts_that_reached_tier["3"] ?? 0,
                  "ink"
                ),
              ]}
            />
          )}
        </Panel>
        <Panel level={3} title="Where they came from">
          <Shares
            label="Alerts by source"
            slices={toSlices(alerts.by_source, ALERT_SOURCES)}
          />
        </Panel>
      </PanelRow>
      <PanelRow even>
        <Panel level={3} title="By level">
          <Shares
            label="Alerts by level"
            slices={toSlices(alerts.by_level, ALERT_LEVELS)}
          />
        </Panel>
        <Panel level={3} title="How they ended">
          <Shares
            label="How alerts ended"
            slices={toSlices(alerts.by_resolution, RESOLUTIONS)}
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

/** A number with a bar beside it, so a column of them can be compared at a glance. */
function Load({ value, top }: { value: number; top: number }) {
  return (
    <span
      className={s.load}
      style={{ "--share": `${(value / top) * 100}%` } as CSSProperties}
    >
      <i aria-hidden />
      {value}
    </span>
  );
}

const WITHOUT = [
  { key: "provider", label: "Without a doctor" },
  { key: "nurse", label: "Without a nurse" },
  { key: "care_manager", label: "Without a care manager" },
];

function TeamGroup({
  workload,
  active,
}: {
  workload: Report["staff_workload"];
  active: number;
}) {
  const { members, active_pregnancies_without: without } = workload;
  const others = workload.alerts_acknowledged_by_others;
  const mostPatients = Math.max(1, ...members.map((m) => m.active_patients));
  const mostAlerts = Math.max(1, ...members.map((m) => m.alerts_acknowledged));
  return (
    <Group id="rep-team" title="Care team workload">
      <Panel level={3} title="Who carries what" flush>
        <div style={{ padding: "0 24px" }}>
          <Figures plain>
            {WITHOUT.map((x) => (
              <Figure
                key={x.key}
                label={x.label}
                value={countText(without[x.key])}
                note={`of ${countText(active)} active pregnancies`}
              />
            ))}
          </Figures>
        </div>
        {members.length === 0 ? (
          <div style={{ padding: "0 24px" }}>
            <NoFigures>No care-team members in this scope.</NoFigures>
          </div>
        ) : (
          <div className="mc-dtable-wrap">
            <table className="mc-dtable" aria-label="Care team workload">
              <thead>
                <tr>
                  <th>Name</th>
                  <th style={NUM}>Active patients</th>
                  <th style={NUM}>Alerts acknowledged</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.staff_id}>
                    <td>
                      <div className="mc-who">
                        <Face kind="staff" id={m.user_id} size={40} />
                        <div className="mc-who-text">
                          <span className="mc-dtable-primary">
                            {m.name || "—"}
                          </span>
                          <span className="mc-who-sub">
                            {pick(ROLE_NAMES, m.role)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td style={NUM}>
                      <Load value={m.active_patients} top={mostPatients} />
                    </td>
                    <td style={NUM}>
                      <Load value={m.alerts_acknowledged} top={mostAlerts} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {others > 0 ? (
          <p className={s.note} style={{ padding: "0 24px 12px" }}>
            {others} alert{others === 1 ? " was" : "s were"} acknowledged by
            someone not on this list (a former member, or staff of another
            hospital). They are counted, never named.
          </p>
        ) : null}
      </Panel>
    </Group>
  );
}

function BandsAndLabs({
  devices,
  labs,
}: {
  devices: Report["device_coverage"];
  labs: Report["lab_reviews"];
}) {
  return (
    <Group id="rep-bands" title="Bands and labs">
      <PanelRow even>
        <Panel
          level={3}
          title="Days with a reading"
          note="Days with at least one reading over the days a pregnancy was open here."
        >
          <Figures plain>
            <Figure
              label="With a band now"
              value={countText(devices.active_pregnancies_with_band_now)}
              note="active pregnancies"
            />
            <Figure
              label="Patient-days"
              value={countText(devices.patient_days)}
            />
          </Figures>
          <Rates
            label="Days with a reading"
            xLabel="Share of patient-days"
            rows={[
              rate(
                "Band coverage",
                devices.band_coverage_percent,
                `${devices.band_reading_days} of ${devices.patient_days} patient-days`
              ),
              rate(
                "Any reading",
                devices.any_reading_coverage_percent,
                `${devices.any_reading_days} of ${devices.patient_days} patient-days`
              ),
            ]}
          />
        </Panel>
        <Panel level={3} title="Lab reports">
          <Figures plain>
            <Figure label="Submitted" value={countText(labs.submitted)} />
            <Figure label="Waiting now" value={countText(labs.pending_now)} />
            <Figure
              label="Median time to verify"
              value={hoursText(labs.submit_to_verify.median_hours)}
              note={`90% within ${hoursText(labs.submit_to_verify.p90_hours)}`}
            />
          </Figures>
          <Shares
            label="Lab reports by decision"
            empty="No lab report was verified or rejected in this period."
            slices={[
              {
                key: "verified",
                label: "Verified",
                value: labs.verified,
                tone: "main",
              },
              {
                key: "rejected",
                label: "Rejected",
                value: labs.rejected,
                tone: "ink",
              },
            ]}
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

function VisitsGroup({
  appointments,
}: {
  appointments: Report["appointments"];
}) {
  return (
    <Group
      id="rep-visits"
      title="Appointments"
      note="Appointments whose time fell in the period and has passed."
    >
      <PanelRow even>
        <Panel level={3} title="Kept or missed">
          <Figures plain>
            <Figure label="Kept" value={countText(appointments.kept)} />
            <Figure label="No show" value={countText(appointments.no_show)} />
            <Figure
              label="Past, never marked"
              value={countText(appointments.past_still_unmarked)}
              note="Counted, not guessed"
            />
          </Figures>
          <Rates
            label="Appointments kept"
            xLabel="Share of the appointments marked"
            rows={[
              rate(
                "Kept, of those marked",
                appointments.kept_percent,
                `${appointments.kept} kept, ${appointments.no_show} missed`
              ),
            ]}
          />
        </Panel>
        <Panel level={3} title="By status">
          <Shares
            label="Appointments by status"
            slices={toSlices(appointments.by_status, APPOINTMENT_STATUS)}
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

function BirthsGroup({ births }: { births: Report["births"] }) {
  const low = births.low_birth_weight;
  return (
    <Group id="rep-births" title="Births and postnatal contacts">
      <Panel level={3} title="How births went" className={s.wide}>
        <Figures plain>
          <Figure label="Births recorded" value={countText(births.births)} />
          <Figure label="Babies" value={countText(births.babies)} />
        </Figures>
        <Rates
          label="Births and postnatal contacts"
          xLabel="Share of births or babies"
          rows={[
            rate(
              "Caesarean",
              births.caesarean_percent,
              `of ${countText(births.births)} births`
            ),
            rate(
              "Low birth weight",
              low.percent,
              `${low.babies} of ${low.of_weighed} weighed, under ${low.line_g} g`
            ),
            rate(
              "Postnatal contact within 24 h",
              births.pnc_within_24h.percent,
              `${births.pnc_within_24h.births} of ${births.pnc_within_24h.of}`
            ),
            rate(
              "Postnatal contact at 48–72 h",
              births.pnc_48_72h.percent,
              `${births.pnc_48_72h.births} of ${births.pnc_48_72h.of}`
            ),
          ]}
        />
        <p className={s.note}>{births.definition}</p>
      </Panel>
      <PanelRow even>
        <Panel level={3} title="How babies were born">
          <Shares
            label="Births by mode"
            slices={toSlices(births.by_mode, BIRTH_MODES)}
          />
        </Panel>
        <Panel level={3} title="Outcomes">
          <Shares
            label="Births by outcome"
            slices={toSlices(births.by_outcome, BIRTH_OUTCOMES)}
          />
        </Panel>
      </PanelRow>
    </Group>
  );
}

function MindGroup({
  screening,
}: {
  screening: Report["mental_health_screening"];
}) {
  return (
    <Group
      id="rep-mind"
      title="Mental-health screening"
      note="Counts only. The administrator never sees a screening."
    >
      <Panel level={3} title="Screenings in this period">
        <Figures plain>
          <Figure label="Screenings" value={countText(screening.screenings)} />
          <Figure label="Positive" value={countText(screening.positive)} />
          <Figure
            label="Positive, followed up"
            value={countText(screening.positive_followed_up)}
          />
          <Figure
            label="Self-harm answers"
            value={countText(screening.self_harm_answers)}
          />
        </Figures>
        <p className={s.note} style={{ marginTop: 0 }}>
          {screening.note}
        </p>
      </Panel>
    </Group>
  );
}
