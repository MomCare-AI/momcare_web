"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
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
} from "lucide-react";
import { AlertBell } from "@/features/alerts/components/AlertBell";
import { HubAside } from "@/shared/ui/HubAside";
import type { DashboardKpis } from "../types";

type ListTab = "patients" | "requests";

interface TileContentProps {
  label: string;
  value?: number;
  icon: React.ReactNode;
  selected: boolean;
}

interface Props {
  activeTab: ListTab;
  onSelect: (tab: ListTab) => void;
  requestsCount: number;
  /** From GET /api/patients/dashboard-kpis/ — undefined while loading or on
   *  error, in which case every tile below shows "—" rather than a
   *  fabricated 0. `rosterPatients` is what "All Patients" lists: the active
   *  patients (deactivated ones are behind the Inactive patients link). */
  rosterPatients?: number;
  inactivePatients?: number;
  workflow?: DashboardKpis["workflow"];
  careActivities?: DashboardKpis["care_activities"];
  /** Which server-side `?workflow=`/`?care_activity=` filter (if any) the
   *  patients list is currently showing — highlights the matching tile the
   *  same way the tab strip highlights `activeTab`. */
  activeWorkflowFilter?: string | null;
  activeCareActivityFilter?: string | null;
  /** The list is showing deactivated patients (`?status=inactive`). */
  showingInactive?: boolean;
  /** Care messages waiting for an answer and those past the 24-hour target (dashboard-kpis
   *  `care_messages_open`/`_overdue`). Null when the switch is off: no tiles. */
  careMessagesOpen?: number | null;
  careMessagesOverdue?: number | null;
}

function tileClassName(selected: boolean): string {
  return selected ? "mc-kpi-tile mc-kpi-tile-selected" : "mc-kpi-tile";
}

function TileContent({ label, value, icon, selected }: TileContentProps) {
  // The pill jumps straight to its tile for anyone who asks for less motion.
  const reduceMotion = useReducedMotion();
  return (
    <>
      {/* One shared pill: it slides from the previously selected tile to
          this one (across both rows) instead of each tile snapping its own
          background on and off. */}
      {selected && (
        <motion.span
          layoutId="kpi-selected-pill"
          className="mc-kpi-pill"
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 420, damping: 38 }
          }
          aria-hidden
        />
      )}
      <span className="mc-kpi-icon">{icon}</span>
      <span>
        <div
          className="mc-kpi-number"
          style={{
            fontSize: 17,
            fontWeight: 700,
            transition: "color 0.2s ease",
            color: selected
              ? "#ffffff"
              : value === undefined
                ? "var(--c-faint)"
                : "var(--c-ink)",
            lineHeight: 1,
          }}
        >
          {value ?? "—"}
        </div>
        <div
          style={{
            fontSize: 11.5,
            transition: "color 0.2s ease",
            color: selected ? "rgba(255, 255, 255, 0.82)" : "var(--c-faint)",
            marginTop: 3,
          }}
        >
          {label}
        </div>
      </span>
    </>
  );
}

const SCROLL_STEP = 150;

function SectionHeader({
  children,
  brand,
  rowRef,
}: {
  children: React.ReactNode;
  brand?: boolean;
  rowRef: React.RefObject<HTMLDivElement | null>;
}) {
  const scrollBy = (delta: number) =>
    rowRef.current?.scrollBy({ left: delta, behavior: "smooth" });

  // The arrows exist to reach tiles that don't fit. While every tile is
  // visible there is nothing to scroll, so they stay out of the way and only
  // appear once the row overflows (a narrower window, or wider tiles).
  const [scroll, setScroll] = useState({
    overflows: false,
    atStart: true,
    atEnd: true,
  });

  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;

    const measure = () => {
      const overflows = row.scrollWidth - row.clientWidth > 1;
      const next = {
        overflows,
        atStart: row.scrollLeft <= 1,
        atEnd: row.scrollLeft + row.clientWidth >= row.scrollWidth - 1,
      };
      setScroll((prev) =>
        prev.overflows === next.overflows &&
        prev.atStart === next.atStart &&
        prev.atEnd === next.atEnd
          ? prev
          : next
      );
    };

    // Watch the row and every tile in it: a tile's number loading in can
    // widen it without the row itself changing size.
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    for (const child of Array.from(row.children)) observer.observe(child);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [rowRef]);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        // Same height with or without the arrows, so the tiles below never
        // jump when they appear.
        minHeight: 22,
        marginBottom: 10,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.06em",
          textTransform: "uppercase",
          color: brand ? "var(--c-teal)" : "var(--c-faint)",
        }}
      >
        {children}
      </div>
      <div
        style={{
          display: scroll.overflows ? "flex" : "none",
          gap: 4,
        }}
      >
        <button
          type="button"
          aria-label="Scroll left"
          className="mc-kpi-scroll-btn"
          disabled={scroll.atStart}
          onClick={() => scrollBy(-SCROLL_STEP)}
        >
          <ChevronLeft size={13} strokeWidth={2.2} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Scroll right"
          className="mc-kpi-scroll-btn"
          disabled={scroll.atEnd}
          onClick={() => scrollBy(SCROLL_STEP)}
        >
          <ChevronRight size={13} strokeWidth={2.2} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/**
 * The dashboard's full KPI surface, restyled from the reference platform's
 * own layout — all backed by GET /api/patients/dashboard-kpis/, MomCare's
 * equivalent of the same endpoint. Two rows:
 *
 * 1. Patient roster split — Active/Inactive only — sits above the tinted
 *    Workflow/Care Activity box as its own plain row, matching the
 *    reference's own separate top boxes rather than living inside it.
 *    The Inactive tile is a link: `/dashboard?status=inactive` lists the
 *    deactivated patients, who are off the roster everywhere else.
 * 2. Workflow / Care Activity — "All Patients" (active_patients) is the
 *    reset-to-default tile (clears any `?workflow=`/`?care_activity=`
 *    filter) and leads the Workflow row; Risk Review and Low Confidence
 *    (`workflow.*`) are real links to `/dashboard?workflow=...`; every
 *    Care Activity tile links to `/dashboard?care_activity=...`. All three
 *    filter the patients list server-side, via the identical condition
 *    the KPI count itself was computed with, so a tile's number can never
 *    disagree with what you see after clicking it. Join Requests is
 *    unrelated to dashboard-kpis and stays a local tab switch, unchanged.
 *    There is deliberately no Worklist tile here — MomCare's Worklist is a
 *    separate administrative-gaps concept (see
 *    docs/worklist-feature-scope.md), not one of the reference's KPIs.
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
  const showingDefault =
    activeTab === "patients" &&
    !activeWorkflowFilter &&
    !activeCareActivityFilter &&
    !showingInactive;
  const inactiveSelected = activeTab === "patients" && showingInactive;
  const workflowRowRef = useRef<HTMLDivElement>(null);
  const careActivityRowRef = useRef<HTMLDivElement>(null);

  const careActivityTiles: {
    filter: "monitoring_follow_up" | "unseen_readings" | "reading_reminder";
    label: string;
    value?: number;
    icon: React.ReactNode;
  }[] = [
    {
      filter: "monitoring_follow_up",
      label: "Monitoring Follow-up",
      value: careActivities?.monitoring_follow_up,
      icon: <Timer size={16} strokeWidth={1.9} aria-hidden />,
    },
    {
      filter: "unseen_readings",
      label: "Unseen Readings",
      value: careActivities?.unseen_readings,
      icon: <Eye size={16} strokeWidth={1.9} aria-hidden />,
    },
    {
      filter: "reading_reminder",
      label: "Reading Reminder",
      value: careActivities?.reading_reminder,
      icon: <Bell size={16} strokeWidth={1.9} aria-hidden />,
    },
  ];

  return (
    <>
      {/* ── Patient roster split, on the same row as the hub's tabs ── */}
      <HubAside>
        <div className="mc-kpi-roster-row">
          {/* Deactivated patients are off the roster; this link lists them.
              The active count is the All Patients tile below, so it is not
              repeated here. */}
          <Link
            href="/dashboard?status=inactive"
            onClick={() => onSelect("patients")}
            className={`mc-roster-link${inactiveSelected ? " mc-roster-link-selected" : ""}`}
            aria-current={inactiveSelected ? "page" : undefined}
          >
            <UserMinus size={15} strokeWidth={1.9} aria-hidden />
            Inactive patients
            <span className="mc-roster-link-count">
              {inactivePatients ?? "–"}
            </span>
          </Link>
          <AlertBell />
        </div>
      </HubAside>

      <div className="mc-hero" style={{ padding: "18px 20px" }}>
        <div className="mc-kpi-columns">
          <div className="mc-kpi-column">
            <SectionHeader brand rowRef={workflowRowRef}>
              Workflow
            </SectionHeader>
            <div className="mc-kpi-row" ref={workflowRowRef}>
              <Link
                href="/dashboard"
                onClick={() => onSelect("patients")}
                className={tileClassName(showingDefault)}
              >
                <TileContent
                  label="All Patients"
                  value={rosterPatients}
                  icon={<Users size={16} strokeWidth={1.9} aria-hidden />}
                  selected={showingDefault}
                />
              </Link>

              <Link
                href="/dashboard?workflow=risk_review"
                className={tileClassName(
                  activeWorkflowFilter === "risk_review"
                )}
              >
                <TileContent
                  label="Risk Review"
                  value={workflow?.risk_review}
                  icon={
                    <AlertTriangle size={16} strokeWidth={1.9} aria-hidden />
                  }
                  selected={activeWorkflowFilter === "risk_review"}
                />
              </Link>

              <Link
                href="/dashboard?workflow=low_confidence"
                className={tileClassName(
                  activeWorkflowFilter === "low_confidence"
                )}
              >
                <TileContent
                  label="Low Confidence"
                  value={workflow?.low_confidence}
                  icon={<Gauge size={16} strokeWidth={1.9} aria-hidden />}
                  selected={activeWorkflowFilter === "low_confidence"}
                />
              </Link>

              <Link
                href="/dashboard?workflow=care_plan_review"
                className={tileClassName(
                  activeWorkflowFilter === "care_plan_review"
                )}
              >
                <TileContent
                  label="Plans to review"
                  value={workflow?.care_plan_review}
                  icon={
                    <ClipboardCheck size={16} strokeWidth={1.9} aria-hidden />
                  }
                  selected={activeWorkflowFilter === "care_plan_review"}
                />
              </Link>

              <Link
                href="/dashboard?workflow=care_plan_missing"
                className={tileClassName(
                  activeWorkflowFilter === "care_plan_missing"
                )}
              >
                <TileContent
                  label="Care plans missing"
                  value={workflow?.care_plan_missing}
                  icon={<ClipboardX size={16} strokeWidth={1.9} aria-hidden />}
                  selected={activeWorkflowFilter === "care_plan_missing"}
                />
              </Link>

              {/* A real link to the bare URL, same as "All Patients" —
                  not a plain state-only button. Join Requests has nothing
                  to do with `?workflow=`/`?care_activity=`, but a button
                  that only changed local tab state left a stale filter
                  param in the URL, so Low Confidence (or any other filter
                  tile) stayed highlighted at the same time as this one. */}
              <Link
                href="/dashboard"
                onClick={() => onSelect("requests")}
                aria-selected={activeTab === "requests"}
                role="tab"
                className={tileClassName(activeTab === "requests")}
              >
                <TileContent
                  label="Join Requests"
                  value={requestsCount}
                  icon={<UserCheck size={16} strokeWidth={1.9} aria-hidden />}
                  selected={activeTab === "requests"}
                />
              </Link>
            </div>
          </div>

          <div className="mc-kpi-column">
            <SectionHeader rowRef={careActivityRowRef}>
              Care Activity
            </SectionHeader>
            <div className="mc-kpi-row" ref={careActivityRowRef}>
              {careActivityTiles.map((t) => (
                <Link
                  key={t.filter}
                  href={`/dashboard?care_activity=${t.filter}`}
                  className={tileClassName(
                    activeCareActivityFilter === t.filter
                  )}
                >
                  <TileContent
                    label={t.label}
                    value={t.value}
                    icon={t.icon}
                    selected={activeCareActivityFilter === t.filter}
                  />
                </Link>
              ))}
              {/* Care messages open their own inbox, not a patient-list filter. Only while the switch is on
                  (a number); hidden when it is off (null) or the backend predates it. */}
              {typeof careMessagesOpen === "number" && (
                <Link
                  href="/dashboard/messages"
                  className={tileClassName(false)}
                >
                  <TileContent
                    label="Messages waiting"
                    value={careMessagesOpen}
                    icon={
                      <MessagesSquare size={16} strokeWidth={1.9} aria-hidden />
                    }
                    selected={false}
                  />
                </Link>
              )}
              {typeof careMessagesOverdue === "number" && (
                <Link
                  href="/dashboard/messages?status=overdue"
                  className={tileClassName(false)}
                >
                  <TileContent
                    label="Overdue"
                    value={careMessagesOverdue}
                    icon={
                      <MessageSquareWarning
                        size={16}
                        strokeWidth={1.9}
                        aria-hidden
                      />
                    }
                    selected={false}
                  />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
