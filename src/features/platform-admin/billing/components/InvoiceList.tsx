"use client";

import { useState } from "react";
import { FilePlus2, ReceiptText, X } from "lucide-react";

import { DraftInvoiceModal } from "@/features/platform-admin/billing/components/DraftInvoiceModal";
import { useInvoices } from "@/features/platform-admin/billing/hooks";
import type { InvoiceStatus } from "@/features/platform-admin/billing/types";
import {
  INVOICE_STATUS,
  thisMonth,
} from "@/features/platform-admin/billing/words";
import { Pager } from "@/features/platform-admin/components/Pager";
import {
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  RowsWait,
  Segments,
} from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

import { InvoiceCharts } from "./InvoiceCharts";
import { InvoiceTable } from "./InvoiceTable";

const STEPS = (["", "draft", "issued", "paid", "void"] as const).map(
  (value) => ({ value, label: value ? INVOICE_STATUS[value].label : "All" })
);

/** Every hospital's invoices, newest month first. */
export function InvoiceList() {
  const [status, setStatus] = useState<"" | InvoiceStatus>("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const [drafting, setDrafting] = useState(false);
  const { data, isPending, isError, error, isFetching, refetch } = useInvoices({
    status,
    month,
    page,
  });

  return (
    <>
      <PageHeader title="Invoices" />

      <FilterBar>
        <Segments
          label="Step"
          options={STEPS}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />
        <label>
          Month
          <input
            type="month"
            className="mc-input"
            max={thisMonth()}
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {month && (
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={() => {
              setMonth("");
              setPage(1);
            }}
          >
            <X size={16} strokeWidth={2} aria-hidden />
            Any month
          </button>
        )}
        <button
          type="button"
          className="mc-btn"
          style={{ marginLeft: "auto" }}
          onClick={() => setDrafting(true)}
        >
          <FilePlus2 size={17} strokeWidth={1.9} aria-hidden />
          Draft an invoice
        </button>
      </FilterBar>

      {isPending ? (
        <Panel title="Invoiced each month">
          <Loader kind="report" label="Adding up the invoices" />
        </Panel>
      ) : data && data.results.length > 0 ? (
        <InvoiceCharts
          invoices={data.results}
          total={data.count}
          status={status}
          onStatus={(next) => {
            setStatus(next);
            setPage(1);
          }}
        />
      ) : null}

      <Panel
        title="Every invoice"
        count={data?.count}
        sub="Billing never limits care: no plan limit or unpaid invoice stops a hospital from using the platform."
        flush
      >
        {isPending ? (
          <RowsWait />
        ) : isError ? (
          <LoadError
            title="Could not load the invoices"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={ReceiptText}
            title="No invoices"
            text={
              status || month
                ? "No invoice matches these filters."
                : "Draft the first one once a hospital has a subscription."
            }
          />
        ) : (
          <InvoiceTable rows={data.results} busy={isFetching} />
        )}
      </Panel>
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
