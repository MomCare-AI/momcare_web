"use client";

import { formatDate } from "@/shared/lib/formatDateTime";

import { useReadings } from "../hooks/useMonitoring";

const SOURCE_WORDS: Record<string, string> = {
  lab_report: "lab report",
  manual: "entered by staff",
  device: "from her band",
};

/**
 * Her last hemoglobin, under the empty hemoglobin field of a reading form.
 *
 * The field itself stays empty: a value typed in is a new measurement, and a
 * copied one would look newly measured when it was not. Her risk score already
 * uses this last value for every reading without one, until a new one is
 * entered, so the form says so instead.
 */
export function LastHemoglobin({ pregnancyId }: { pregnancyId: string }) {
  const { data } = useReadings(pregnancyId);
  const last = (data?.results ?? [])
    .filter((r) => r.hemoglobin !== null && r.hemoglobin !== "")
    .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))[0];
  if (!last) return null;
  const value = Number(last.hemoglobin);
  return (
    <span className="mc-hint">
      Her last: <b>{Number.isFinite(value) ? value : last.hemoglobin} g/dL</b> (
      {SOURCE_WORDS[last.source] ?? last.source_display},{" "}
      {formatDate(last.recorded_at)}). Her risk uses it until a new value is
      entered here.
    </span>
  );
}
