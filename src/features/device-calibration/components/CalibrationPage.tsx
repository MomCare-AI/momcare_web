"use client";

import { useState } from "react";

import { ChecksPanel } from "./ChecksPanel";
import { ReportPanel } from "./ReportPanel";

const TABS = [
  { key: "checks", label: "Checks" },
  { key: "report", label: "Agreement with the cuff" },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** Clinicians record cuff checks and read how the bands agree; the hospital administrator reads. */
export function CalibrationPage({
  zone,
  canWork,
}: {
  zone: string | null;
  canWork: boolean;
}) {
  const [tab, setTab] = useState<Tab>("checks");
  return (
    <>
      <div
        role="tablist"
        aria-label="Cuff checks"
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
      {tab === "checks" ? (
        <ChecksPanel zone={zone} canWork={canWork} />
      ) : (
        <ReportPanel />
      )}
    </>
  );
}
