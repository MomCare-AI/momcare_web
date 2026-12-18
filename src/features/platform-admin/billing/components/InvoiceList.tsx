"use client";

import { useState } from "react";
import Link from "next/link";

import { BillingTabs } from "@/features/platform-admin/billing/components/BillingTabs";
import { DraftInvoiceModal } from "@/features/platform-admin/billing/components/DraftInvoiceModal";
import { useInvoices } from "@/features/platform-admin/billing/hooks";
import type { InvoiceStatus } from "@/features/platform-admin/billing/types";
import {
  INVOICE_STATUS,
  monthLabel,
  money,
  thisMonth,
} from "@/features/platform-admin/billing/words";
import { fmtDate } from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

const STATUSES: ("" | InvoiceStatus)[] = [
  "",
  "draft",
  "issued",
  "paid",
  "void",
];

/** Every hospital's invoices, newest month first. */
export function InvoiceList() {
  const [status, setStatus] = useState<"" | InvoiceStatus>("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const [drafting, setDrafting] = useState(false);
  const { data, isPending, isError, error, isFetching } = useInvoices({
    status,
    month,
    page,
  });

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Billing</h1>
          <p className="mc-sub">
            Plans, what each hospital used, and the invoices drawn from it.
            Billing never limits care: no plan limit or unpaid invoice stops a
            hospital from using the platform.
          </p>
        </div>
      </div>
      <BillingTabs />

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            alignItems: "flex-end",
          }}
        >
          <div>
            <label className="mc-label" htmlFor="inv-status">
              Step
            </label>
            <SelectField
              id="inv-status"
              className="mc-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as "" | InvoiceStatus);
                setPage(1);
              }}
            >
              {STATUSES.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? INVOICE_STATUS[s].label : "All"}
                </option>
              ))}
            </SelectField>
          </div>
          <div>
            <label className="mc-label" htmlFor="inv-month">
              Month
            </label>
            <input
              id="inv-month"
              type="month"
              className="mc-input"
              max={thisMonth()}
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {month && (
            <button
              type="button"
              className="mc-btn-ghost"
              onClick={() => {
                setMonth("");
                setPage(1);
              }}
            >
              Any month
            </button>
          )}
        </div>
        <button
          type="button"
          className="mc-btn"
          onClick={() => setDrafting(true)}
        >
          Draft an invoice
        </button>
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={5} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the invoices"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No invoices"
              text={
                status || month
                  ? "No invoice matches these filters."
                  : "Draft the first one once a hospital has a subscription."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((inv) => {
              const s = INVOICE_STATUS[inv.status];
              return (
                <Link
                  key={inv.id}
                  href={`/platform/billing/invoices/${inv.id}`}
                  className="mc-row mc-row-link"
                  aria-label={`${inv.number ?? "Draft"} ${inv.organization_name} ${monthLabel(inv.period)}`}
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
                      {inv.organization_name}
                      <span className={s.badge}>{s.label}</span>
                    </div>
                    <div className="mc-row-meta">
                      {[
                        monthLabel(inv.period),
                        inv.number ?? "No number until it is issued",
                        inv.status === "issued" && inv.due_on
                          ? `Due ${fmtDate(inv.due_on)}`
                          : null,
                        inv.status === "paid" && inv.paid_at
                          ? `Paid ${fmtDate(inv.paid_at)}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", fontWeight: 600 }}>
                    {inv.status === "draft" ? (
                      <span className="mc-hint" style={{ margin: 0 }}>
                        Open for the preview
                      </span>
                    ) : (
                      money(inv.subtotal, inv.currency)
                    )}
                  </div>
                </Link>
              );
            })}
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

      {drafting && <DraftInvoiceModal onClose={() => setDrafting(false)} />}
    </>
  );
}
