"use client";

import { useState } from "react";

import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Pair } from "@/shared/ui/Pair";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useBirthPlan } from "../hooks";
import {
  CHANGED_AFTER_REVIEW,
  OFF,
  ambulanceText,
  isFeatureOff,
  moneyText,
  personText,
  placeText,
  reviewText,
} from "../words";
import { ReviewModal } from "./ReviewModal";

/** What she plans for the birth, as she wrote it in her app. Staff read it; a clinician marks it reviewed. */
export function BirthPlanCard({
  pregnancyId,
  zone,
  canReview,
}: {
  pregnancyId: string;
  zone: string | null;
  canReview: boolean;
}) {
  const q = useBirthPlan(pregnancyId);
  const [reviewing, setReviewing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (q.isPending) return <RowSkeleton count={4} />;
  if (q.isError) {
    return isFeatureOff(q.error) ? (
      <EmptyState title={OFF.birth_plan.title} text={OFF.birth_plan.text} />
    ) : (
      <p className="mc-alert mc-alert-error" role="alert">
        {q.error instanceof Error
          ? q.error.message
          : "Could not load her birth plan."}
      </p>
    );
  }
  const plan = q.data;
  if (plan === null) {
    return (
      <EmptyState
        title="No birth plan yet"
        text="She has not written a birth plan for this pregnancy. She does it in her app."
      />
    );
  }
  const transport = [
    plan.transport_display,
    personText(plan.transport_contact_name, plan.transport_contact_phone),
  ]
    .filter(Boolean)
    .join(" · ");
  const attendant = [plan.attendant_display, plan.attendant_name.trim()]
    .filter(Boolean)
    .join(" · ");
  const donor = personText(plan.blood_donor_name, plan.blood_donor_phone);
  const companion = personText(plan.companion_name, plan.companion_phone);

  return (
    <>
      {notice && (
        <p
          className="mc-alert mc-alert-success"
          role="status"
          style={{ marginBottom: 14 }}
        >
          {notice}
        </p>
      )}
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Birth plan</h2>
            <p className="mc-card-sub">
              {plan.edited_at
                ? `She last changed it ${formatZoned(plan.edited_at, zone)}.`
                : "She has not changed it since she first saved it."}
            </p>
          </div>
          {canReview && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setReviewing(true)}
            >
              {plan.reviewed ? "Review again" : "Mark as reviewed"}
            </button>
          )}
        </CardHeader>
        <CardBody>
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
              marginBottom: 14,
            }}
          >
            <span
              className={
                plan.reviewed
                  ? "mc-badge mc-badge-stable"
                  : "mc-badge mc-badge-neutral"
              }
            >
              {reviewText(plan, zone)}
            </span>
            {plan.changed_since_review && (
              <span className="mc-badge mc-badge-medium">
                {CHANGED_AFTER_REVIEW}
              </span>
            )}
          </div>
          {plan.review_note && (
            <p className="mc-note-line" style={{ margin: "0 0 14px" }}>
              Review note: {plan.review_note}
            </p>
          )}

          <div className="mc-pairs">
            <Pair
              label="Where she plans to give birth"
              value={placeText(plan)}
            />
            <Pair label="Who will attend" value={attendant} />
            <Pair label="How she will get there" value={transport} />
            <Pair
              label="Money set aside"
              value={moneyText(plan.money_set_aside)}
            />
            <Pair
              label="Someone to stay with her"
              value={companion ?? "Not given"}
            />
            <Pair label="Possible blood donor" value={donor ?? "Not given"} />
            <Pair
              label="An ambulance"
              value={ambulanceText(plan.ambulance_cover)}
            />
            <Pair
              label="The danger signs"
              value={
                plan.danger_signs_read && plan.danger_signs_read_at
                  ? `She read them ${formatZoned(plan.danger_signs_read_at, zone)}.`
                  : "She has not said she has read them."
              }
            />
          </div>
          {donor && <p className="mc-hint">{plan.blood_donor_note}</p>}

          <h3
            className="mc-pair-label"
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: "1px solid var(--c-border-soft)",
            }}
          >
            Ready
          </h3>
          <p
            style={{ margin: "0 0 14px", fontSize: 14, color: "var(--c-ink)" }}
          >
            {plan.items_ready.length
              ? plan.items_ready.map((i) => i.label).join("; ")
              : "Nothing marked ready yet."}
          </p>
          <h3 className="mc-pair-label">Still to get</h3>
          <p
            style={{ margin: "0 0 14px", fontSize: 14, color: "var(--c-ink)" }}
          >
            {plan.items_missing.length
              ? plan.items_missing.map((i) => i.label).join("; ")
              : "Everything on the list is ready."}
          </p>

          <h3 className="mc-pair-label">Her emergency contacts</h3>
          {plan.emergency_contacts.length === 0 ? (
            <p className="mc-hint" style={{ margin: "0 0 14px" }}>
              She has not chosen any for the plan.
            </p>
          ) : (
            <ul
              style={{
                margin: "0 0 14px",
                paddingLeft: 18,
                fontSize: 14,
                color: "var(--c-ink)",
                listStyle: "disc",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {plan.emergency_contacts.map((c) => (
                <li key={`${c.name}-${c.phone}`}>
                  {[c.name, c.relation, c.phone].filter(Boolean).join(" · ")}
                </li>
              ))}
            </ul>
          )}
          {plan.other_arrangements && (
            <>
              <h3 className="mc-pair-label">Anything else she wrote</h3>
              <p
                style={{
                  margin: "0 0 14px",
                  fontSize: 14,
                  color: "var(--c-ink)",
                }}
              >
                {plan.other_arrangements}
              </p>
            </>
          )}
          {plan.sources.length > 0 && (
            <p className="mc-hint">Based on: {plan.sources.join("; ")}.</p>
          )}
        </CardBody>
      </Card>
      {reviewing && (
        <ReviewModal
          pregnancyId={pregnancyId}
          onClose={() => setReviewing(false)}
          onDone={() => {
            setReviewing(false);
            setNotice("The plan is marked as reviewed.");
          }}
        />
      )}
    </>
  );
}
