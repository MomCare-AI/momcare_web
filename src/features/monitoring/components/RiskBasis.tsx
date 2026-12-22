import { formatDate } from "@/shared/lib/formatDateTime";
import type { RiskAssessment, RiskLevel } from "../types";
import { riskLabel } from "../types";

const SOURCE_TEXT: Record<string, string> = {
  model: "model",
  safety_net: "safety net",
  both: "model and safety net",
};

const BOUND_TEXT: Record<string, string> = {
  platform: "platform range",
  organization: "this hospital's range",
  location: "this branch's range",
  patient: "this patient's own range",
};

function levelText(level: RiskLevel | "" | undefined, blank: string): string {
  return level ? riskLabel(level) : blank;
}

/**
 * How the level shown was reached: what the model said, what the guideline
 * safety net said, and which measurements the net flagged. Plain wording; the
 * net's lines are guideline-based and not reviewed by an obstetrician, so this
 * explains a result but never certifies it. A missing value is stated as
 * missing, never as normal.
 */
export function RiskBasis({ assessment }: { assessment: RiskAssessment }) {
  const reasons = assessment.safety_net_reasons ?? [];
  const missing = assessment.missing_metrics ?? [];
  // Rows scored before the safety net existed carry none of these fields.
  const hasBasis =
    assessment.final_source ||
    assessment.model_level ||
    assessment.safety_net_level ||
    reasons.length > 0;
  if (!hasBasis) return null;

  return (
    <div className="mc-note-line" data-testid="risk-basis">
      <div>
        <strong>Model:</strong>{" "}
        {levelText(assessment.model_level, "could not score")} ·{" "}
        <strong>Safety net:</strong>{" "}
        {levelText(assessment.safety_net_level, "nothing it could check")}
        {assessment.final_source &&
          ` · Decided by: ${SOURCE_TEXT[assessment.final_source] ?? assessment.final_source}`}
      </div>
      {reasons.length > 0 && (
        <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
          {reasons.map((r) => (
            <li key={`${r.metric}-${r.rule}`}>
              {r.label} {r.value} {r.unit} is {r.band.replace(/_/g, " ")} (
              {riskLabel(r.level)}) by{" "}
              {BOUND_TEXT[r.bound_source] ?? r.bound_source}
              {r.carried_forward && r.measured_at
                ? `, measured ${formatDate(r.measured_at)} and carried forward`
                : ""}
              .
            </li>
          ))}
        </ul>
      )}
      {assessment.completeness && assessment.completeness !== "complete" && (
        <div style={{ marginTop: 6 }}>
          {assessment.completeness === "none"
            ? "No measurement could be checked."
            : "Some measurements were missing, so this is not a full check."}
        </div>
      )}
      {missing.length > 0 && (
        <div style={{ marginTop: 6 }}>
          The model filled in: {missing.join(", ").replace(/_/g, " ")}. Record
          them for a fuller result. Decision support, not a diagnosis.
        </div>
      )}
    </div>
  );
}
