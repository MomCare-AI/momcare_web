"use client";

import {
  DataTable,
  OrgDot,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { fmtDate } from "@/features/platform-admin/components/format";

import type { Invoice } from "../types";
import { INVOICE_STATUS, money, monthLabel } from "../words";

const NO_NUMBER = "No number until it is issued";

const month: Column<Invoice> = {
  key: "month",
  label: "Month",
  width: "minmax(0, 1fr)",
  cell: (inv) => monthLabel(inv.period),
};

const rest: Column<Invoice>[] = [
  {
    key: "step",
    label: "Step",
    width: "minmax(0, 0.8fr)",
    cell: (inv) => (
      <span className={INVOICE_STATUS[inv.status].badge}>
        {INVOICE_STATUS[inv.status].label}
      </span>
    ),
  },
  {
    key: "date",
    label: "Date",
    width: "minmax(0, 1.1fr)",
    cell: (inv) =>
      inv.status === "issued" && inv.due_on
        ? `Due ${fmtDate(inv.due_on)}`
        : inv.status === "paid" && inv.paid_at
          ? `Paid ${fmtDate(inv.paid_at)}`
          : inv.status === "void" && inv.voided_at
            ? `Voided ${fmtDate(inv.voided_at)}`
            : `Drafted ${fmtDate(inv.created_at)}`,
  },
  {
    key: "total",
    label: "Total",
    width: "minmax(0, 1.1fr)",
    end: true,
    cell: (inv) =>
      inv.status === "draft" ? (
        "Open for the preview"
      ) : (
        <b style={{ fontWeight: 500, color: "var(--c-ink)" }}>
          {money(inv.subtotal, inv.currency)}
        </b>
      ),
  },
];

/** Invoices, newest month first. On one hospital's page the hospital is not repeated. */
export function InvoiceTable({
  rows,
  ofOneHospital,
  busy,
}: {
  rows: Invoice[];
  ofOneHospital?: boolean;
  busy?: boolean;
}) {
  const columns: Column<Invoice>[] = ofOneHospital
    ? [
        {
          ...month,
          cell: (inv) => (
            <Who name={monthLabel(inv.period)} sub={inv.number ?? NO_NUMBER} />
          ),
          width: "minmax(0, 1.6fr)",
        },
        ...rest,
      ]
    : [
        {
          key: "hospital",
          label: "Hospital",
          width: "minmax(0, 2fr)",
          cell: (inv) => (
            <Who
              picture={<OrgDot type="hospital" />}
              name={inv.organization_name}
              sub={inv.number ?? NO_NUMBER}
            />
          ),
        },
        month,
        ...rest,
      ];
  return (
    <DataTable
      label="Invoices"
      columns={columns}
      rows={rows}
      keyOf={(inv) => inv.id}
      hrefOf={(inv) => `/platform/billing/invoices/${inv.id}`}
      nameOf={(inv) =>
        [
          inv.number ?? "Draft",
          ofOneHospital ? null : inv.organization_name,
          monthLabel(inv.period),
        ]
          .filter(Boolean)
          .join(" ")
      }
      busy={busy}
    />
  );
}
