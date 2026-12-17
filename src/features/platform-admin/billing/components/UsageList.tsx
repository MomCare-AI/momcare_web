"use client";

import { useState } from "react";
import Link from "next/link";

import { BillingTabs } from "@/features/platform-admin/billing/components/BillingTabs";
import { useUsage } from "@/features/platform-admin/billing/hooks";
import type { UsageRow } from "@/features/platform-admin/billing/types";
import {
  SUBSCRIPTION_STATUS,
  count,
  monthLabel,
  thisMonth,
} from "@/features/platform-admin/billing/words";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

function Counters({ row }: { row: UsageRow }) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
      {row.against_plan.map((a) => (
        <span
          key={a.metric}
          className={
            a.over_limit
              ? "mc-badge mc-badge-medium"
              : "mc-badge mc-badge-neutral"
          }
          title={
            a.over_limit
              ? "Over the plan's included amount. Shown, never blocked."
              : undefined
          }
        >
          {a.label}: {count(a.used, a.metric === "storage_mb" ? 2 : 0)}
          {a.included !== null ? ` of ${count(a.included)}` : ""} {a.unit}
          {a.over_limit ? " (over)" : ""}
        </span>
      ))}
    </div>
  );
}

/** One month's usage for every hospital, drawn straight from the records. */
export function UsageList() {
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, isFetching } = useUsage(month, page);

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Billing</h1>
          <p className="mc-sub">
            What each hospital used in a month, beside what its plan includes.
            The figures are counted from the records, never stored until an
            invoice is issued, and a hospital over its plan is shown, never
            blocked.
          </p>
        </div>
      </div>
      <BillingTabs />

      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "flex-end",
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <label className="mc-label" htmlFor="usage-month">
            Month
          </label>
          <input
            id="usage-month"
            type="month"
            className="mc-input"
            max={thisMonth()}
            value={month || data?.month || ""}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {data && (
          <span className="mc-hint" style={{ margin: 0 }}>
            {monthLabel(data.month)} (UTC calendar month). Stored files and
            staff accounts are counted now, not for the month.
          </span>
        )}
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the usage"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No hospitals"
              text="Only approved or suspended hospitals have usage."
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((r) => (
              <div
                key={r.organization_id}
                className="mc-row"
                style={{ alignItems: "flex-start" }}
              >
                <div className="mc-row-main">
                  <div
                    className="mc-row-title"
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <Link
                      href={`/platform/billing/hospitals/${r.organization_id}`}
                      className="mc-link"
                    >
                      {r.organization_name}
                    </Link>
                    {r.plan ? (
                      <span className="mc-hint" style={{ margin: 0 }}>
                        {r.plan}
                      </span>
                    ) : (
                      <span className="mc-badge mc-badge-neutral">
                        No subscription
                      </span>
                    )}
                    {r.subscription_status && (
                      <span
                        className={
                          SUBSCRIPTION_STATUS[r.subscription_status].badge
                        }
                      >
                        {SUBSCRIPTION_STATUS[r.subscription_status].label}
                      </span>
                    )}
                    {r.status === "suspended" && (
                      <span className="mc-badge mc-badge-high">Suspended</span>
                    )}
                  </div>
                  <Counters row={r} />
                  <div className="mc-row-meta" style={{ marginTop: 6 }}>
                    {r.counters.ai_cost_usd
                      ? `AI cost reported by the provider: US$ ${r.counters.ai_cost_usd}${
                          r.counters.ai_calls_without_cost
                            ? ` (${count(r.counters.ai_calls_without_cost)} calls reported none)`
                            : ""
                        }`
                      : r.counters.ai_calls > 0
                        ? "The provider reported no AI cost."
                        : "No AI calls."}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isFetching}
        />
      )}
    </>
  );
}
