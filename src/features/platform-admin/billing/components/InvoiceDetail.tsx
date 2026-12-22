"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bot,
  CheckCircle2,
  CircleSlash,
  FilePlus2,
  Mail,
  ReceiptText,
  Send,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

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
import { BackTo } from "@/features/platform-admin/components/BackTo";
import history from "@/features/platform-admin/components/history.module.css";
import { SignedFileLink } from "@/features/platform-admin/components/SignedFileLink";
import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import { Lead } from "@/features/platform-admin/ui/Lead";
import lines from "@/features/platform-admin/ui/lines.module.css";
import {
  LoadError,
  Nothing,
  Panel,
  Row,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { ShareRows } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";

import s from "./invoice.module.css";

const SOURCE_LABEL: Record<string, string> = {
  manual: "Typed by staff",
  device: "From a band",
  lab_report: "From a verified lab report",
};

const SOURCE_TONE = {
  manual: "soft",
  device: "main",
  lab_report: "lime",
} as const;

function Lines({ inv }: { inv: Invoice }) {
  if (inv.lines.length === 0) {
    return inv.status === "void" ? (
      <Nothing
        Icon={ReceiptText}
        title="Voided before it was issued"
        text="A draft keeps no lines once it is voided. Its history shows who voided it and why."
      />
    ) : (
      <Nothing
        Icon={ReceiptText}
        title="Nothing to price yet"
        text="The hospital has no subscription, so there is no plan to price."
      />
    );
  }
  return (
    <>
      <ul className={lines.lines} aria-label="Invoice lines">
        {inv.lines.map((l) => (
          <li key={l.code}>
            <div className={lines.text}>
              <p className={lines.name}>{l.label}</p>
              <p className={lines.about}>
                {l.code === "plan"
                  ? "Monthly price"
                  : `${count(Number(l.used))} used, ${count(Number(l.included))} included, ${count(Number(l.quantity), 2)} charged at ${money(l.unit_price, inv.currency)} each`}
              </p>
            </div>
            <b className="mc-kpi-number" style={{ fontWeight: 500 }}>
              {money(l.amount, inv.currency)}
            </b>
          </li>
        ))}
      </ul>
      <p className={s.total}>
        <span>Total</span>
        <b className="mc-kpi-number">{money(inv.subtotal, inv.currency)}</b>
      </p>
    </>
  );
}

function UsageBlock({ inv }: { inv: Invoice }) {
  const u = inv.usage;
  if (u.active_pregnancies === undefined) return null;
  const sources = Object.entries(u.readings_by_source ?? {});
  const tiles: [LucideIcon, string, string, DotTone][] = [
    [
      Users,
      COUNTER_LABEL.active_pregnancies,
      count(u.active_pregnancies),
      "main",
    ],
    [Bot, COUNTER_LABEL.ai_calls, count(u.ai_calls), "soft"],
    [
      Wallet,
      "AI cost reported by the provider",
      u.ai_cost_usd
        ? `US$ ${u.ai_cost_usd}${
            u.ai_calls_without_cost
              ? ` (${count(u.ai_calls_without_cost)} calls reported no cost)`
              : ""
          }`
        : "None reported",
      "soft",
    ],
    [Mail, COUNTER_LABEL.emails, count(u.emails), "soft"],
    [FilePlus2, COUNTER_LABEL.storage_mb, count(u.storage_mb, 2), "soft"],
    [Users, COUNTER_LABEL.staff_seats, count(u.staff_seats), "soft"],
  ];
  return (
    <Panel
      title="What was used"
      sub={`${
        inv.frozen
          ? "Frozen when the invoice was issued."
          : "Live figures for the month so far. They freeze when the invoice is issued."
      } Stored files and staff accounts are counted at that moment, not averaged over the month.`}
    >
      <Row split="side">
        <div className={lines.tiles}>
          {tiles.map(([Icon, label, value, tone]) => (
            <div key={label} className={lines.tile}>
              <span className="mc-dot" data-tone={tone}>
                <Icon size={20} strokeWidth={1.9} aria-hidden />
              </span>
              <span className={lines.label}>{label}</span>
              <span className={lines.value}>{value}</span>
            </div>
          ))}
        </div>
        <div className={s.readings}>
          <p className={lines.label}>{COUNTER_LABEL.readings}</p>
          <p className={lines.value}>
            {sources.length > 0
              ? `${count(u.readings)} (${sources
                  .map(
                    ([k, n]) =>
                      `${count(n)} ${SOURCE_LABEL[k]?.toLowerCase() ?? k}`
                  )
                  .join(", ")})`
              : count(u.readings)}
          </p>
          {sources.some(([, n]) => n > 0) && (
            <ShareRows
              label="Readings by where they came from"
              slices={sources.map(([k, n]) => ({
                key: k,
                label: SOURCE_LABEL[k] ?? k,
                value: n,
                tone: SOURCE_TONE[k as keyof typeof SOURCE_TONE] ?? "ink",
              }))}
            />
          )}
        </div>
      </Row>
      <p className="mc-hint" style={{ margin: "14px 0 0" }}>
        The AI cost is shown for information. It is in another currency and is
        never added to the invoice.
      </p>
    </Panel>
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
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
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
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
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

type Step = {
  Icon: LucideIcon;
  tone: DotTone;
  title: string;
  when: string;
  note?: string;
};

/** What happened to the invoice, newest last, as the invoice's own timeline. */
function steps(inv: Invoice): Step[] {
  const list: Step[] = [
    {
      Icon: FilePlus2,
      tone: "soft",
      title: "Drafted",
      when: fmtDateTime(inv.created_at),
    },
  ];
  if (inv.issued_at)
    list.push({
      Icon: Send,
      tone: "main",
      title: "Issued",
      when: `${fmtDateTime(inv.issued_at)}${inv.issued_by ? ` by ${inv.issued_by.email}` : ""}`,
      note: inv.due_on ? `Due ${fmtDate(inv.due_on)}` : undefined,
    });
  if (inv.paid_at)
    list.push({
      Icon: CheckCircle2,
      tone: "green",
      title: "Paid",
      when: `${fmtDateTime(inv.paid_at)}${inv.marked_paid_by ? ` (recorded by ${inv.marked_paid_by.email})` : ""}`,
      note: inv.paid_reference || undefined,
    });
  if (inv.voided_at)
    list.push({
      Icon: CircleSlash,
      tone: "high",
      title: "Voided",
      when: `${fmtDateTime(inv.voided_at)}${inv.voided_by ? ` by ${inv.voided_by.email}` : ""}`,
      note: inv.void_reason || undefined,
    });
  return list;
}

/** One invoice: its figures (a live preview while it is a draft) and the steps it can take. */
export function InvoiceDetail({ id }: { id: string }) {
  const { data: inv, isPending, isError, error, refetch } = useInvoice(id);
  const actions = useInvoiceActions(id);
  const { notice, show, clear } = useDecisionNotice();
  const [dialog, setDialog] = useState<"issue" | "paid" | "void" | null>(null);
  const back = <BackTo label="All invoices" href="/platform/billing" />;

  if (isPending) {
    return (
      <>
        {back}
        <Panel>
          <Loader kind="report" label="Loading the invoice" />
        </Panel>
      </>
    );
  }
  if (isError || !inv) {
    const notFound = error instanceof PlatformApiError && error.status === 404;
    return (
      <>
        {back}
        <Panel>
          {notFound ? (
            <Nothing
              Icon={ReceiptText}
              title="Invoice not found"
              text="It may have been removed, or the link is wrong."
            />
          ) : (
            <LoadError
              title="Could not load this invoice"
              message={error?.message}
              onRetry={() => void refetch()}
            />
          )}
        </Panel>
      </>
    );
  }

  const st = INVOICE_STATUS[inv.status];
  const tone: DotTone =
    inv.status === "paid"
      ? "green"
      : inv.status === "void"
        ? "high"
        : inv.status === "issued"
          ? "main"
          : "ink";
  return (
    <>
      {back}
      <Lead
        Icon={ReceiptText}
        tone={tone}
        title={inv.number ?? "Draft invoice"}
        sub={
          <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Link
              href={`/platform/billing/hospitals/${inv.organization_id}`}
              className="mc-link"
            >
              {inv.organization_name}
            </Link>
            <span>{monthLabel(inv.period)}</span>
          </span>
        }
        badges={
          <>
            <span className={st.badge}>{st.label}</span>
            {!inv.frozen && inv.status === "draft" && (
              <span className="mc-badge mc-badge-medium">Live preview</span>
            )}
          </>
        }
        actions={
          <>
            {/* A draft voided before issue has no number and no file, whatever has_file says. */}
            {inv.has_file && inv.number && (
              <SignedFileLink
                label="Invoice PDF"
                load={() => billingApi.fileLink(inv.id)}
              />
            )}
            {inv.status === "draft" && (
              <button
                type="button"
                className="mc-btn-dark"
                onClick={() => setDialog("issue")}
              >
                Issue
              </button>
            )}
            {inv.status === "issued" && (
              <button
                type="button"
                className="mc-btn-dark"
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
          </>
        }
      />

      <DecisionNotice message={notice} onClose={clear} />

      <Row>
        <Panel
          title={inv.plan_name ? `${inv.plan_name} plan` : "Invoice lines"}
          sub={
            inv.status === "void" && !inv.number
              ? "This draft was voided, so it was never issued or priced."
              : inv.frozen
                ? "These figures were frozen when the invoice was issued. A later price change does not touch them."
                : "A draft prices the month with the plan as it is now. Nothing is final until it is issued."
          }
          flush
        >
          <Lines inv={inv} />
        </Panel>
        <Panel
          title="History"
          sub={`For ${fmtDate(inv.period_start)} to ${fmtDate(inv.period_end)}`}
        >
          <ol className={history.line}>
            {steps(inv).map((step) => (
              <li key={step.title}>
                <span className="mc-dot" data-tone={step.tone}>
                  <step.Icon size={18} strokeWidth={1.9} aria-hidden />
                </span>
                <div className={history.text}>
                  <p className={history.title}>{step.title}</p>
                  <p className={history.meta}>{step.when}</p>
                  {step.note && <p className={history.note}>{step.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </Row>

      <UsageBlock inv={inv} />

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
