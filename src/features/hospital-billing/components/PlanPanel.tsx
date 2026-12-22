"use client";

import { CreditCard } from "lucide-react";

import {
  Figure,
  Figures,
  NoFigures,
  Panel,
  PanelRow,
} from "@/features/reports/components/Panel";
import { RowBars, type RowBar } from "@/features/reports/components/RowBars";
import type { AgainstPlan } from "@/features/platform-admin/billing/types";
import { ShareRows, type AxisSeries } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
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
  aiCost,
} from "../words";
import s from "./billing.module.css";

const USE: AxisSeries[] = [
  { key: "within", label: "Within what the plan includes", tone: "main" },
  { key: "over", label: "Beyond what the plan includes", tone: "lime" },
];

/** How much of what the plan includes was used, as a share of it; going over is drawn on past 100%. */
function usageRow(row: AgainstPlan): RowBar {
  const share =
    row.included && row.included > 0
      ? Math.round((row.used / row.included) * 100)
      : null;
  return {
    key: row.metric,
    name: row.label,
    label: (
      <span role="group" aria-label={row.label} className={s.counter}>
        <b>{row.label}</b>
        <span>{usedText(row)}</span>
        {row.over_limit && (
          <span className="mc-badge mc-badge-medium">
            Over the included amount
          </span>
        )}
        {row.snapshot && <small>Counted today, not over the month.</small>}
      </span>
    ),
    parts:
      share === null
        ? []
        : [
            { key: "within", value: Math.min(share, 100) },
            { key: "over", value: Math.max(0, share - 100) },
          ],
    value: share === null ? "—" : `${share}%`,
    none: share === null ? "No limit to measure against" : undefined,
  };
}

function Usage({ usage }: { usage: MonthUsage }) {
  const c = usage.counters;
  const sources = Object.entries(c.readings_by_source ?? {}).filter(
    ([, n]) => n > 0
  );
  const rows = usage.against_plan.map(usageRow);
  // With no limit anywhere there is nothing to draw a share of: the counts are shown as they are.
  const limited = usage.against_plan.some(
    (r) => r.included !== null && r.included > 0
  );
  const most = Math.max(
    100,
    ...usage.against_plan.map((r) =>
      r.included ? (r.used / r.included) * 100 : 0
    )
  );
  return (
    <PanelRow>
      <Panel
        title={`Usage in ${monthLabel(usage.month)}`}
        note="Shown beside what the plan includes. Going over an amount is never blocked: billing never limits clinical care."
      >
        {limited ? (
          <RowBars
            label={`Usage in ${monthLabel(usage.month)}`}
            xLabel="Share of the included amount used"
            rows={rows}
            series={USE}
            max={Math.ceil(most / 25) * 25}
            format={(v) => `${v}%`}
          />
        ) : (
          <div className={s.counters}>
            {usage.against_plan.map((row) => (
              <div key={row.metric} role="group" aria-label={row.label}>
                <span>{row.label}</span>
                <b>{usedText(row)}</b>
                {row.over_limit && (
                  <span className="mc-badge mc-badge-medium">
                    Over the included amount
                  </span>
                )}
                {row.snapshot && (
                  <small>Counted today, not over the month.</small>
                )}
              </div>
            ))}
          </div>
        )}
      </Panel>
      <Panel title={`${COUNTER_LABEL.readings}, by source`} level={3}>
        {sources.length > 0 ? (
          <>
            <ShareRows
              label={`${COUNTER_LABEL.readings}, by source`}
              slices={sources.map(([k, n], i) => ({
                key: k,
                label: SOURCE_LABEL[k] ?? k,
                value: n,
                tone: (["main", "lime", "ink", "soft"] as const)[i % 4],
              }))}
            />
            <p className={s.sources}>
              {sources
                .map(
                  ([k, n]) =>
                    `${count(n)} ${SOURCE_LABEL[k]?.toLowerCase() ?? k}`
                )
                .join(", ")}
            </p>
          </>
        ) : (
          <NoFigures>No readings received this month.</NoFigures>
        )}
        <div style={{ marginTop: "auto", paddingTop: 20 }}>
          <Figures plain>
            <Figure
              label="AI cost reported by the provider"
              value={c.ai_cost_usd ? aiCost(c.ai_cost_usd) : "None reported"}
              note={
                c.ai_cost_usd && c.ai_calls_without_cost
                  ? `${count(c.ai_calls_without_cost)} calls reported no cost`
                  : undefined
              }
            />
          </Figures>
          <p className="mc-hint" style={{ margin: 0 }}>
            The AI cost is for information. It is in another currency and is
            never added to an invoice.
          </p>
        </div>
      </Panel>
    </PanelRow>
  );
}

/** The hospital's plan, and this month's use of it. Read-only: the MomCare team sets the plan. */
export function PlanPanel() {
  const q = useMyBilling();
  if (q.isPending) return <Loader kind="report" label="Loading the plan" />;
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
        <section className={s.plan} aria-label="Your plan">
          <span className="mc-dot" data-tone="lime" aria-hidden>
            <CreditCard size={24} strokeWidth={1.9} />
          </span>
          <div className={s.planName}>
            <h2>
              {b.plan.name}{" "}
              <span className={SUBSCRIPTION_STATUS[b.status].badge}>
                {SUBSCRIPTION_STATUS[b.status].label}
              </span>
            </h2>
            {b.plan.description && <p>{b.plan.description}</p>}
          </div>
          <dl className={s.planFacts}>
            <div>
              <dt>Monthly price</dt>
              <dd className={s.price}>
                {money(b.plan.monthly_price, b.plan.currency)}
              </dd>
            </div>
            <div>
              <dt>Current period</dt>
              <dd>
                {periodText(b.current_period_start, b.current_period_end)}
              </dd>
            </div>
            {b.status === "trialing" && (
              <div>
                <dt>Trial ends</dt>
                <dd>{b.trial_ends_on ? formatDay(b.trial_ends_on) : "—"}</dd>
              </div>
            )}
            <div>
              <dt>Invoices are sent to</dt>
              <dd>{b.billing_email || "—"}</dd>
            </div>
          </dl>
          {b.status === "past_due" && (
            <p className="mc-alert mc-alert-notice">
              An invoice is overdue. Nothing in the portal is blocked or
              switched off because of it.
            </p>
          )}
          <p className={s.planNote}>
            The MomCare team sets the plan. To change it or the billing email,
            ask through Support.
          </p>
        </section>
      ) : (
        <section className={s.plan} aria-label="Your plan">
          <span className="mc-dot" data-tone="lime" aria-hidden>
            <CreditCard size={24} strokeWidth={1.9} />
          </span>
          <div className={s.planName}>
            <h2>No plan has been set for this hospital</h2>
            <p>
              The MomCare team assigns a plan. Your usage is still shown below,
              and nothing in the portal is limited.
            </p>
          </div>
        </section>
      )}
      {b.usage && <Usage usage={b.usage} />}
    </>
  );
}
