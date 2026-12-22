"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  ClipboardCheck,
  ClipboardX,
  Eye,
  Gauge,
  MessageSquareWarning,
  MessagesSquare,
  Timer,
  UserCheck,
  UserMinus,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { DashboardKpis } from "../types";

type ListTab = "patients" | "requests";

interface Props {
  activeTab: ListTab;
  onSelect: (tab: ListTab) => void;
  requestsCount: number;
  /** From GET /api/patients/dashboard-kpis/ — undefined while loading or on
   *  error, in which case every tile below shows "—" rather than a
   *  fabricated 0. `rosterPatients` is what "All Patients" lists: the active
   *  patients (deactivated ones are behind the Inactive patients tile). */
  rosterPatients?: number;
  inactivePatients?: number;
  workflow?: DashboardKpis["workflow"];
  careActivities?: DashboardKpis["care_activities"];
  /** Which server-side `?workflow=`/`?care_activity=` filter (if any) the
   *  patients list is currently showing. */
  activeWorkflowFilter?: string | null;
  activeCareActivityFilter?: string | null;
  /** The list is showing deactivated patients (`?status=inactive`). */
  showingInactive?: boolean;
  /** Care messages waiting for an answer and those past the 24-hour target (dashboard-kpis
   *  `care_messages_open`/`_overdue`). Null when the switch is off: no tiles. */
  careMessagesOpen?: number | null;
  careMessagesOverdue?: number | null;
}

interface Tile {
  label: string;
  value?: number;
  icon: LucideIcon;
  tone: "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium";
  href: string;
  selected: boolean;
  onClick?: () => void;
  /** Join Requests swaps the panel below rather than filtering the list. */
  tab?: boolean;
}

/**
 * The Overview's filters: ten counters from GET /api/patients/dashboard-kpis/,
 * all in view. Every one is a link that filters the patient list below,
 * server-side, by the identical condition its count was computed with, so a
 * number can never disagree with what opens when it is clicked.
 *
 * "All Patients" (active_patients) is the way back to the whole roster; Risk
 * Review, Low Confidence and the two care-plan lists are `?workflow=`; the
 * three care activities are `?care_activity=`; Inactive patients is
 * `?status=inactive`, the deactivated ones, who are off the roster everywhere
 * else. Join Requests is unrelated to those and switches the panel below.
 *
 * There is deliberately no Worklist tile here: MomCare's Worklist is a separate
 * administrative-gaps concept (see docs/worklist-feature-scope.md).
 */
export function WorkflowActivityBanner({
  activeTab,
  onSelect,
  requestsCount,
  rosterPatients,
  inactivePatients,
  workflow,
  careActivities,
  activeWorkflowFilter,
  activeCareActivityFilter,
  showingInactive = false,
  careMessagesOpen,
  careMessagesOverdue,
}: Props) {
  const toPatients = () => onSelect("patients");
  const flow = (
    key: keyof DashboardKpis["workflow"],
    label: string,
    icon: LucideIcon,
    tone: Tile["tone"]
  ): Tile => ({
    label,
    icon,
    tone,
    value: workflow?.[key],
    href: `/dashboard?workflow=${key}`,
    selected: activeWorkflowFilter === key,
  });
  const care = (
    key: keyof DashboardKpis["care_activities"],
    label: string,
    icon: LucideIcon,
    tone: Tile["tone"]
  ): Tile => ({
    label,
    icon,
    tone,
    value: careActivities?.[key],
    href: `/dashboard?care_activity=${key}`,
    selected: activeCareActivityFilter === key,
  });

  const tiles: Tile[] = [
    {
      label: "All Patients",
      value: rosterPatients,
      icon: Users,
      tone: "main",
      href: "/dashboard",
      onClick: toPatients,
      selected:
        activeTab === "patients" &&
        !activeWorkflowFilter &&
        !activeCareActivityFilter &&
        !showingInactive,
    },
    flow("risk_review", "Risk Review", AlertTriangle, "high"),
    flow("low_confidence", "Low Confidence", Gauge, "medium"),
    flow("care_plan_review", "Plans to review", ClipboardCheck, "lime"),
    flow("care_plan_missing", "Care plans missing", ClipboardX, "ink"),
    care("monitoring_follow_up", "Monitoring Follow-up", Timer, "soft"),
    care("unseen_readings", "Unseen Readings", Eye, "green"),
    care("reading_reminder", "Reading Reminder", Bell, "lime"),
    // Care messages open their own inbox, not a patient-list filter. Only while
    // the switch is on (a number); hidden when it is off (null) or the backend
    // predates it.
    ...(typeof careMessagesOpen === "number"
      ? [
          {
            label: "Messages waiting",
            value: careMessagesOpen,
            icon: MessagesSquare,
            tone: "soft" as const,
            href: "/dashboard/messages",
            selected: false,
          },
        ]
      : []),
    ...(typeof careMessagesOverdue === "number"
      ? [
          {
            label: "Overdue",
            value: careMessagesOverdue,
            icon: MessageSquareWarning,
            tone: "high" as const,
            href: "/dashboard/messages?status=overdue",
            selected: false,
          },
        ]
      : []),
    {
      // A link to the bare address, like All Patients, not a button that only
      // changed local state: that left a stale filter in the address, so two
      // tiles were lit at once.
      label: "Join Requests",
      value: requestsCount,
      icon: UserCheck,
      tone: "main",
      href: "/dashboard",
      onClick: () => onSelect("requests"),
      selected: activeTab === "requests",
      tab: true,
    },
    {
      label: "Inactive patients",
      value: inactivePatients,
      icon: UserMinus,
      tone: "ink",
      href: "/dashboard?status=inactive",
      onClick: toPatients,
      selected: activeTab === "patients" && showingInactive,
    },
  ];

  return (
    <nav
      className="mc-tiles mc-filterstrip"
      aria-label="Filter the patient list"
    >
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          onClick={tile.onClick}
          className={`mc-kpi-tile${tile.selected ? " mc-kpi-tile-selected" : ""}`}
          aria-current={tile.selected ? "page" : undefined}
        >
          <span className="mc-dot" data-tone={tile.tone}>
            <tile.icon size={20} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="mc-kpi-tile-value mc-kpi-number">
            {tile.value ?? "—"}
          </span>
          <span className="mc-kpi-tile-label">{tile.label}</span>
        </Link>
      ))}
    </nav>
  );
}
