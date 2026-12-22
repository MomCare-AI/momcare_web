"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, Brain, FileText } from "lucide-react";

import { useAISummary } from "@/features/patients/hooks/usePatients";
import type { AISummaryCitation } from "@/features/patients/types";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import s from "./overview.module.css";

interface Props {
  patientId: string;
  /** Jumps to the Readings tab — the honest destination for a "reading"
   *  citation. A "staff" citation instead links to System Governance's
   *  Staff tab, expanded to that specific person (there's no dedicated
   *  per-staff profile page, so that's the closest real destination). */
  onViewReadings?: () => void;
}

interface ContentSegment {
  text: string;
  citation?: AISummaryCitation;
}

/**
 * Splits the summary's prose at each citation's own substring, so the
 * cited value/name can be highlighted inline exactly where it already
 * appears in the sentence — rather than repeating it in a separate list
 * below. Only the first occurrence of a given citation's text is matched;
 * overlapping matches are dropped rather than risk highlighting the wrong
 * span.
 */
function splitByCitations(
  content: string,
  citations: AISummaryCitation[]
): ContentSegment[] {
  if (citations.length === 0) return [{ text: content }];

  const matches = citations
    .map((citation) => {
      const start = citation.text ? content.indexOf(citation.text) : -1;
      return start === -1
        ? null
        : { start, end: start + citation.text.length, citation };
    })
    .filter(
      (m): m is { start: number; end: number; citation: AISummaryCitation } =>
        m !== null
    )
    .sort((a, b) => a.start - b.start);

  const segments: ContentSegment[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start < cursor) continue; // overlaps the previous match — skip
    if (m.start > cursor)
      segments.push({ text: content.slice(cursor, m.start) });
    segments.push({
      text: content.slice(m.start, m.end),
      citation: m.citation,
    });
    cursor = m.end;
  }
  if (cursor < content.length) segments.push({ text: content.slice(cursor) });
  return segments;
}

/**
 * The cached AI Summary (`GET /api/patients/{id}/ai-summary/`) — read-only,
 * on purpose. There is no "Regenerate" button anywhere in this panel: the
 * backend refreshes this on its own triggers (enrollment, every new
 * reading, a periodic cron, deactivation) — see
 * backend/docs/design/2026-09-27-ai-summary-design.md's Triggers section.
 * A manual-refresh button here would be an uncontrolled path to a paid API
 * call with no rate limit, which is exactly what that design avoided.
 *
 * 404 means "no summary generated yet" — a real, expected state for a very
 * new patient before the enrollment trigger has run, rendered as its own
 * empty state, never as an error. A genuine fetch failure gets its own
 * distinct message — this portal's own rule is that "nothing to show" and
 * "we couldn't find out" must never look the same.
 *
 * Citations highlight inline, in place, rather than as a separate list —
 * each one is a real value/name the content already mentions, computed
 * once at generation time by the backend's own `_build_citations()`; a
 * value the text never mentions simply produces no citation, never a
 * guessed one.
 */
export function AISummaryPanel({ patientId, onViewReadings }: Props) {
  const summaryQuery = useAISummary(patientId);
  const router = useRouter();

  return (
    <section
      className={`mc-chart mc-chart-now ${s.summary}`}
      aria-label="AI summary"
    >
      <div className="mc-chart-head">
        <h2 className="mc-chart-title">AI summary</h2>
        <span className={s.summaryIcon} aria-hidden>
          <Brain size={20} strokeWidth={1.8} />
        </span>
      </div>
      {summaryQuery.isPending ? (
        <Loader kind="chat" size="sm" label="Loading the summary" />
      ) : summaryQuery.isError ? (
        <EmptyState
          icon={<AlertCircle size={18} strokeWidth={1.9} aria-hidden />}
          title="AI summary unavailable"
          text="It could not be loaded, which does not mean there is none. Refresh to try again."
        />
      ) : summaryQuery.data === null ? (
        <EmptyState
          icon={<FileText size={18} strokeWidth={1.9} aria-hidden />}
          title="No summary yet"
          text="One is written on its own once there is something to sum up."
        />
      ) : (
        <>
          <p className={s.summaryText}>
            {splitByCitations(
              summaryQuery.data.content,
              summaryQuery.data.citations
            ).map((segment, i) => {
              // A reading opens the Readings page; a name opens that person
              // in Governance, since staff have no page of their own.
              const go =
                segment.citation?.type === "reading"
                  ? onViewReadings
                  : segment.citation?.type === "staff"
                    ? () =>
                        router.push(
                          `/dashboard/governance?tab=staff&staff=${segment.citation!.id}`
                        )
                    : undefined;
              return go ? (
                <button
                  key={i}
                  type="button"
                  className={s.citation}
                  onClick={go}
                >
                  {segment.text}
                </button>
              ) : (
                segment.text
              );
            })}
          </p>
          <p className={s.summaryNote}>
            Decision support only, never a diagnosis. Written{" "}
            {formatDateTime(summaryQuery.data.generated_at)} by{" "}
            {summaryQuery.data.model_used}.
            {summaryQuery.data.citations.length > 0 &&
              " Underlined words open where they come from."}
          </p>
        </>
      )}
    </section>
  );
}
