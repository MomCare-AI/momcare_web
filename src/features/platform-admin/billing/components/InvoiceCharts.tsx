"use client";

import { useState } from "react";

import { partial } from "@/features/platform-admin/ui/chartData";
import {
  Figures,
  NoChart,
  Panel,
  Row,
  Segments,
} from "@/features/platform-admin/ui/parts";
import { AxisBars, ShareRows } from "@/shared/ui/charts";

import { currenciesOf, invoicedByMonth } from "../charts";
import type { Invoice, InvoiceStatus } from "../types";
import { INVOICE_STATUS, money } from "../words";

const STEP_TONE = {
  draft: "soft",
  issued: "main",
  paid: "green",
  void: "ink",
} as const;

/** The money and the steps of the invoices on this page of the list. */
export function InvoiceCharts({
  invoices,
  total,
  status,
  onStatus,
}: {
  invoices: Invoice[];
  total: number;
  status: "" | InvoiceStatus;
  onStatus: (status: "" | InvoiceStatus) => void;
}) {
  const currencies = currenciesOf(invoices);
  const [picked, setPicked] = useState("");
  const currency = currencies.includes(picked) ? picked : (currencies[0] ?? "");
  const sums = invoicedByMonth(
    invoices,
    currency,
    new Date().toISOString().slice(0, 10)
  );

  return (
    <Row>
      <Panel
        title="Invoiced each month"
        sub={partial(invoices.length, total)}
        tools={
          currencies.length > 1 && (
            <Segments
              label="Currency"
              options={currencies.map((c) => ({ value: c, label: c }))}
              value={currency}
              onChange={setPicked}
            />
          )
        }
      >
        {sums.bars.length === 0 ? (
          <NoChart>
            No issued or paid invoice here. A draft has no total yet.
          </NoChart>
        ) : (
          <>
            <Figures
              row
              items={[
                { label: "paid", value: money(sums.paid, currency) },
                { label: "waiting", value: money(sums.waiting, currency) },
                { label: "past the due date", value: String(sums.overdue) },
              ]}
            />
            <AxisBars
              label="Invoiced each month"
              yLabel={sums.unit}
              xLabel="Month the invoice is for"
              height={210}
              series={[
                { key: "paid", label: "Paid", tone: "green" },
                { key: "waiting", label: "Waiting", tone: "main" },
              ]}
              bars={sums.bars}
            />
          </>
        )}
      </Panel>
      <Panel title="By step" sub={partial(invoices.length, total)}>
        <ShareRows
          label="Invoices by step"
          slices={(["draft", "issued", "paid", "void"] as const).map((key) => ({
            key,
            label: INVOICE_STATUS[key].label,
            value: invoices.filter((inv) => inv.status === key).length,
            tone: STEP_TONE[key],
          }))}
          picked={status || null}
          onPick={(key) =>
            onStatus(key === status ? "" : (key as InvoiceStatus))
          }
        />
      </Panel>
    </Row>
  );
}
