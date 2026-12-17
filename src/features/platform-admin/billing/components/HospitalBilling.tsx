"use client";

import { useState } from "react";
import Link from "next/link";

import { DraftInvoiceModal } from "@/features/platform-admin/billing/components/DraftInvoiceModal";
import { SubscriptionForm } from "@/features/platform-admin/billing/components/SubscriptionForm";
import {
  useHospitalBilling,
  useInvoices,
} from "@/features/platform-admin/billing/hooks";
import { hasSubscription } from "@/features/platform-admin/billing/types";
import {
  INVOICE_STATUS,
  SUBSCRIPTION_STATUS,
  count,
  monthLabel,
  money,
} from "@/features/platform-admin/billing/words";
import { PlatformApiError } from "@/features/platform-admin/api";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { fmtDate } from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { useFeatureCatalogue } from "@/features/platform-admin/switches/hooks";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
  const { data, isPending, isError, error, isPlaceholderData } = useInvoices({
    organization: id,
    status: "",
    month: "",
    page,
  });
  return (
    <Card style={{ marginTop: 18 }}>
      <CardHeader>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            gap: 12,
            width: "100%",
            alignItems: "center",
          }}
        >
          <h2 className="mc-card-title">Invoices</h2>
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setDrafting(true)}
          >
            Draft an invoice
          </button>
        </div>
      </CardHeader>
      {isPending ? (
        <CardBody>
          <div className="mc-rows">
            <RowSkeleton count={2} variant="plain" />
          </div>
        </CardBody>
      ) : isError ? (
        <CardBody>
          <div className="mc-alert mc-alert-error" role="alert">
            {error?.message ?? "The invoices could not be loaded."}
          </div>
        </CardBody>
      ) : data.results.length === 0 ? (
        <CardBody>
          <EmptyState
            title="No invoices yet"
            text="Draft one once a month has ended."
          />
        </CardBody>
      ) : (
        <div className="mc-rows">
          {data.results.map((inv) => (
            <Link
              key={inv.id}
              href={`/platform/billing/invoices/${inv.id}`}
              className="mc-row mc-row-link"
              aria-label={`${inv.number ?? "Draft"} ${monthLabel(inv.period)}`}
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
                  {monthLabel(inv.period)}
                  <span className={INVOICE_STATUS[inv.status].badge}>
                    {INVOICE_STATUS[inv.status].label}
                  </span>
                </div>
                <div className="mc-row-meta">
                  {inv.number ?? "No number until it is issued"}
                </div>
              </div>
              <strong>
                {inv.status === "draft"
                  ? ""
                  : money(inv.subtotal, inv.currency)}
              </strong>
            </Link>
          ))}
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
            busy={isPlaceholderData}
          />
        </div>
      )}
      {drafting && (
        <DraftInvoiceModal
          initialHospital={{ id, name }}
          onClose={() => setDrafting(false)}
        />
      )}
    </Card>
  );
}

/** One hospital's plan, this month's usage beside it, how its switches compare with the plan, and its invoices. */
export function HospitalBilling({ id }: { id: string }) {
  const { data, isPending, isError, error } = useHospitalBilling(id);
  const featureText = useFeatureText();
  const { notice, show, clear } = useDecisionNotice();
  const [editing, setEditing] = useState(false);

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !data) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        <Link href="/platform/billing/usage" className="mc-link">
          Usage
        </Link>
        <EmptyState
          title={
            notFound
              ? "Hospital not found"
              : "Could not load this hospital's billing"
          }
          text={
            notFound
              ? "Check the link, or choose a hospital from the usage list."
              : (error?.message ?? "Try again in a moment.")
          }
        />
      </>
    );
  }

  const sub = hasSubscription(data) ? data : null;
  const plan = sub?.plan;
  return (
    <>
      <Link href="/platform/billing/usage" className="mc-link">
        Usage
      </Link>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          margin: "10px 0 14px",
        }}
      >
        <div>
          <h1 className="mc-h1" style={{ marginBottom: 6 }}>
            {data.organization_name}
          </h1>
          {sub && (
            <span className={SUBSCRIPTION_STATUS[sub.status].badge}>
              {SUBSCRIPTION_STATUS[sub.status].label}
            </span>
          )}
        </div>
        <button
          type="button"
          className="mc-btn"
          onClick={() => setEditing(true)}
        >
          {sub ? "Change the subscription" : "Give a plan"}
        </button>
      </div>

      <DecisionNotice message={notice} onClose={clear} />

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Subscription</h2>
            <p className="mc-card-sub">
              Billing never limits care. A plan, a status or an unpaid invoice
              changes nothing the hospital can do.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {sub && plan ? (
            <div className="mc-pairs">
              <Pair label="Plan" value={`${plan.name} (${plan.code})`} />
              <Pair
                label="Price"
                value={`${money(plan.monthly_price, plan.currency)} a month`}
              />
              <Pair label="Status" value={sub.status_label} />
              {sub.trial_ends_on && (
                <Pair label="Trial ends" value={fmtDate(sub.trial_ends_on)} />
              )}
              {sub.current_period_start && (
                <Pair
                  label="Current period"
                  value={`${fmtDate(sub.current_period_start)} to ${fmtDate(sub.current_period_end)}`}
                />
              )}
              <Pair label="Billing email" value={sub.billing_email || "—"} />
              {sub.notes && (
                <Pair label="Notes (console only)" value={sub.notes} />
              )}
            </div>
          ) : (
            <EmptyState
              title="No subscription yet"
              text="Give this hospital a plan so it can be invoiced. It can use the platform either way."
            />
          )}
        </CardBody>
      </Card>

      {data.usage && (
        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">
                Usage in {monthLabel(data.usage.month)}
              </h2>
              <p className="mc-card-sub">
                Beside the plan&rsquo;s included amounts. Over the amount is
                shown, never blocked.
              </p>
            </div>
          </CardHeader>
          <div className="mc-rows">
            {data.usage.against_plan.map((a) => (
              <div key={a.metric} className="mc-row">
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
                    {a.label}
                    {a.over_limit && (
                      <span className="mc-badge mc-badge-medium">
                        Over the included amount
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    {a.included !== null
                      ? `${count(a.included)} included`
                      : "No limit set"}
                    {a.snapshot ? " · counted now, not for the month" : ""}
                  </div>
                </div>
                <strong>
                  {count(a.used, a.metric === "storage_mb" ? 2 : 0)} {a.unit}
                </strong>
              </div>
            ))}
          </div>
        </Card>
      )}

      {sub && (
        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">Features and the plan</h2>
              <p className="mc-card-sub">
                The plan&rsquo;s features are a record. Switches are changed one
                hospital at a time on the{" "}
                <Link
                  href={`/platform/features?hospital=${id}`}
                  className="mc-link"
                >
                  Features page
                </Link>
                .
              </p>
            </div>
          </CardHeader>
          <CardBody>
            <div className="mc-pairs">
              <Pair
                label="Sold with the plan"
                value={featureText(sub.features.in_plan, "None listed")}
              />
              <Pair
                label="In the plan but switched off"
                value={featureText(
                  sub.features.in_plan_but_switched_off,
                  "None"
                )}
              />
              <Pair
                label="Switched on outside the plan"
                value={featureText(
                  sub.features.switched_on_outside_plan,
                  "None"
                )}
              />
            </div>
          </CardBody>
        </Card>
      )}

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
