import { ApiError } from "@/core/api/request";
import { zonedInputToIso } from "@/shared/lib/zoned";

import type {
  FollowUpOutcome,
  Instrument,
  Screening,
  ScreeningInput,
  SeverityBand,
} from "./types";

export const NOTE_MAX = 2000;
/** The server takes a screening asked up to 30 days ago and up to 5 minutes ahead (a slow clock). */
export const PAST_DAYS = 30;
export const AHEAD_MS = 5 * 60_000;

export const FEATURE_OFF_TEXT =
  "Mental health screening is switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

/** Not a diagnosis, not reviewed by a specialist: said wherever a score is shown. */
export const NOT_A_DIAGNOSIS = "A screening result, not a diagnosis.";

export const FOLLOW_UP_OUTCOMES: { value: FollowUpOutcome; label: string }[] = [
  { value: "contacted", label: "She was contacted" },
  { value: "referred", label: "She was referred" },
  { value: "already_in_care", label: "Already in care" },
  { value: "declined", label: "She declined help" },
  { value: "no_further_action", label: "No further action" },
];

export const outcomeLabel = (v: string, display?: string) =>
  FOLLOW_UP_OUTCOMES.find((o) => o.value === v)?.label ?? (display || v);

export const SEVERITY_LABEL: Record<SeverityBand, string> = {
  minimal: "Minimal",
  mild: "Mild",
  moderate: "Moderate",
  moderately_severe: "Moderately severe",
  severe: "Severe",
};

export const MODE_LABEL = {
  interview: "Asked at a visit",
  self: "Completed in her app",
} as const;

/** What was chosen so far: question number → the option's index. */
export type Chosen = Record<number, number | undefined>;

/** The first problem with a screening before it is sent, or null. */
export function screeningProblem(
  instrument: Instrument | undefined,
  chosen: Chosen,
  completedAt: string,
  zone: string | null,
  now: number = Date.now()
): string | null {
  if (!instrument) return "Choose the questionnaire.";
  for (const item of instrument.items) {
    if (item.required && chosen[item.number] === undefined)
      return `Answer question ${item.number}.`;
  }
  if (!completedAt) return "Say when it was asked.";
  const iso = zonedInputToIso(completedAt, zone);
  if (!iso) return "Enter when it was asked as a date and a time.";
  const at = new Date(iso).getTime();
  if (at > now + AHEAD_MS)
    return "The time it was asked cannot be in the future.";
  if (at < now - PAST_DAYS * 86_400_000)
    return `A screening can be recorded up to ${PAST_DAYS} days after it was asked.`;
  return null;
}

/** The answers in question order. An optional last question left unanswered is simply not sent. */
export function buildScreening(
  instrument: Instrument,
  chosen: Chosen,
  completedAt: string,
  zone: string | null
): ScreeningInput {
  const answers: number[] = [];
  for (const item of instrument.items) {
    const index = chosen[item.number];
    if (index === undefined) break;
    answers.push(index);
  }
  return {
    instrument: instrument.code,
    answers,
    language: "en",
    completed_at: zonedInputToIso(completedAt, zone) as string,
  };
}

export const scoreText = (s: Pick<Screening, "total_score" | "max_score">) =>
  `Score ${s.total_score} of ${s.max_score}`;

export const lineText = (s: Pick<Screening, "interpretation">) =>
  s.interpretation.above_threshold
    ? `At or above the follow-up line (${s.interpretation.threshold})`
    : `Below the follow-up line (${s.interpretation.threshold})`;

export function followUpProblem(outcome: string, note: string): string | null {
  if (!outcome) return "Choose what was done.";
  if (note.length > NOTE_MAX)
    return `The note is at most ${NOTE_MAX} characters.`;
  return null;
}

export function buildFollowUp(outcome: FollowUpOutcome, note: string) {
  const out: { outcome: FollowUpOutcome; note?: string } = { outcome };
  if (note.trim()) out.note = note.trim();
  return out;
}

/** After saving: the score in words, and the one thing that cannot wait. */
export function savedText(s: Screening): string {
  const base = `${s.instrument_name} saved: ${scoreText(s).toLowerCase()}. ${lineText(s)}. ${NOT_A_DIAGNOSIS}`;
  return s.interpretation.self_harm_answered
    ? `${base} Her answer to the question about harming herself raised a High alert.`
    : base;
}

/** One screening on the chart: its score against its own line, on its own scale. */
export interface ScorePoint {
  key: string;
  at: string;
  score: number;
  max: number;
  threshold: number;
  above: boolean;
}

/** The questionnaires among these screenings, newest first, each once. */
export function instrumentsIn(
  list: Pick<Screening, "instrument" | "instrument_name" | "completed_at">[]
): { code: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const s of [...list].sort((a, b) =>
    b.completed_at.localeCompare(a.completed_at)
  ))
    if (!seen.has(s.instrument)) seen.set(s.instrument, s.instrument_name);
  return [...seen.entries()].map(([code, name]) => ({ code, name }));
}

/** One questionnaire's screenings, oldest first. A PHQ-9 and an EPDS are never drawn on one scale. */
export function scorePoints(
  list: Screening[],
  instrument: string
): ScorePoint[] {
  return list
    .filter((s) => s.instrument === instrument)
    .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
    .map((s) => ({
      key: s.id,
      at: s.completed_at,
      score: s.total_score,
      max: s.max_score,
      threshold: s.interpretation.threshold,
      above: s.interpretation.above_threshold,
    }));
}
