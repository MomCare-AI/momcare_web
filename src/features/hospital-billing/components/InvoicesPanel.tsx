"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { SignedFileLink } from "@/features/platform-admin/components/SignedFileLink";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { formatDay } from "@/shared/lib/zoned";

import { hospitalBillingApi } from "../api";
import { useMyInvoice, useMyInvoices } from "../hooks";
import type { Invoice, InvoiceFilters } from "../types";
import {
  INVOICE_STATUS,
  STATUS_FILTERS,
  dayOn,
  lineText,
  money,
  monthLabel,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";

/** `.mc-grid-even` asks for 330px columns, wider than a phone's card body; this lets a column shrink to fit instead of scrolling the page sideways. */
const EVEN_GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))",
} as const;

/** A money figure: digits line up down the column, in ink so the amount reads first. */
const AMOUNT = {
  fontVariantNumeric: "tabular-nums",
  color: "var(--c-ink)",
  whiteSpace: "nowrap",
} as const;

function InvoiceModal({
  id,
  zone,
  onClose,
}: {
  id: string;
  zone: string | null;
  onClose: () => void;
}) {
  const q = useMyInvoice(id);
  const inv = q.data;
  return (
    <Modal
      open
      onClose={onClose}
      title={inv ? `Invoice ${inv.number ?? ""}`.trim() : "Invoice"}
      subtitle={inv ? monthLabel(inv.period) : undefined}
    >
      {q.isPending && (
        <div className="mc-rows">
          <RowSkeleton count={3} variant="plain" />
        </div>
      )}
      {q.isError && (
        <p className="mc-alert mc-alert-error" role="alert">
          {q.error instanceof Error
            ? q.error.message
            : "Could not load this invoice."}
        </p>
      )}
      {inv && <Body inv={inv} zone={zone} />}
    </Modal>
  );
}

function Body({ inv, zone }: { inv: Invoice; zone: string | null }) {
  return (
    <>
      <div className="mc-grid-even" style={EVEN_GRID}>
        <Pair label="Status" value={INVOICE_STATUS[inv.status].label} />
        <Pair label="Plan" value={inv.plan_name} />
        <Pair
          label="Period"
          value={`${formatDay(inv.period_start)} to ${formatDay(inv.period_end)}`}
        />
        <Pair label="Issued" value={dayOn(inv.issued_at, zone)} />
        <Pair label="Due" value={inv.due_on ? formatDay(inv.due_on) : ""} />
        {inv.status === "paid" && (
          <Pair label="Paid" value={dayOn(inv.paid_at, zone)} />
        )}
        {inv.status === "paid" && inv.paid_reference && (
          <Pair label="Payment reference" value={inv.paid_reference} />
        )}
        {inv.status === "void" && (
          <Pair label="Voided" value={dayOn(inv.voided_at, zone)} />
        )}
        {inv.status === "void" && (
          <Pair label="Why it was voided" value={inv.void_reason} />
        )}
      </div>
      <h3 className="mc-card-title" style={{ marginTop: 16, marginBottom: 4 }}>
        Charges
      </h3>
      <div className="mc-rows" aria-label="Charges">
        {inv.lines.map((l) => (
          <div key={l.code} className="mc-row">
            <div className="mc-main">
              <div className="mc-title">{l.label}</div>
              <div className="mc-meta">{lineText(l, inv.currency)}</div>
            </div>
            <strong style={AMOUNT}>{money(l.amount, inv.currency)}</strong>
          </div>
        ))}
        <div
          className="mc-row"
          style={{ borderTop: "1px solid var(--c-border)" }}
        >
          <div className="mc-main">
            <div className="mc-title">Total</div>
          </div>
          <strong style={{ ...AMOUNT, fontSize: 15 }}>
            {money(inv.subtotal, inv.currency)}
          </strong>
        </div>
      </div>
      <p className="mc-hint" style={{ marginTop: 8 }}>
        These figures were frozen when the invoice was issued. They do not
        change if the prices of the plan do.
      </p>
      {inv.has_file && (
        <div style={{ marginTop: 12 }}>
          <SignedFileLink
            label="Get the PDF"
            load={() => hospitalBillingApi.fileLink(inv.id)}
          />
        </div>
      )}
    </>
  );
}

/** The invoices the MomCare team has issued to this hospital, newest month first. Drafts are never shown. */
export function InvoicesPanel({ zone }: { zone: string | null }) {
  const [filters, setFilters] = useState<InvoiceFilters>({
    status: "",
    page: 1,
  });
  const [opened, setOpened] = useState<string | null>(null);
  const q = useMyInvoices(filters);

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Invoices</h2>
            <p className="mc-card-sub">
              One per month, once the month has ended. Payment is arranged with
              the MomCare team.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <div style={{ marginBottom: 16 }}>
            <label className="mc-label" htmlFor="inv-status">
              Show
            </label>
            <SelectField
              id="inv-status"
              className="mc-input"
              style={{ maxWidth: 260 }}
              value={filters.status}
              onChange={(e) =>
                setFilters({
                  status: e.target.value as InvoiceFilters["status"],
                  page: 1,
                })
              }
            >
              {STATUS_FILTERS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </SelectField>
          </div>
          {q.isPending ? (
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load the invoices."}
            </p>
          ) : q.data.results.length === 0 ? (
            <EmptyState
              title="No invoices"
              text="Nothing has been issued that matches."
            />
          ) : (
            <>
              <div className="mc-rows">
                {q.data.results.map((inv) => (
                  <article
                    key={inv.id}
                    className="mc-row"
                    aria-label={`Invoice ${inv.number}`}
                  >
                    <div className="mc-main">
                      <div className="mc-title">
                        {monthLabel(inv.period)}{" "}
                        <span className={INVOICE_STATUS[inv.status].badge}>
                          {INVOICE_STATUS[inv.status].label}
                        </span>
                      </div>
                      <div
                        className="mc-meta"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {inv.number} · {money(inv.subtotal, inv.currency)}
                        {inv.due_on && inv.status === "issued"
                          ? ` · due ${formatDay(inv.due_on)}`
                          : ""}
                        {inv.status === "paid" && inv.paid_at
                          ? ` · paid ${dayOn(inv.paid_at, zone)}`
                          : ""}
                      </div>
                    </div>
                    <div className="mc-actions">
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        aria-label={`Open ${inv.number}`}
                        onClick={() => setOpened(inv.id)}
                      >
                        Open
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <Pager
                page={filters.page}
                totalPages={q.data.total_pages}
                count={q.data.count}
                onPage={(page) => setFilters({ ...filters, page })}
              />
            </>
          )}
        </CardBody>
      </Card>
      {opened && (
        <InvoiceModal id={opened} zone={zone} onClose={() => setOpened(null)} />
      )}
    </>
  );
}
