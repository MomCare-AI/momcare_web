"use client";

import { useState } from "react";

import { FeaturesPanel } from "./FeaturesPanel";
import { InvoicesPanel } from "./InvoicesPanel";
import { PlanPanel } from "./PlanPanel";

const TABS = [
  { key: "plan", label: "Plan and usage" },
  { key: "invoices", label: "Invoices" },
  { key: "features", label: "Features" },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** The hospital administrator's read-only view of the plan, the invoices and the feature switches. */
export function BillingPage({ zone }: { zone: string | null }) {
  const [tab, setTab] = useState<Tab>("plan");
  return (
    <>
      <div
        role="tablist"
        aria-label="Plan and billing"
        style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}
      >
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={tab === t.key ? "mc-btn" : "mc-btn-ghost"}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "plan" && <PlanPanel />}
      {tab === "invoices" && <InvoicesPanel zone={zone} />}
      {tab === "features" && <FeaturesPanel zone={zone} />}
    </>
  );
}
