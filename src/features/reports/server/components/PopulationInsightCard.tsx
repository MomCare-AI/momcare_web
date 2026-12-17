"use client";

import { Sparkles } from "lucide-react";

import { ApiError } from "@/core/api/request";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { formatDateTime } from "@/shared/lib/formatDateTime";

import { usePopulationInsight } from "../hooks";
import { isFeatureOff } from "../words";

/**
 * Today's short paragraph about the clinician's own patients. It is started
 * on the first look of the day and written in the background, so a pending
 * one is looked at again until it is ready. Only counts about the
 * clinician's own patients are used to write it.
 *
 * Nothing is shown when the hospital has this switched off or the
 * person is not on a care team; any other failure says so in one quiet line.
 */
export function PopulationInsightCard() {
  const q = usePopulationInsight();
  if (q.isPending) return null;
  if (q.isError) {
    // Switched off, or not a care-team member: nothing to show.
    if (
      isFeatureOff(q.error) ||
      (q.error instanceof ApiError && q.error.status === 403)
    )
      return null;
    return (
      <p className="mc-hint" role="status">
        Today&apos;s summary could not be loaded just now.
      </p>
    );
  }
  const insight = q.data;

  return (
    <Card
      style={{ marginBottom: 16 }}
      aria-label="Today's summary of your patients"
    >
      <CardHeader>
        <div>
          <h2 className="mc-card-title">
            <Sparkles
              size={15}
              aria-hidden
              style={{
                marginRight: 6,
                verticalAlign: "-2px",
                color: "var(--c-teal)",
              }}
            />
            Today across your patients
          </h2>
          <p className="mc-card-sub">
            A short read of the counts for the pregnancies you look after. It is
            not advice for any one patient.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {insight.status === "pending" ? (
          <p className="mc-hint" role="status">
            Writing today&apos;s summary…
          </p>
        ) : (
          <>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.6,
                color: "var(--c-ink)",
              }}
            >
              {insight.content}
            </p>
            <p className="mc-hint" style={{ marginBottom: 0 }}>
              {insight.source === "ai"
                ? "Written by an AI model from those counts alone."
                : "Plain statistics, written without AI."}
              {insight.generated_at
                ? ` · ${formatDateTime(insight.generated_at)}`
                : ""}
            </p>
          </>
        )}
      </CardBody>
    </Card>
  );
}
