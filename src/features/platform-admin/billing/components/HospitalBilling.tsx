"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  FilePlus2,
  HeartPulse,
  ReceiptText,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import { DraftInvoiceModal } from "@/features/platform-admin/billing/components/DraftInvoiceModal";
import { SubscriptionForm } from "@/features/platform-admin/billing/components/SubscriptionForm";
import {
  useHospitalBilling,
  useInvoices,
} from "@/features/platform-admin/billing/hooks";
import {
  hasSubscription,
  type AgainstPlan,
} from "@/features/platform-admin/billing/types";
import {
  SUBSCRIPTION_STATUS,
  count,
  monthLabel,
  money,
} from "@/features/platform-admin/billing/words";
import { PlatformApiError } from "@/features/platform-admin/api";
import { BackTo } from "@/features/platform-admin/components/BackTo";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDate } from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { useFeatureCatalogue } from "@/features/platform-admin/switches/hooks";
import { Lead } from "@/features/platform-admin/ui/Lead";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  Facts,
  LoadError,
  NoChart,
  Nothing,
  Panel,
  Row,
  RowsWait,
  Stack,
} from "@/features/platform-admin/ui/parts";
import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";

import { shareOfPlan } from "../charts";
import { InvoiceTable } from "./InvoiceTable";

/** Feature keys as the labels the catalogue gives them, or "none". */
function useFeatureText() {
  const catalogue = useFeatureCatalogue();
  return (keys: string[], none: string) =>
    keys.length === 0
      ? none
      : keys
          .map(
            (k) => catalogue.data?.results.find((f) => f.key === k)?.label ?? k
          )
          .join(", ");
}

function Invoices({ id, name }: { id: string; name: string }) {
  const [drafting, setDrafting] = useState(false);
  // Every page (review batch 46): past 25 invoices the older ones silently
  // fell off this card, which read as the whole list.
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useInvoices({
      organization: id,
      status: "",
      month: "",
      page,
    });
  return (
    <Panel
      title="Invoices"
      count={data?.count}
      tools={
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={() => setDrafting(true)}
        >
          <FilePlus2 size={16} strokeWidth={1.9} aria-hidden />
          Draft an invoice
        </button>
      }
      flush
    >
      {isPending ? (
        <RowsWait count={2} />
      ) : isError ? (
        <LoadError
          title="The invoices could not be loaded"
          message={error?.message}
          onRetry={() => void refetch()}
        />
      ) : data.results.length === 0 ? (
        <Nothing
          Icon={ReceiptText}
          title="No invoices yet"
          text="Draft one once a month has ended."
        />
      ) : (
        <>
          <InvoiceTable
            rows={data.results}
            ofOneHospital
            busy={isPlaceholderData}
          />
          <div style={{ padding: "0 24px 20px" }}>
            <Pager
              page={page}
              totalPages={data.total_pages}
              count={data.count}
              onPage={setPage}
              busy={isPlaceholderData}
            />
          </div>
        </>
      )}
      {drafting && (
        <DraftInvoiceModal
          initialHospital={{ id, name }}
          onClose={() => setDrafting(false)}
        />
      )}
    </Panel>
  );
}

/** Every counter beside what the plan includes, and the share of it used. */
function Usage({ month, against }: { month: string; against: AgainstPlan[] }) {
  const bars = shareOfPlan(against);
  return (
    <Panel
      title={`Usage in ${monthLabel(month)}`}
      sub="Beside the plan's included amounts. Over the amount is shown, never blocked."
    >
      {bars.length === 0 ? (
        <NoChart>The plan sets no limit, so there is no share to draw.</NoChart>
      ) : (
        <AxisBars
          label="Share of the plan's amount used"
          yLabel="% of what the plan includes"
          height={190}
          series={[
            { key: "within", label: "Within the plan", tone: "main" },
            { key: "over", label: "Over it", tone: "ink" },
          ]}
          bars={bars}
        />
      )}
      <ul
        className={lines.lines}
        aria-label="Each counter"
        style={{ margin: "18px -24px -6px" }}
      >
        {against.map((a) => (
          <li key={a.metric}>
            <div className={lines.text}>
              <p className={lines.name}>
                {a.label}
                {a.over_limit && (
                  <span className="mc-badge mc-badge-medium">
                    Over the included amount
                  </span>
                )}
              </p>
              <p className={lines.about}>
                {a.included !== null
                  ? `${count(a.included)} included`
                  : "No limit set"}
                {a.snapshot ? " · counted now, not for the month" : ""}
              </p>
            </div>
            <b className="mc-kpi-number" style={{ fontWeight: 600 }}>
              {count(a.used, a.metric === "storage_mb" ? 2 : 0)} {a.unit}
            </b>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** One hospital's plan, this month's usage beside it, how its switches compare with the plan, and its invoices. */
export function HospitalBilling({ id }: { id: string }) {
  const { data, isPending, isError, error, refetch } = useHospitalBilling(id);
  const featureText = useFeatureText();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);
  const back = <BackTo label="Usage" href="/platform/billing/usage" />;

  if (isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader kind="report" label="Loading this hospital's billing" />
        </Panel>
      </>
    );
  }
  if (isError || !data) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={Building2}
              title="Hospital not found"
              text="Check the link, or choose a hospital from the usage list."
            />
          ) : (
            <LoadError
              title="Could not load this hospital's billing"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
      </>
    );
  }

  const sub = hasSubscription(data) ? data : null;
  const plan = sub?.plan;
  return (
    <>
      {back}
      <Lead
        Icon={Building2}
        tone="main"
        title={data.organization_name}
        sub={
          plan
            ? `${plan.name} · ${money(plan.monthly_price, plan.currency)} a month`
            : "No plan yet"
        }
        badges={
          sub && (
            <span className={SUBSCRIPTION_STATUS[sub.status].badge}>
              {SUBSCRIPTION_STATUS[sub.status].label}
            </span>
          )
        }
        actions={
          <button
            type="button"
            className="mc-btn-dark"
            onClick={() => setEditing(true)}
          >
            <SlidersHorizontal size={17} strokeWidth={1.9} aria-hidden />
            {sub ? "Change the subscription" : "Give a plan"}
          </button>
        }
      >
        <span className="inline-flex items-center gap-2">
          <HeartPulse size={17} strokeWidth={1.9} aria-hidden />
          Billing never limits care. A plan, a status or an unpaid invoice
          changes nothing the hospital can do.
        </span>
      </Lead>

      <DecisionNotice message={notice} onClose={clear} />

      <Row>
        {data.usage ? (
          <Usage month={data.usage.month} against={data.usage.against_plan} />
        ) : (
          <Panel title="Usage">
            <NoChart>No usage was sent for this hospital.</NoChart>
          </Panel>
        )}
        <Stack>
          <Panel title="Subscription">
            {sub && plan ? (
              <Facts
                columns={1}
                items={[
                  { label: "Plan", value: `${plan.name} (${plan.code})` },
                  {
                    label: "Price",
                    value: `${money(plan.monthly_price, plan.currency)} a month`,
                  },
                  { label: "Status", value: sub.status_label },
                  ...(sub.trial_ends_on
                    ? [
                        {
                          label: "Trial ends",
                          value: fmtDate(sub.trial_ends_on),
                        },
                      ]
                    : []),
                  ...(sub.current_period_start
                    ? [
                        {
                          label: "Current period",
                          value: `${fmtDate(sub.current_period_start)} to ${fmtDate(sub.current_period_end)}`,
                        },
                      ]
                    : []),
                  { label: "Billing email", value: sub.billing_email || "—" },
                  ...(sub.notes
                    ? [{ label: "Notes (console only)", value: sub.notes }]
                    : []),
                ]}
              />
            ) : (
              <Nothing
                Icon={Users}
                title="No subscription yet"
                text="Give this hospital a plan so it can be invoiced. It can use the platform either way."
              />
            )}
          </Panel>
          {sub && (
            <Panel
              title="Features and the plan"
              sub={
                <>
                  The plan&rsquo;s features are a record. Switches are changed
                  one hospital at a time on the{" "}
                  <Link
                    href={`/platform/features?hospital=${id}`}
                    className="mc-link"
                  >
                    Features page
                  </Link>
                  .
                </>
              }
            >
              <Facts
                columns={1}
                items={[
                  {
                    label: "Sold with the plan",
                    value: featureText(sub.features.in_plan, "None listed"),
                  },
                  {
                    label: "In the plan but switched off",
                    value: featureText(
                      sub.features.in_plan_but_switched_off,
                      "None"
                    ),
                  },
                  {
                    label: "Switched on outside the plan",
                    value: featureText(
                      sub.features.switched_on_outside_plan,
                      "None"
                    ),
                  },
                ]}
              />
            </Panel>
          )}
        </Stack>
      </Row>

      <Invoices id={id} name={data.organization_name} />

      {editing && (
        <SubscriptionForm
          billing={data}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            show("Subscription saved.");
          }}
        />
      )}
    </>
  );
}
