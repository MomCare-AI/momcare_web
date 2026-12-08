"use client";

import { useState } from "react";
import Link from "next/link";

import { BillingTabs } from "@/features/platform-admin/billing/components/BillingTabs";
import {
  useInvoice,
  useInvoiceActions,
} from "@/features/platform-admin/billing/hooks";
import { billingApi } from "@/features/platform-admin/billing/api";
import type { Invoice } from "@/features/platform-admin/billing/types";
import {
  COUNTER_LABEL,
  INVOICE_STATUS,
  count,
  monthLabel,
  money,
} from "@/features/platform-admin/billing/words";
import { PlatformApiError } from "@/features/platform-admin/api";
import { DecisionModal } from "@/features/platform-admin/components/DecisionModal";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { SignedFileLink } from "@/features/platform-admin/components/SignedFileLink";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

const SOURCE_LABEL: Record<string, string> = {
  manual: "Typed by staff",
  device: "From a band",
  lab_report: "From a verified lab report",
};

function Lines({ inv }: { inv: Invoice }) {
  if (inv.lines.length === 0) {
    return (
      <EmptyState
        title="Nothing to price yet"
        text="The hospital has no subscription, so there is no plan to price."
      />
    );
  }
  return (
    <div className="mc-rows">
      {inv.lines.map((l) => (
        <div key={l.code} className="mc-row">
          <div className="mc-row-main">
            <div className="mc-row-title">{l.label}</div>
            <div className="mc-row-meta">
              {l.code === "plan"
                ? "Monthly price"
                : `${count(Number(l.used))} used, ${count(Number(l.included))} included, ${count(Number(l.quantity), 2)} charged at ${money(l.unit_price, inv.currency)} each`}
            </div>
          </div>
          <strong>{money(l.amount, inv.currency)}</strong>
        </div>
      ))}
      <div className="mc-row">
        <div className="mc-row-main">
          <div className="mc-row-title">Total</div>
        </div>
        <strong>{money(inv.subtotal, inv.currency)}</strong>
      </div>
    </div>
  );
}

function UsageBlock({ inv }: { inv: Invoice }) {
  const u = inv.usage;
  if (u.active_pregnancies === undefined) return null;
  const sources = Object.entries(u.readings_by_source ?? {});
  return (
    <Card style={{ marginTop: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">What was used</h2>
          <p className="mc-card-sub">
            {inv.frozen
              ? "Frozen when the invoice was issued."
              : "Live figures for the month so far. They freeze when the invoice is issued."}{" "}
            Stored files and staff accounts are counted at that moment, not
            averaged over the month.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        <div className="mc-pairs">
          <Pair
            label={COUNTER_LABEL.active_pregnancies}
            value={count(u.active_pregnancies)}
          />
          <Pair
            label={COUNTER_LABEL.readings}
            value={
              sources.length > 0
                ? `${count(u.readings)} (${sources
                    .map(
                      ([k, n]) =>
                        `${count(n)} ${SOURCE_LABEL[k]?.toLowerCase() ?? k}`
                    )
                    .join(", ")})`
                : count(u.readings)
            }
          />
          <Pair label={COUNTER_LABEL.ai_calls} value={count(u.ai_calls)} />
          <Pair
            label="AI cost reported by the provider"
            value={
              u.ai_cost_usd
                ? `US$ ${u.ai_cost_usd}${
                    u.ai_calls_without_cost
                      ? ` (${count(u.ai_calls_without_cost)} calls reported no cost)`
                      : ""
                  }`
                : "None reported"
            }
          />
          <Pair label={COUNTER_LABEL.emails} value={count(u.emails)} />
          <Pair
            label={COUNTER_LABEL.storage_mb}
            value={count(u.storage_mb, 2)}
          />
          <Pair
            label={COUNTER_LABEL.staff_seats}
            value={count(u.staff_seats)}
          />
        </div>
        <p className="mc-hint" style={{ marginTop: 10 }}>
          The AI cost is shown for information. It is in another currency and is
          never added to the invoice.
        </p>
      </CardBody>
    </Card>
  );
}

function IssueModal({
  inv,
  onClose,
  onIssued,
}: {
  inv: Invoice;
  onClose: () => void;
  onIssued: (issued: Invoice) => void;
}) {
  const actions = useInvoiceActions(inv.id);
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const submit = async () => {
    setError(null);
    try {
      onIssued(await actions.issue.mutateAsync(due));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The invoice could not be issued."
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Issue the ${monthLabel(inv.period)} invoice`}
      subtitle={`This freezes ${inv.organization_name}'s usage and the plan's prices, gives the invoice its number and tells the hospital's administrators. It cannot be edited afterwards, only paid or voided.`}
    >
      <label className="mc-label" htmlFor="issue-due">
        Due date
      </label>
      <input
        id="issue-due"
        type="date"
        className="mc-input"
        style={{ maxWidth: 220 }}
        min={today}
        value={due}
        onChange={(e) => setDue(e.target.value)}
      />
      <span className="mc-hint">
        Optional. Left blank, it is due in 14 days.
      </span>
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={actions.issue.isPending}
          onClick={() => void submit()}
        >
          {actions.issue.isPending ? "Issuing…" : "Issue invoice"}
        </button>
      </div>
    </Modal>
  );
}

function PaidModal({
  inv,
  onClose,
  onPaid,
}: {
  inv: Invoice;
  onClose: () => void;
  onPaid: (paid: Invoice) => void;
}) {
  const actions = useInvoiceActions(inv.id);
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);

  const submit = async () => {
    setError(null);
    try {
      // Today (or no date) means "now"; an earlier day is recorded at midday UTC.
      const paidAt =
        paidOn && paidOn !== today ? `${paidOn}T12:00:00Z` : undefined;
      onPaid(await actions.markPaid.mutateAsync({ reference, paidAt }));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The payment could not be recorded."
      );
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Record a payment for ${inv.number ?? "this invoice"}`}
      subtitle="No payment gateway is connected, so a payment is recorded by hand from what the bank shows."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div>
          <label className="mc-label" htmlFor="paid-ref">
            Payment reference
          </label>
          <input
            id="paid-ref"
            className="mc-input"
            maxLength={100}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
          <span className="mc-hint">
            For example the bank transfer number. Required.
          </span>
        </div>
        <div>
          <label className="mc-label" htmlFor="paid-on">
            Paid on
          </label>
          <input
            id="paid-on"
            type="date"
            className="mc-input"
            style={{ maxWidth: 220 }}
            min={inv.issued_at?.slice(0, 10)}
            max={today}
            value={paidOn}
            onChange={(e) => setPaidOn(e.target.value)}
          />
          <span className="mc-hint">
            Optional. Left blank, it is recorded as now.
          </span>
        </div>
      </div>
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={!reference.trim() || actions.markPaid.isPending}
          onClick={() => void submit()}
        >
          {actions.markPaid.isPending ? "Saving…" : "Mark as paid"}
        </button>
      </div>
    </Modal>
  );
}

/** One invoice: its figures (a live preview while it is a draft) and the steps it can take. */
export function InvoiceDetail({ id }: { id: string }) {
  const { data: inv, isPending, isError, error } = useInvoice(id);
  const actions = useInvoiceActions(id);
  const { notice, show, clear } = useDecisionNotice();
  const [dialog, setDialog] = useState<"issue" | "paid" | "void" | null>(null);

  if (isPending) {
    return (
      <div className="mc-rows">
        <RowSkeleton count={4} variant="plain" />
      </div>
    );
  }
  if (isError || !inv) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        <Link href="/platform/billing" className="mc-link">
          All invoices
        </Link>
        <EmptyState
          title={notFound ? "Invoice not found" : "Could not load this invoice"}
          text={
            notFound
              ? "It may have been removed, or the link is wrong."
              : (error?.message ?? "Try again in a moment.")
          }
        />
      </>
    );
  }

  const s = INVOICE_STATUS[inv.status];
  return (
    <>
      <BillingTabs />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 14,
        }}
      >
        <div>
          <h1 className="mc-h1" style={{ marginBottom: 6 }}>
            {inv.number ?? "Draft invoice"}
          </h1>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <Link
              href={`/platform/billing/hospitals/${inv.organization_id}`}
              className="mc-link"
            >
              {inv.organization_name}
            </Link>
            <span className="mc-hint" style={{ margin: 0 }}>
              {monthLabel(inv.period)}
            </span>
            <span className={s.badge}>{s.label}</span>
            {!inv.frozen && inv.status === "draft" && (
              <span className="mc-badge mc-badge-medium">Live preview</span>
            )}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          {inv.has_file && (
            <SignedFileLink
              label="invoice PDF"
              load={() => billingApi.fileLink(inv.id)}
            />
          )}
          {inv.status === "draft" && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setDialog("issue")}
            >
              Issue
            </button>
          )}
          {inv.status === "issued" && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setDialog("paid")}
            >
              Mark as paid
            </button>
          )}
          {(inv.status === "draft" || inv.status === "issued") && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-danger"
              onClick={() => setDialog("void")}
            >
              Void
            </button>
          )}
        </div>
      </div>

      <DecisionNotice message={notice} onClose={clear} />

      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">
              {inv.plan_name ? `${inv.plan_name} plan` : "Invoice lines"}
            </h2>
            <p className="mc-card-sub">
              {inv.frozen
                ? "These figures were frozen when the invoice was issued. A later price change does not touch them."
                : "A draft prices the month with the plan as it is now. Nothing is final until it is issued."}
            </p>
          </div>
        </CardHeader>
        <Lines inv={inv} />
      </Card>

      <UsageBlock inv={inv} />

      <Card style={{ marginTop: 18 }}>
        <CardHeader>
          <h2 className="mc-card-title">History</h2>
        </CardHeader>
        <CardBody>
          <div className="mc-pairs">
            <Pair
              label="Month"
              value={`${fmtDate(inv.period_start)} to ${fmtDate(inv.period_end)}`}
            />
            <Pair label="Drafted" value={fmtDateTime(inv.created_at)} />
            {inv.issued_at && (
              <Pair
                label="Issued"
                value={`${fmtDateTime(inv.issued_at)}${inv.issued_by ? ` by ${inv.issued_by.email}` : ""}`}
              />
            )}
            {inv.due_on && <Pair label="Due" value={fmtDate(inv.due_on)} />}
            {inv.paid_at && (
              <Pair
                label="Paid"
                value={`${fmtDateTime(inv.paid_at)}${inv.marked_paid_by ? ` (recorded by ${inv.marked_paid_by.email})` : ""}`}
              />
            )}
            {inv.paid_reference && (
              <Pair label="Payment reference" value={inv.paid_reference} />
            )}
            {inv.voided_at && (
              <Pair
                label="Voided"
                value={`${fmtDateTime(inv.voided_at)}${inv.voided_by ? ` by ${inv.voided_by.email}` : ""}`}
              />
            )}
            {inv.void_reason && (
              <Pair label="Reason for voiding" value={inv.void_reason} />
            )}
          </div>
        </CardBody>
      </Card>

      {dialog === "issue" && (
        <IssueModal
          inv={inv}
          onClose={() => setDialog(null)}
          onIssued={(issued) => {
            setDialog(null);
            show(
              `Invoice ${issued.number} issued. The hospital's administrators were told.`
            );
          }}
        />
      )}
      {dialog === "paid" && (
        <PaidModal
          inv={inv}
          onClose={() => setDialog(null)}
          onPaid={() => {
            setDialog(null);
            show("Payment recorded.");
          }}
        />
      )}
      {dialog === "void" && (
        <DecisionModal
          open
          onClose={() => setDialog(null)}
          title={`Void ${inv.number ?? "this draft"}`}
          subtitle={
            inv.status === "issued"
              ? "The hospital keeps the record that it was issued and then voided. A paid invoice cannot be voided."
              : "A voided draft can be replaced by a new one for the same month."
          }
          fieldLabel="Reason"
          hint="Required. Kept with the invoice."
          required
          confirmLabel="Void invoice"
          danger
          onConfirm={async (reason) => {
            await actions.void.mutateAsync(reason);
            show("Invoice voided.");
          }}
        />
      )}
    </>
  );
}
