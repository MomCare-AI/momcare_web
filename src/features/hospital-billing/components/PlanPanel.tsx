"use client";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { formatDay } from "@/shared/lib/zoned";

import { useMyBilling } from "../hooks";
import { hasPlan, type MonthUsage } from "../types";
import {
  COUNTER_LABEL,
  SOURCE_LABEL,
  SUBSCRIPTION_STATUS,
  count,
  monthLabel,
  money,
  periodText,
  usedText,
} from "../words";

function Usage({ usage }: { usage: MonthUsage }) {
  const c = usage.counters;
  const sources = Object.entries(c.readings_by_source ?? {}).filter(
    ([, n]) => n > 0
  );
  return (
    <Card style={{ marginTop: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Usage in {monthLabel(usage.month)}</h2>
          <p className="mc-card-sub">
            Shown beside what the plan includes. Going over an amount is never
            blocked: billing never limits clinical care.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <div className="mc-rows">
          {usage.against_plan.map((row) => (
            <div key={row.metric} className="mc-row" aria-label={row.label}>
              <div className="mc-main">
                <div className="mc-title">
                  {row.label}
                  {row.over_limit && (
                    <>
                      {" "}
                      <span className="mc-badge mc-badge-medium">
                        Over the included amount
                      </span>
                    </>
                  )}
                </div>
                <div className="mc-meta">{usedText(row)}</div>
                {row.snapshot && (
                  <div className="mc-hint">
                    Counted today, not over the month.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mc-grid-even" style={{ marginTop: 14 }}>
          {sources.length > 0 && (
            <Pair
              label={`${COUNTER_LABEL.readings}, by source`}
              value={sources
                .map(
                  ([k, n]) =>
                    `${count(n)} ${SOURCE_LABEL[k]?.toLowerCase() ?? k}`
                )
                .join(", ")}
            />
          )}
          <Pair
            label="AI cost reported by the provider"
            value={
              c.ai_cost_usd
                ? `US$ ${c.ai_cost_usd}${c.ai_calls_without_cost ? ` (${count(c.ai_calls_without_cost)} calls reported no cost)` : ""}`
                : "None reported"
            }
          />
        </div>
        <p className="mc-hint" style={{ marginTop: 10 }}>
          The AI cost is for information. It is in another currency and is never
          added to an invoice.
        </p>
      </CardBody>
    </Card>
  );
}

/** The hospital's plan, and this month's use of it. Read-only: the MomCare team sets the plan. */
export function PlanPanel() {
  const q = useMyBilling();
  if (q.isPending) return <RowSkeleton count={4} />;
  if (q.isError)
    return (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load the plan."}
      </p>
    );
  const b = q.data;

  return (
    <>
      {hasPlan(b) ? (
        <Card>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">
                {b.plan.name}{" "}
                <span className={SUBSCRIPTION_STATUS[b.status].badge}>
                  {SUBSCRIPTION_STATUS[b.status].label}
                </span>
              </h2>
              {b.plan.description && (
                <p className="mc-card-sub">{b.plan.description}</p>
              )}
            </div>
          </CardHeader>
          <CardBody>
            <div className="mc-grid-even">
              <Pair
                label="Monthly price"
                value={money(b.plan.monthly_price, b.plan.currency)}
              />
              <Pair
                label="Current period"
                value={periodText(b.current_period_start, b.current_period_end)}
              />
              {b.status === "trialing" && (
                <Pair
                  label="Trial ends"
                  value={b.trial_ends_on ? formatDay(b.trial_ends_on) : ""}
                />
              )}
              <Pair label="Invoices are sent to" value={b.billing_email} />
            </div>
            {b.status === "past_due" && (
              <p className="mc-alert mc-alert-notice" style={{ marginTop: 12 }}>
                An invoice is overdue. Nothing in the portal is blocked or
                switched off because of it.
              </p>
            )}
            <p className="mc-hint" style={{ marginTop: 12 }}>
              The MomCare team sets the plan. To change it or the billing email,
              ask through Support.
            </p>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              title="No plan has been set for this hospital"
              text="The MomCare team assigns a plan. Your usage is still shown below, and nothing in the portal is limited."
            />
          </CardBody>
        </Card>
      )}
      {b.usage && <Usage usage={b.usage} />}
    </>
  );
}
