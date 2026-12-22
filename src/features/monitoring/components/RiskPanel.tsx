"use client";

import { RiskBasis } from "./RiskBasis";
import { useState } from "react";
import {
  AlertTriangle,
  Brain,
  Check,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import {
  useEscalateRisk,
  useReassessRisk,
  useRiskHistory,
  useReviewRisk,
} from "../hooks/useMonitoring";
import {
  assessmentCategories,
  assessmentSource,
  outOfRangeInputs,
  populationAdjusted,
  riskLabel,
  VITAL_METRICS,
  vitalValue,
  type RiskAssessment,
  type RiskLevel,
  type VitalReading,
} from "../types";
import { useOrganization } from "@/features/portal/hooks/usePortalData";
import { EmptyState } from "@/shared/ui/EmptyState";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Skeleton } from "@/components/ui/skeleton";
import { RiskBadge } from "./RiskBadge";
import { SelectField } from "@/shared/ui/SelectField";

interface Props {
  pregnancyId: string;
  /** Only a clinician may review an assessment — the server enforces it too. */
  canVerify?: boolean;
}

const LEVELS: RiskLevel[] = ["low", "medium", "high"];

/**
 * What the model currently makes of this pregnancy, and why.
 *
 * Three things this panel refuses to do: show a level without the vitals
 * behind it, present the model's raw answer as the one the system acted on,
 * and let an unreviewed high assessment look the same as one a clinician has
 * actually judged.
 */
export function RiskPanel({ pregnancyId, canVerify = true }: Props) {
  const risk = useRiskHistory(pregnancyId);
  const review = useReviewRisk(pregnancyId);
  const escalate = useEscalateRisk(pregnancyId);
  const reassess = useReassessRisk(pregnancyId);

  // Same cached query the portal shell already holds, so this is a second
  // reader rather than a second request.
  const org = useOrganization();
  const threshold = org.data
    ? Math.round(Number(org.data.effective_confidence_threshold) * 100)
    : null;

  const current = risk.data?.current ?? null;
  const history = risk.data?.history ?? [];

  return (
    <section className="mc-card">
      <div className="mc-card-head">
        <div>
          <div className="mc-card-title">Risk assessment</div>
          <div className="mc-card-sub">
            {current
              ? assessmentSource(current)
              : "Decision support, reviewed by a clinician"}
          </div>
        </div>
        <div className="mc-actions">
          {/* final_risk_level, not risk_level: this is the level the
              alerting layer acted on, so it is the only honest badge. */}
          {current && <RiskBadge level={current.final_risk_level} />}
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => reassess.mutate()}
            disabled={reassess.isPending}
          >
            <RefreshCw size={13} strokeWidth={2} aria-hidden />
            {reassess.isPending ? "Scoring…" : "Re-score"}
          </button>
        </div>
      </div>

      {reassess.isError && (
        <p
          role="alert"
          className="mc-alert mc-alert-error"
          style={{ margin: "16px 20px 0" }}
        >
          {reassess.error instanceof Error
            ? reassess.error.message
            : "Could not re-score this reading."}
        </p>
      )}
      {risk.isPending ? (
        <div className="mc-card-body" role="status">
          <span className="mc-sr-only">Loading assessment…</span>
          <div aria-hidden="true">
            {[62, 48, 55].map((w) => (
              <Skeleton
                key={w}
                className="h-4"
                style={{ width: `${w}%`, marginBottom: 12 }}
              />
            ))}
            <Skeleton
              style={{
                width: "100%",
                height: 56,
                marginTop: 4,
                borderRadius: "var(--r-control)",
              }}
            />
          </div>
        </div>
      ) : risk.isError ? (
        <EmptyState
          title="Assessment unavailable"
          text="This could not be loaded, so it is not a statement that the patient is low risk. Refresh to try again."
        />
      ) : !current ? (
        <EmptyState
          icon={<ShieldCheck size={20} strokeWidth={1.9} aria-hidden />}
          title="Not assessed yet"
          text="Risk is scored the moment a reading arrives. Record a vital or assign a wearable band, and the first assessment will appear here."
        />
      ) : (
        <>
          <div className="mc-card-body">
            <CategoryList assessment={current} />

            {/* The model was trained region-blind, so an Africa-region
                  Medium is escalated before anything acts on it. Saying so
                  keeps the badge from contradicting the stated confidence.
                  Only `model_level` vs `risk_level` is that adjustment: a
                  final level raised by the safety net is said by RiskBasis
                  below, and was wrongly credited to the adjustment here. */}
            {populationAdjusted(current) && (
              <p className="mc-note-line">
                The model returned{" "}
                <strong>{riskLabel(current.risk_level)}</strong>; this
                hospital&rsquo;s population adjustment raised it to{" "}
                <strong>{riskLabel(current.model_level || null)}</strong>.
              </p>
            )}

            <RiskBasis assessment={current} />

            {current.previous_risk_level &&
              current.previous_risk_level !== current.final_risk_level && (
                <p className="mc-note-line">
                  Changed from{" "}
                  <strong>{riskLabel(current.previous_risk_level)}</strong> to{" "}
                  <strong>{riskLabel(current.final_risk_level)}</strong> on{" "}
                  {formatDateTime(current.assessed_at)}.
                </p>
              )}

            {current.flagged_for_review &&
              outOfRangeInputs(current).length > 0 && (
                <p className="mc-alert mc-alert-notice">
                  <AlertTriangle size={14} strokeWidth={2} aria-hidden />
                  {outOfRangeInputs(current).join(", ")}{" "}
                  {outOfRangeInputs(current).length === 1 ? "is" : "are"}{" "}
                  outside the values the model was trained on, so its confidence
                  does not apply here. The result stands, but a clinician should
                  look again.
                </p>
              )}

            {current.flagged_for_review &&
              outOfRangeInputs(current).length === 0 && (
                <p className="mc-alert mc-alert-notice">
                  <AlertTriangle size={14} strokeWidth={2} aria-hidden />
                  {/* The threshold is a separate fetch by design — the risk
                      endpoint deliberately does not carry it. Naming both
                      numbers turns "flagged" from a verdict into something a
                      clinician can actually judge. */}
                  The model was{" "}
                  {current.confidence
                    ? `${Math.round(Number(current.confidence) * 100)}% sure`
                    : "not sure enough"}
                  {threshold !== null &&
                    `, below this hospital's ${threshold}%`}
                  . The result stands, but a clinician should look again.
                </p>
              )}

            {reassess.data?.detail && !reassess.data.changed && (
              <p className="mc-note-line">{reassess.data.detail}</p>
            )}

            <div className="mc-ai">
              <span className="mc-ai-tag">
                <Brain size={12} strokeWidth={2.3} aria-hidden />
                AI model
              </span>
              <p className="mc-ai-note">
                Produced by the maternal risk model. Decision support only —
                never a diagnosis, and always reviewed by a clinician.
              </p>
            </div>
          </div>

          <div className="mc-card-foot">
            <ReviewControl
              assessment={current}
              canVerify={canVerify}
              pending={review.isPending || escalate.isPending}
              error={review.error ?? escalate.error}
              onReview={(confirmedLevel) =>
                review.mutate({ assessmentId: current.id, confirmedLevel })
              }
              onEscalate={(confirmedLevel) =>
                escalate.mutate({ assessmentId: current.id, confirmedLevel })
              }
            />
          </div>
        </>
      )}

      {history.length > 0 && <RiskHistoryList history={history} />}
    </section>
  );
}

/**
 * The per-vital categories the model reported.
 *
 * A blank category means the vital was not measured, which is not the same as
 * normal — those rows are dropped rather than rendered as reassurance.
 */
function CategoryList({ assessment }: { assessment: RiskAssessment }) {
  const categories = assessmentCategories(assessment);

  if (categories.length === 0) {
    return (
      <p className="mc-note-line">
        No per-vital breakdown was recorded with this assessment. That says the
        model did not report categories — not that every vital was in range.
      </p>
    );
  }

  return (
    <ul className="mc-findings">
      {categories.map(({ label, value }) => (
        <li key={label} className="mc-finding">
          <span className="mc-finding-mark" aria-hidden />
          <span>
            <strong>{label}:</strong> {value}
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A clinician agreeing with the model, or correcting it — then either a
 * plain review, or escalated as a separate triage label. These are two
 * independent choices, not one implying the other: the level (agree vs.
 * correct) and the resolution (review vs. escalate) are separate backend
 * actions (`ReviewRiskView`/`EscalateRiskView`), each still requiring a
 * level either way. There is no bare "acknowledge" — a button that only
 * marked the row as seen would let the queue look attended to without
 * anyone having actually decided anything.
 */
function ReviewControl({
  assessment,
  canVerify,
  pending,
  error,
  onReview,
  onEscalate,
}: {
  assessment: RiskAssessment;
  canVerify: boolean;
  pending: boolean;
  error: unknown;
  onReview: (level: RiskLevel) => void;
  onEscalate: (level: RiskLevel) => void;
}) {
  const [correcting, setCorrecting] = useState(false);
  const [level, setLevel] = useState<RiskLevel>(assessment.final_risk_level);

  if (assessment.verified_at) {
    return (
      <span className="mc-foot-note">
        {assessment.review_status_display} by{" "}
        {assessment.verified_by_name || "a clinician"} on{" "}
        {formatDateTime(assessment.verified_at)}
        {assessment.confirmed_risk_level &&
          assessment.confirmed_risk_level !== assessment.final_risk_level &&
          ` — corrected to ${riskLabel(assessment.confirmed_risk_level)}`}
      </span>
    );
  }

  if (!assessment.needs_review) {
    return (
      <span className="mc-foot-note">
        Assessed {formatDateTime(assessment.assessed_at)}
      </span>
    );
  }

  if (!canVerify) {
    return (
      <span className="mc-foot-note">
        Awaiting clinical review — assessed{" "}
        {formatDateTime(assessment.assessed_at)}
      </span>
    );
  }

  const resolveLevel = correcting ? level : assessment.final_risk_level;

  return (
    <div>
      <div className="mc-row-actions" style={{ flexWrap: "wrap" }}>
        {correcting && (
          <SelectField
            className="mc-input mc-input-sm"
            aria-label="Corrected risk level"
            value={level}
            onChange={(e) => setLevel(e.target.value as RiskLevel)}
          >
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {riskLabel(l)}
              </option>
            ))}
          </SelectField>
        )}

        <button
          type="button"
          className="mc-btn mc-btn-sm"
          onClick={() => onReview(resolveLevel)}
          disabled={pending}
        >
          <Check size={14} strokeWidth={2.2} aria-hidden />
          {pending
            ? "Recording…"
            : correcting
              ? "Mark reviewed"
              : `Mark reviewed — ${riskLabel(assessment.final_risk_level)}`}
        </button>

        <button
          type="button"
          className="mc-btn-ghost mc-btn-sm"
          onClick={() => onEscalate(resolveLevel)}
          disabled={pending}
        >
          <AlertTriangle size={14} strokeWidth={2} aria-hidden />
          {pending ? "Recording…" : "Escalate"}
        </button>

        {correcting ? (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setCorrecting(false)}
            disabled={pending}
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setCorrecting(true)}
            disabled={pending}
          >
            Disagree — correct it
          </button>
        )}
      </div>

      {error instanceof Error && (
        <p className="mc-alert mc-alert-error" style={{ marginTop: 10 }}>
          <AlertTriangle size={14} strokeWidth={2} aria-hidden />
          {error.message}
        </p>
      )}
    </div>
  );
}

/** One compact cell per vital, "—" where that vital was not measured. */
function vitalsCell(reading: VitalReading | null, metric: VitalMetricSpec) {
  if (!reading) return "—";
  const value = vitalValue(reading, metric.field);
  if (value === null) return "—";
  if (metric.secondaryField) {
    const second = vitalValue(reading, metric.secondaryField);
    return `${value}/${second ?? "—"}`;
  }
  return String(value);
}

type VitalMetricSpec = (typeof VITAL_METRICS)[number];

// Blood pressure, heart rate, temperature, glucose, hemoglobin — the five the
// model categorises. Stress and activity scores are inputs too, but they are
// not what a clinician scans a risk history for.
const HISTORY_METRICS = VITAL_METRICS.slice(0, 5);

/**
 * Every assessment, newest first: when it was scored, the vitals it was
 * scored from, and the level that came out. One row per reading, so scrolling
 * down is scrolling back through how this pregnancy's risk has moved.
 */
function RiskHistoryList({ history }: { history: RiskAssessment[] }) {
  return (
    <div style={{ borderTop: "1px solid var(--c-border-soft)" }}>
      <div className="mc-card-body" style={{ paddingBottom: 6 }}>
        <div className="mc-card-title" style={{ fontSize: 14 }}>
          Assessment history
        </div>
        <div className="mc-card-sub">
          The latest {history.length} readings and the risk level each produced
        </div>
      </div>
      <div className="mc-dtable-wrap">
        <table className="mc-dtable">
          <thead>
            <tr>
              <th>Assessed</th>
              {HISTORY_METRICS.map((m) => (
                <th key={m.metric}>
                  {m.short} <span className="mc-unit">({m.unit})</span>
                </th>
              ))}
              <th>Risk</th>
              <th>Review</th>
            </tr>
          </thead>
          <tbody>
            {history.map((entry) => (
              <tr
                key={entry.id}
                className="mc-dtable-row"
                style={{ cursor: "default" }}
              >
                <td style={{ whiteSpace: "nowrap" }}>
                  {formatDateTime(entry.assessed_at)}
                </td>
                {HISTORY_METRICS.map((m) => (
                  <td key={m.metric}>{vitalsCell(entry.reading, m)}</td>
                ))}
                <td>
                  <RiskBadge level={entry.final_risk_level} />
                </td>
                <td className="mc-dtable-sub">
                  {entry.needs_review || entry.verified_at
                    ? entry.review_status_display
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
