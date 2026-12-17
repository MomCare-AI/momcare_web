"use client";

import Link from "next/link";

import { OrgRowItem } from "@/features/platform-admin/components/OrgRowItem";
import { ActivityRow } from "@/features/platform-admin/components/ActivityRow";
import { useOverview } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const monthName = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
};

export default function PlatformOverviewPage() {
  const { data, isPending, isError, error } = useOverview();

  const stats = [
    { label: "Hospitals approved", value: data?.hospitals.approved },
    { label: "NGOs verified", value: data?.ngos.verified },
    {
      label: "Applications waiting",
      value: data
        ? data.pending_applications + data.pending_ngo_applications
        : undefined,
      href: "/platform/applications?status=pending",
    },
    {
      label: "Deactivation requests",
      value: data?.pending_deactivation_requests,
      href: "/platform/deactivation-requests",
    },
    { label: "Active patients", value: data?.activity.active_patients },
    { label: "Readings today", value: data?.activity.readings_today },
    { label: "Alerts today", value: data?.activity.alerts_today },
    { label: "Open alerts", value: data?.activity.open_alerts },
    { label: "Active accounts", value: data?.accounts.active },
  ];

  const peak = Math.max(
    1,
    ...(data?.growth.map((g) => g.hospitals_registered) ?? [1])
  );

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Platform overview</h1>
          <p className="mc-sub">
            Hospitals and NGOs on MomCare, and what is waiting for a decision.
            Figures are counts only; no patient information is shown here.
          </p>
        </div>
      </div>

      {isError && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginBottom: 18 }}
        >
          {error?.message ?? "The overview could not be loaded."}
        </div>
      )}

      <div className="mc-kpis mc-kpis-compact">
        {stats.map((s) => {
          const body = (
            <>
              <div className="mc-kpi-label">{s.label}</div>
              {s.value === undefined ? (
                <Skeleton className="mt-1 h-7 w-12" aria-hidden />
              ) : (
                <div className="mc-kpi-value">{s.value}</div>
              )}
            </>
          );
          return s.href ? (
            <Link
              key={s.label}
              href={s.href}
              className="mc-kpi"
              style={{ textDecoration: "none", color: "inherit" }}
            >
              {body}
            </Link>
          ) : (
            <div key={s.label} className="mc-kpi">
              {body}
            </div>
          );
        })}
      </div>
      {data && (
        <p className="mc-hint" style={{ margin: "-10px 0 22px" }}>
          &ldquo;Today&rdquo; means the {data.day_boundary} day.
        </p>
      )}

      <Card style={{ marginBottom: 18 }}>
        <CardHeader>
          <div className="mc-card-title">Recent applications</div>
          <Link href="/platform/applications" className="mc-link">
            View all
          </Link>
        </CardHeader>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          </CardBody>
        ) : data && data.recent_applications.length > 0 ? (
          <div className="mc-rows">
            {data.recent_applications.map((r) => (
              <OrgRowItem key={r.key} row={r} />
            ))}
          </div>
        ) : (
          <CardBody>
            <EmptyState
              title="No applications yet"
              text="Hospitals and NGOs that apply will be listed here."
            />
          </CardBody>
        )}
      </Card>

      {data && (
        <Card style={{ marginBottom: 18 }}>
          <CardHeader>
            <div className="mc-card-title">
              Hospitals registered, last 12 months
            </div>
          </CardHeader>
          <CardBody>
            <div style={{ display: "grid", gap: 8 }}>
              {data.growth.map((g) => (
                <div
                  key={g.month}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "56px minmax(0, 1fr) 132px",
                    alignItems: "center",
                    gap: 10,
                    fontSize: 13,
                  }}
                >
                  <span className="tabular-nums text-[var(--c-body)]">
                    {monthName(g.month)}
                  </span>
                  <span
                    aria-hidden
                    style={{
                      display: "block",
                      height: 8,
                      borderRadius: 999,
                      background: "var(--c-border-soft)",
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        height: "100%",
                        width: `${(g.hospitals_registered / peak) * 100}%`,
                        minWidth: g.hospitals_registered ? 4 : 0,
                        background: "var(--c-teal)",
                        borderRadius: 999,
                      }}
                    />
                  </span>
                  <span className="mc-hint tabular-nums" style={{ margin: 0 }}>
                    {g.hospitals_registered} registered · {g.now_approved}{" "}
                    approved
                  </span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="mc-card-title">Recent activity</div>
          <Link href="/platform/activity" className="mc-link">
            View all
          </Link>
        </CardHeader>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={2} variant="plain" />
            </div>
          </CardBody>
        ) : data && data.recent_activity.length > 0 ? (
          <div className="mc-rows">
            {data.recent_activity.map((e) => (
              <ActivityRow key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <CardBody>
            <EmptyState
              title="No activity yet"
              text="Approvals, rejections and suspensions will appear here."
            />
          </CardBody>
        )}
      </Card>
    </>
  );
}
