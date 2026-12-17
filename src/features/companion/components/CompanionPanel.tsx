"use client";

import { useState } from "react";

import { BirthPlanCard } from "./BirthPlanCard";
import { ContractionsList } from "./ContractionsList";
import { MovementsList } from "./MovementsList";

const PARTS = [
  { key: "plan", label: "Birth plan" },
  { key: "movements", label: "Baby movements" },
  { key: "contractions", label: "Contractions" },
] as const;
type Part = (typeof PARTS)[number]["key"];

/** What she keeps in her app for the birth: her plan, her baby's movements, her contractions. Read-only, bar the plan's review. */
export function CompanionPanel({
  pregnancyId,
  zone,
  canReview,
}: {
  pregnancyId: string;
  zone: string | null;
  canReview: boolean;
}) {
  const [part, setPart] = useState<Part>("plan");
  return (
    <>
      <div
        role="tablist"
        aria-label="From her app"
        className="mc-segmented"
        style={{ marginBottom: 16, maxWidth: "100%", overflowX: "auto" }}
      >
        {PARTS.map((p) => (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={part === p.key}
            className="mc-segment"
            style={{
              padding: "7px 14px",
              whiteSpace: "nowrap",
              ...(part === p.key
                ? { background: "var(--c-teal)", color: "#fff" }
                : null),
            }}
            onClick={() => setPart(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>
      {part === "plan" && (
        <BirthPlanCard
          pregnancyId={pregnancyId}
          zone={zone}
          canReview={canReview}
        />
      )}
      {part === "movements" && (
        <MovementsList pregnancyId={pregnancyId} zone={zone} />
      )}
      {part === "contractions" && (
        <ContractionsList pregnancyId={pregnancyId} zone={zone} />
      )}
    </>
  );
}
