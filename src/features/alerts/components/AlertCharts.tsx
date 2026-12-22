"use client";

import {
  Figures,
  Foot,
  Panel,
  Queue,
  Split,
} from "@/features/daily-work/parts";
import { Face } from "@/shared/faces/Face";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { Switch } from "@/shared/ui/Switch";
import {
  alertBars,
  hoursOpen,
  levelCounts,
  levelOf,
  longestWaiting,
  pastDeadline,
  pickAlerts,
  type AlertPick,
  type AlertView,
  type Level,
} from "../alertCharts";
import type { Alert } from "../types";

const LEVEL_WORDS: Record<Level, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

const VIEWS: { value: AlertView; label: string }[] = [
  { value: "age", label: "By time" },
  { value: "step", label: "By step" },
  { value: "clinician", label: "By clinician" },
];

const X_NAMES: Record<AlertView, string> = {
  age: "Time since the alert was raised",
  step: "Who has it now",
  clinician: "The patient's clinician",
};

/** `35 min`, `9 h`, `106 days`. */
function span(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${Math.round(hours)} h`;
  return `${Math.floor(hours / 24)} days`;
}

/**
 * The loaded alerts as numbers: how long they have waited (or took to close),
 * whose hands they are in, and how they split by level. Picking a bar or a
 * level narrows the list underneath.
 */
export function AlertCharts({
  alerts,
  total,
  unanswered,
  resolved,
  view,
  onView,
  pick,
  onPick,
  onOpen,
}: {
  alerts: Alert[];
  /** How many the server has; the page holds 25. */
  total: number;
  unanswered: number;
  resolved: boolean;
  view: AlertView;
  onView: (view: AlertView) => void;
  pick: AlertPick;
  onPick: (pick: AlertPick) => void;
  /** Opens one alert in the list below. */
  onOpen: (id: string) => void;
}) {
  const inLevel = pick.level
    ? alerts.filter((a) =>
        levelCounts([a]).some((x) => x.key === pick.level && x.value > 0)
      )
    : alerts;
  const longest = Math.max(0, ...inLevel.map((a) => hoursOpen(a)));
  const late = pastDeadline(inLevel);
  const nobody = inLevel.filter((a) => !a.provider_name).length;
  const isLate = (a: Alert) => !resolved && pastDeadline([a]) > 0;
  const partial =
    total > alerts.length ? `This page: ${alerts.length} of ${total}` : null;

  return (
    <Split>
      <Panel
        title={
          resolved
            ? "How long alerts took to close"
            : "How long alerts have waited"
        }
        note={partial}
        aside={
          <Switch
            label="Group the bars"
            options={VIEWS}
            value={view}
            onChange={onView}
          />
        }
      >
        <Figures
          items={[
            resolved
              ? { label: "Closed", value: inLevel.length }
              : {
                  label: "Not answered",
                  value: pick.level
                    ? inLevel.filter((a) => a.status === "open").length
                    : unanswered,
                },
            {
              label: resolved ? "Longest to close" : "Longest wait",
              value: span(longest),
            },
            ...(resolved
              ? []
              : [
                  {
                    label: "Past their deadline",
                    value: late,
                    tone: late > 0 ? ("high" as const) : undefined,
                  },
                ]),
            { label: "Without a clinician", value: nobody },
          ]}
        />
        <AxisBars
          label={`Alerts, ${X_NAMES[view].toLowerCase()}, split by level`}
          yLabel="Alerts"
          xLabel={
            resolved && view === "age"
              ? "Time from raised to closed"
              : X_NAMES[view]
          }
          height={236}
          bars={alertBars(inLevel, view)}
          series={[
            { key: "high", label: "High", tone: "high" },
            { key: "medium", label: "Medium", tone: "medium" },
            { key: "low", label: "Low", tone: "low" },
          ]}
          picked={pick.bar}
          onPick={(bar) =>
            onPick({ ...pick, bar: pick.bar === bar ? null : bar })
          }
        />
      </Panel>

      <Panel title="By level" note={partial}>
        <ShareRows
          label="Alerts by level"
          slices={levelCounts(alerts).map(({ key, value }) => ({
            key,
            value,
            label: LEVEL_WORDS[key],
            tone: key,
          }))}
          picked={pick.level}
          onPick={(level) =>
            onPick({
              ...pick,
              level: pick.level === level ? null : (level as Level),
            })
          }
        />
        <Queue
          title={resolved ? "Took longest to close" : "Waiting longest"}
          empty="No alert matches what is picked."
          items={longestWaiting(pickAlerts(alerts, view, pick), 2).map((a) => ({
            key: a.id,
            face: <Face id={a.patient_id} size={38} />,
            name: a.patient_name,
            detail: `${LEVEL_WORDS[levelOf(a.level)]} risk · ${
              isLate(a) ? "Past its deadline" : a.status_display
            }`,
            time: span(hoursOpen(a)),
            tone: isLate(a) ? "high" : undefined,
            onOpen: () => onOpen(a.id),
            openLabel: `Open the alert for ${a.patient_name}`,
          }))}
        />
        <Foot>
          <LevelNote alerts={alerts} resolved={resolved} />
        </Foot>
      </Panel>
    </Split>
  );
}

/** Under the split: the one thing the levels do not say. */
function LevelNote({
  alerts,
  resolved,
}: {
  alerts: Alert[];
  resolved: boolean;
}) {
  if (resolved) {
    const ways = new Map<string, number>();
    for (const a of alerts) {
      const way = a.resolution_display || "No reason recorded";
      ways.set(way, (ways.get(way) ?? 0) + 1);
    }
    return (
      <Figures items={[...ways].map(([label, value]) => ({ label, value }))} />
    );
  }
  const ambulance = alerts.filter((a) => a.ambulance_suggested).length;
  const answered = alerts.filter((a) => a.status === "acknowledged").length;
  return (
    <Figures
      items={[
        { label: "Suggest an ambulance", value: ambulance },
        { label: "Answered, still open", value: answered },
      ]}
    />
  );
}
