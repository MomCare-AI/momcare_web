"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BellRing, X } from "lucide-react";

import {
  pickAlerts,
  type AlertPick,
  type AlertView,
} from "@/features/alerts/alertCharts";
import { AlertCharts } from "@/features/alerts/components/AlertCharts";
import { AlertRow } from "@/features/alerts/components/AlertRow";
import { showRow } from "@/features/daily-work/parts";
import { useAlerts } from "@/features/alerts/hooks/useAlerts";
import { riskLabel } from "@/features/monitoring/types";
import { Pager } from "@/features/platform-admin/components/Pager";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { usePortal } from "../portal";
import { usePageTitle } from "@/hooks/usePageTitle";
import s from "./alerts.module.css";

/**
 * Every alert this hospital has raised, and what happened to each.
 *
 * The bell shows what is unanswered right now. This page also answers the
 * other question — what did the system do, who was told, and when — which is
 * the one asked after the fact, and which the append-only event trail is kept
 * to answer.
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

/** What each level asks for, over its group in the list. */
const LEVEL_WORDS: Record<string, string> = {
  High: "Answer these first",
  Medium: "Look at these today",
  Low: "For information",
};

const NOTHING_PICKED: AlertPick = { level: null, bar: null };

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
  const [view, setView] = useState<AlertView>("age");
  const [pick, setPick] = useState<AlertPick>(NOTHING_PICKED);

  const alerts = useAlerts(tab, assignedToMe, page);
  const rows = alerts.data?.results ?? [];
  const shown = pickAlerts(rows, view, pick);
  const unanswered = alerts.data?.unacknowledged ?? 0;
  const picked = pick.level !== null || pick.bar !== null;

  return (
    <>
      {alerts.isSuccess && rows.length > 0 && (
        <AlertCharts
          alerts={rows}
          total={alerts.data.count ?? rows.length}
          unanswered={unanswered}
          resolved={tab === "resolved"}
          view={view}
          onView={(next) => {
            setView(next);
            setPick((p) => ({ ...p, bar: null }));
          }}
          pick={pick}
          onPick={setPick}
          onOpen={(id) => {
            setOpenId(id);
            requestAnimationFrame(() => showRow(`alert-${id}`));
          }}
        />
      )}

      <section className={s.list} aria-label="Alerts">
        <div className={s.head}>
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
                    setPick(NOTHING_PICKED);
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
          {picked && (
            <button
              type="button"
              className="mc-picked"
              onClick={() => setPick(NOTHING_PICKED)}
            >
              Showing {shown.length} of {rows.length}
              <X size={16} strokeWidth={1.9} aria-hidden />
              <span className="sr-only">Show every alert</span>
            </button>
          )}
          <p className={s.said}>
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
        </div>

        {alerts.isPending && (
          <div className="mc-alertlist" style={{ gap: 0 }}>
            <RowSkeleton count={5} variant="plain" />
          </div>
        )}

        {alerts.isError && (
          /* An error must never render as an empty list. "No alerts" and "we
             could not find out" are opposite messages to a clinician. */
          <EmptyState
            title="Alerts unavailable"
            text="This is not a statement that nothing is wrong. The list could not be loaded. Refresh to try again."
          />
        )}

        {alerts.isSuccess && rows.length === 0 && (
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
        )}

        {shown.map((alert, index) => {
          const level = riskLabel(alert.level);
          const first =
            index === 0 || riskLabel(shown[index - 1].level) !== level;
          return (
            <div key={alert.id} id={`alert-${alert.id}`}>
              {first && (
                <h2 className={s.group} data-level={level.toLowerCase()}>
                  <span className={s.groupDot} aria-hidden />
                  {level} risk
                  <span className={s.groupNote}>
                    {tab === "live" && LEVEL_WORDS[level]}
                  </span>
                </h2>
              )}
              <AlertRow
                alert={alert}
                index={index}
                isClinician={isClinician}
                open={openId === alert.id}
                onToggle={() =>
                  setOpenId(openId === alert.id ? null : alert.id)
                }
              />
            </div>
          );
        })}

        {alerts.isSuccess && (alerts.data.total_pages ?? 1) > 1 && (
          <div className={s.pages}>
            <Pager
              page={page}
              totalPages={alerts.data.total_pages ?? 1}
              count={alerts.data.count}
              onPage={(next) => {
                setPage(next);
                setOpenId(null);
                setPick(NOTHING_PICKED);
              }}
              busy={alerts.isFetching}
            />
          </div>
        )}
      </section>
    </>
  );
}
