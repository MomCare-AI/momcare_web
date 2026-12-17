"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { BellRing, Check, ChevronDown, UserX } from "lucide-react";

import {
  useAcknowledgeAlert,
  useAlert,
  useAlerts,
  useResolveAlert,
} from "@/features/alerts/hooks/useAlerts";
import type { Alert, AlertEvent } from "@/features/alerts/types";
import { RequestAmbulanceButton } from "@/features/hospital-emergencies/components/RequestAmbulance";
import { RiskBadge } from "@/features/monitoring/components/RiskBadge";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { usePortal } from "../portal";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatGestationalAge } from "@/shared/lib/gestation";

/**
 * Every alert this hospital has raised, and what happened to each.
 *
 * The bell shows what is unanswered right now. This page exists for the other
 * question — what did the system do, who was told, and when — which is the one
 * asked after the fact, and which the append-only event trail is kept to
 * answer. Until now nothing displayed it.
 */

const TABS = [
  { key: "live" as const, label: "Live" },
  { key: "resolved" as const, label: "Resolved" },
];

/** Per role_code — matches the same map on the Patients page. hospital_admin
 *  sees every alert at the hospital and isn't in this map. */
const WORKSPACE_TITLE: Record<string, string> = {
  provider: "My Alerts",
  nurse: "My Alerts",
  care_manager: "My Alerts",
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** True when the system asks for reduced motion. The server (and the first
 *  client render) say false, so hydration always matches. */
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.(REDUCED_MOTION);
      query?.addEventListener?.("change", onChange);
      return () => query?.removeEventListener?.("change", onChange);
    },
    () => window.matchMedia?.(REDUCED_MOTION).matches ?? false,
    () => false
  );
}

/** The leading-edge colour for levels portal.css has no stripe rule for. */
const STRIPE: Partial<Record<string, string>> = {
  medium: "var(--c-moderate)",
  low: "var(--c-stable)",
};

/** "in 4 min" / "overdue". Deadlines read forward; everything else reads back. */
function until(iso: string | null): { text: string; overdue: boolean } | null {
  if (!iso) return null;
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes < 0) return { text: "overdue", overdue: true };
  if (minutes < 1) return { text: "under a minute", overdue: false };
  if (minutes < 60) return { text: `in ${minutes} min`, overdue: false };
  return { text: `in ${Math.round(minutes / 60)}h`, overdue: false };
}

function since(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AlertsPage() {
  const { isHospitalAdmin, isClinician, user } = usePortal();
  // Same rule as the Patients page: admin sees the whole hospital, the other
  // three clinical roles see only alerts on patients they're on the care
  // team for. Backend: core/alerts/api/views.py:_scope_to_assigned.
  const assignedToMe = isClinician && !isHospitalAdmin;
  const title = WORKSPACE_TITLE[user.role_code] ?? "Alerts";
  usePageTitle(title);

  const [tab, setTab] = useState<"live" | "resolved">("live");
  // `?open=<id>` comes from the alert email's link (via /alerts/<id>): that
  // alert starts opened.
  const [openId, setOpenId] = useState<string | null>(
    useSearchParams().get("open")
  );
  // Review batch 41: the list is 25 a page. It used to show page 1 only, with
  // its length as the tab count, so alerts past the 25th were never seen.
  const [page, setPage] = useState(1);

  const alerts = useAlerts(tab, assignedToMe, page);
  const rows = alerts.data?.results ?? [];
  const unanswered = alerts.data?.unacknowledged ?? 0;

  return (
    <>
      <p className="mc-sub" style={{ marginTop: 0, marginBottom: 16 }}>
        {/* Only a loaded list may say everything is answered: a failed load
            once read as "Everything raised has been answered" (11 Dec 2026). */}
        {!alerts.isSuccess
          ? alerts.isError
            ? "Alerts could not be loaded, so this is not a statement that everything is answered."
            : "Loading…"
          : unanswered > 0
            ? `${unanswered} not yet answered`
            : "Everything raised has been answered"}
      </p>

      <div className="mc-tabs" role="tablist" aria-label="Filter alerts">
        {TABS.map((item) => {
          const active = item.key === tab;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              aria-current={active ? "page" : undefined}
              className="mc-tab"
              onClick={() => {
                setTab(item.key);
                setOpenId(null);
                setPage(1);
              }}
            >
              {item.label}
              {active && alerts.isSuccess && (
                <span className="mc-tab-count">{alerts.data.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {alerts.isPending && (
        <div className="mc-alertlist">
          <RowSkeleton count={4} variant="card" />
        </div>
      )}

      {alerts.isError && (
        /* An error must never render as an empty list. "No alerts" and "we
           could not find out" are opposite messages to a clinician. */
        <Card>
          <EmptyState
            title="Alerts unavailable"
            text="This is not a statement that nothing is wrong — the list could not be loaded. Refresh to try again."
          />
        </Card>
      )}

      {alerts.isSuccess && rows.length === 0 && (
        <Card>
          <EmptyState
            icon={<BellRing size={20} strokeWidth={1.9} aria-hidden />}
            title={tab === "live" ? "No live alerts" : "Nothing resolved yet"}
            text={
              tab === "live"
                ? assignedToMe
                  ? "None of your assigned patients currently have an open alert."
                  : "Nobody is currently waiting on a response. Alerts appear here the moment a reading crosses a clinical threshold."
                : "Alerts move here once somebody records what happened."
            }
          />
        </Card>
      )}

      <div className="mc-alertlist">
        {rows.map((alert, index) => (
          <AlertRow
            key={alert.id}
            alert={alert}
            index={index}
            open={openId === alert.id}
            onToggle={() => setOpenId(openId === alert.id ? null : alert.id)}
          />
        ))}
      </div>
      {alerts.isSuccess && (
        <Pager
          page={page}
          totalPages={alerts.data.total_pages ?? 1}
          count={alerts.data.count}
          onPage={(next) => {
            setPage(next);
            setOpenId(null);
          }}
          busy={alerts.isFetching}
        />
      )}
    </>
  );
}

function AlertRow({
  alert,
  index,
  open,
  onToggle,
}: {
  alert: Alert;
  index: number;
  open: boolean;
  onToggle: () => void;
}) {
  const next = until(alert.next_escalation_at);
  // The rows fade in and the trail opens with a height animation; both are
  // instant for anyone who has asked the system for reduced motion.
  const reduceMotion = usePrefersReducedMotion();

  return (
    <motion.div
      className={`mc-alertrow is-${alert.level} shadow-[var(--shadow-card)] transition-shadow duration-200 hover:shadow-[var(--shadow-hover)]`}
      // portal.css draws the severity stripe for high (and the older
      // critical/moderate/stable names) only; medium and low get theirs here
      // so every row carries its level down the leading edge.
      style={
        STRIPE[alert.level]
          ? { borderLeftColor: STRIPE[alert.level] }
          : undefined
      }
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { duration: 0.22, delay: Math.min(index, 8) * 0.035 }
      }
    >
      <button
        type="button"
        className="mc-alertrow-head transition-colors duration-150"
        onClick={onToggle}
        aria-expanded={open}
      >
        <div className="mc-alertrow-main">
          <div className="mc-alertrow-top">
            <span className="mc-alertrow-name">{alert.patient_name}</span>
            <RiskBadge level={alert.level} />
            {/* Status carries a word as well as a colour — colour alone is not
                a label a colour-blind clinician can read. */}
            <span className="mc-badge mc-badge-neutral">
              {alert.status_display}
            </span>
            {alert.ambulance_suggested && (
              <span className="mc-badge mc-badge-high">
                Ambulance may be needed
              </span>
            )}
          </div>
          <div className="mc-alertrow-reasons">
            {alert.reasons.slice(0, 2).map((reason) => (
              <span key={reason}>{reason}</span>
            ))}
          </div>
        </div>

        <div className="mc-alertrow-meta">
          <span>{formatGestationalAge(alert.gestational_age)}</span>
          <span>
            {/* Where the alert has climbed to, in words. "Tier 2" means
                nothing to somebody who has not read the policy. */}
            With the {alert.tier_label.toLowerCase()}
          </span>
          {alert.provider_name ? (
            <span>{alert.provider_name}</span>
          ) : (
            <span className="mc-queue-unassigned">
              <UserX size={12} strokeWidth={2.2} aria-hidden />
              No clinician
            </span>
          )}
          {next ? (
            <span
              className={
                next.overdue
                  ? "is-stale font-semibold text-[var(--c-critical-text)]"
                  : "mc-alertrow-next"
              }
            >
              Escalates {next.text}
            </span>
          ) : (
            <span>Raised {since(alert.raised_at)}</span>
          )}
        </div>

        <ChevronDown
          size={16}
          strokeWidth={2}
          aria-hidden
          className={`mc-alertrow-chev${open ? " is-open" : ""}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.2 }}
            style={{ overflow: "hidden" }}
          >
            <AlertTrail alert={alert} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** The record of who was told and when. Fetched only when a row is opened. */
function AlertTrail({ alert }: { alert: Alert }) {
  const { isClinician } = usePortal();
  const detail = useAlert(alert.id);
  const acknowledge = useAcknowledgeAlert();
  const resolve = useResolveAlert();

  const events: AlertEvent[] = detail.data?.events ?? [];
  const busy = acknowledge.isPending || resolve.isPending;
  const failed = acknowledge.error ?? resolve.error;

  return (
    <div className="mc-trail-wrap">
      {detail.isPending && (
        <div className="mc-hint" style={{ marginTop: 14 }}>
          Loading history…
        </div>
      )}
      {detail.isError && (
        <div className="mc-alert mc-alert-error" role="alert">
          This alert&apos;s history could not be loaded. Refresh to try again.
        </div>
      )}

      {detail.isSuccess && (
        <ol className="mc-trail">
          {events.map((event) => (
            <li key={event.id} className="mc-trail-item">
              <span className="mc-trail-dot" aria-hidden />
              <div>
                <div className="mc-trail-what">
                  {event.kind_display}
                  {event.tier_label && ` — ${event.tier_label.toLowerCase()}`}
                </div>
                <div className="mc-trail-detail">{event.detail}</div>
                <div className="mc-trail-when">
                  {new Date(event.created_at).toLocaleString()}
                  {event.actor_name && ` · ${event.actor_name}`}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {failed && (
        <p className="mc-alert mc-alert-error" style={{ marginBottom: 0 }}>
          {(failed as Error).message}
        </p>
      )}

      {alert.ambulance_suggested && (
        <p className="mc-hint">
          This alert has climbed to the top of the ladder. An ambulance may be
          needed. Nothing is sent unless a person requests it.
        </p>
      )}

      <div className="mc-trail-actions">
        <Link
          href={`/dashboard/patients/${alert.patient_id}`}
          className="mc-btn mc-btn-ghost mc-btn-sm"
        >
          Open patient
        </Link>

        {alert.ambulance_suggested && (
          <RequestAmbulanceButton
            patientId={alert.patient_id}
            name={alert.patient_name}
            alertId={alert.id}
          />
        )}

        {isClinician && alert.status === "open" && (
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            disabled={busy}
            onClick={() => acknowledge.mutate(alert.id)}
          >
            <Check size={14} strokeWidth={2.2} aria-hidden />
            {acknowledge.isPending ? "Acknowledging…" : "Acknowledge"}
          </button>
        )}

        {isClinician && alert.status !== "resolved" && (
          <>
            <button
              type="button"
              className="mc-btn mc-btn-ghost mc-btn-sm"
              disabled={busy}
              onClick={() =>
                resolve.mutate({ alertId: alert.id, resolution: "recovered" })
              }
            >
              Resolve — recovered
            </button>
            <button
              type="button"
              className="mc-btn mc-btn-ghost mc-btn-sm"
              disabled={busy}
              onClick={() =>
                resolve.mutate({ alertId: alert.id, resolution: "handled" })
              }
            >
              Resolve — handled
            </button>
            {/* No "pregnancy ended" here: the API refuses it from a clinician
                (an episode ends through the discharge, which itself refuses
                while an alert is live), so the button only ever failed. */}
          </>
        )}
      </div>

      {isClinician && alert.status === "open" && (
        <p className="mc-hint">
          Acknowledging stops the escalation ladder — it records that somebody
          has taken responsibility, not that the patient is well.
        </p>
      )}

      {!isClinician && alert.status !== "resolved" && (
        /* Not a permission notice for its own sake. Somebody has to answer
           this, and the useful thing to tell an administrator is who — and
           that an unanswered alert is a fact about cover, not clutter. */
        <p className="mc-hint">
          Answering an alert is a clinical act, so it is left to the
          {alert.provider_name
            ? ` clinician assigned to this patient, ${alert.provider_name}.`
            : " clinical team — nobody is assigned to this patient."}{" "}
          Alerts nobody answers keep climbing, and stay here.
        </p>
      )}
    </div>
  );
}
