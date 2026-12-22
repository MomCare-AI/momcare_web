"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BellRing,
  CheckCheck,
  Timer,
  TriangleAlert,
} from "lucide-react";

import { AlertTrendCard } from "@/features/alerts/components/AlertTrendCard";
import { useAlerts } from "@/features/alerts/hooks/useAlerts";
import { raisedAgo, type Alert } from "@/features/alerts/types";
import { canonicalLevel, riskLabel } from "@/features/monitoring/types";
import { Face } from "@/shared/faces/Face";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { aggregateAlertMetrics, toSlices } from "../lib/aggregate";
import { ExportCsv } from "./ExportCsv";
import { boldBars, NoFigures, Panel, PanelRow, Tile, Tiles } from "./Panel";
import s from "./reports.module.css";

const ICON = { size: 21, strokeWidth: 1.9 } as const;

function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
}

/** How many alerts there are, how fast they are answered, how far they climb and how they end. */
export function AlertsReport() {
  const liveQuery = useAlerts("live", false);
  const resolvedQuery = useAlerts("resolved", false);

  const live = useMemo(() => liveQuery.data?.results ?? [], [liveQuery.data]);
  const resolved = useMemo(
    () => resolvedQuery.data?.results ?? [],
    [resolvedQuery.data]
  );
  const unacknowledged = liveQuery.data?.unacknowledged ?? 0;
  const metrics = useMemo(
    () => aggregateAlertMetrics(live, resolved, unacknowledged),
    [live, resolved, unacknowledged]
  );

  // A failed load is not "0 live, 0 unacknowledged" (11 Dec 2026).
  if (liveQuery.isError || resolvedQuery.isError) {
    return (
      <Panel title="Alerts">
        <EmptyState
          title="Alerts could not be loaded"
          text="This is a problem reaching the server, not a count of zero. Refresh to try again."
        />
      </Panel>
    );
  }

  // The averages and the resolution split need both lists: half of them is
  // not "nothing resolved".
  if (liveQuery.isPending || resolvedQuery.isPending) {
    return (
      <Panel title="Alerts">
        <Loader kind="pulse" label="Loading alerts" />
      </Panel>
    );
  }

  // The lists arrive a page at a time; the counts are the server's own.
  const liveCount = liveQuery.data.count ?? metrics.liveCount;
  const resolvedCount = resolvedQuery.data?.count ?? metrics.resolvedCount;
  const partOf = (shown: number, all: number) =>
    all > shown ? ` From the newest ${shown} of ${all}.` : "";

  return (
    <>
      <ExportCsv
        rows={live}
        filename="live-alerts"
        columns={[
          { header: "Patient", value: (a) => a.patient_name },
          { header: "MRN", value: (a) => a.mrn },
          { header: "Level", value: (a) => a.level },
          { header: "Tier", value: (a) => a.tier_label },
          { header: "Status", value: (a) => a.status_display },
          { header: "Raised", value: (a) => formatDateTime(a.raised_at) },
          {
            header: "Acknowledged",
            value: (a) => formatDateTime(a.acknowledged_at),
          },
          {
            header: "Assigned staff",
            value: (a) => a.provider_name,
          },
        ]}
      />
      <Tiles>
        <Tile
          filled
          icon={<BellRing {...ICON} />}
          label="Live alerts"
          note="Open or acknowledged right now"
          value={liveCount}
        />
        <Tile
          icon={<TriangleAlert {...ICON} />}
          tone={metrics.unacknowledged > 0 ? "high" : "green"}
          label="Unacknowledged"
          note="Nobody has answered yet"
          value={metrics.unacknowledged}
        />
        <Tile
          icon={<Timer {...ICON} />}
          tone="ink"
          label="Avg. time to acknowledge"
          note="Across live and resolved alerts"
          value={formatMinutes(metrics.avgMinutesToAcknowledge)}
        />
        <Tile
          icon={<CheckCheck {...ICON} />}
          tone="lime"
          label="Avg. time to resolve"
          note={`${resolvedCount} resolved`}
          value={formatMinutes(metrics.avgMinutesToResolve)}
        />
      </Tiles>

      <PanelRow>
        <div className={`${s.stretch} ${boldBars} ${s.trend}`}>
          <AlertTrendCard assignedToMe={false} />
        </div>
        <Panel
          title="Recent live alerts"
          controls={
            <Link
              href="/dashboard/alerts"
              className="mc-chart-open"
              aria-label="Open queue"
            >
              <ArrowUpRight size={19} strokeWidth={1.9} aria-hidden />
            </Link>
          }
        >
          {live.length === 0 ? (
            <EmptyState
              icon={<BellRing size={20} strokeWidth={1.9} aria-hidden />}
              title="No live alerts"
              text="Nothing needs escalation right now."
            />
          ) : (
            <RecentAlertsList alerts={live} />
          )}
        </Panel>
      </PanelRow>

      <PanelRow even>
        <Panel
          title="Alerts by escalation tier"
          note={`How far up the ladder live alerts have climbed.${partOf(live.length, liveCount)}`}
        >
          {live.length === 0 ? (
            <NoFigures>No live alerts right now.</NoFigures>
          ) : (
            <ShareRows
              label="Live alerts by escalation tier"
              slices={toSlices(metrics.byTier)}
            />
          )}
        </Panel>
        <Panel
          title="Resolution breakdown"
          note={`How resolved alerts were closed.${partOf(resolved.length, resolvedCount)}`}
        >
          {metrics.byResolution.length === 0 ? (
            <NoFigures>Nothing resolved yet.</NoFigures>
          ) : (
            <ShareRows
              label="How resolved alerts were closed"
              slices={toSlices(metrics.byResolution)}
            />
          )}
        </Panel>
      </PanelRow>
    </>
  );
}

/** The most recent live alerts. The queue itself is worked on the Alerts page:
 *  a report is for seeing the shape of things, not for working a queue. */
function RecentAlertsList({ alerts }: { alerts: Alert[] }) {
  return (
    <ul className="mc-feed">
      {alerts.slice(0, 5).map((alert) => (
        <li key={alert.id}>
          <Link
            href={`/dashboard/patients/${alert.patient_id}`}
            className="mc-feed-row"
          >
            <Face id={alert.patient_id} size={42} />
            <span className="mc-feed-text">
              <b>{alert.patient_name}</b>
              <span>
                {alert.tier_label} · {alert.status_display}
              </span>
            </span>
            <span className="mc-feed-end">
              <span
                className="mc-level"
                data-level={canonicalLevel(alert.level) ?? undefined}
              >
                {riskLabel(alert.level)}
              </span>
              <span>{raisedAgo(alert.raised_at)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
