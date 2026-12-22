"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";

import { authFetch } from "@/core/api/authFetch";
import { Panel } from "@/features/reports/components/Panel";
import { Loader } from "@/shared/ui/Loader";
import s from "./bounds.module.css";

interface ReferenceMetric {
  metric: string;
  label: string;
  unit: string;
  normal_min: number | null;
  normal_max: number | null;
  severe_low: number | null;
  severe_high: number | null;
  severe_high_operator: ">=" | ">";
  notes: string;
}

interface Reference {
  levels: Record<string, string>;
  overall_rule: string;
  metrics: ReferenceMetric[];
  sources: { key: string; citation: string; detail: string; status: string }[];
  disclaimer: string;
}

async function getReference(): Promise<Reference> {
  const res = await authFetch("/api/meta/safety-thresholds/");
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Could not load the reference (${res.status}).`);
  return body as Reference;
}

const range = (min: number | null, max: number | null) =>
  min === null && max === null ? "—" : `${min ?? "—"} to ${max ?? "—"}`;

/**
 * The platform's own table, as the server publishes it: every line and where
 * it came from, with how far each source was checked. Shown as published,
 * including the disclaimer that it is not obstetrician-reviewed.
 */
export function SafetyNetReference() {
  const { data, isPending, error } = useQuery({
    queryKey: ["meta", "safety-thresholds"],
    queryFn: getReference,
    staleTime: 60 * 60 * 1000,
  });

  return (
    <Panel
      title="How the platform lines were chosen"
      note="The fixed table the safety net starts from, with its sources."
    >
      {isPending && <Loader size="sm" label="Loading the reference" />}
      {error && (
        <p className="mc-alert mc-alert-error" role="alert">
          {error instanceof Error ? error.message : "Could not load."}
        </p>
      )}
      {data && (
        <>
          <p className="mc-alert mc-alert-notice" style={{ marginTop: 0 }}>
            {data.disclaimer}
          </p>
          <p className="mc-hint" style={{ fontSize: 14.5 }}>
            {data.overall_rule}
          </p>
          <details className={s.reference}>
            <summary>
              The table and its sources
              <ChevronDown size={16} strokeWidth={1.9} aria-hidden />
            </summary>
            <div className="mc-dtable-wrap">
              <table className="mc-dtable" aria-label="Platform lines">
                <thead>
                  <tr>
                    <th>Measure</th>
                    <th>Platform normal range</th>
                    <th>Urgent</th>
                  </tr>
                </thead>
                <tbody>
                  {data.metrics.map((m) => (
                    <tr key={m.metric}>
                      <td>
                        {m.label} <span className="mc-unit">({m.unit})</span>
                      </td>
                      <td>{range(m.normal_min, m.normal_max)}</td>
                      <td>
                        {m.severe_low !== null && `below ${m.severe_low}`}
                        {m.severe_low !== null &&
                          m.severe_high !== null &&
                          " or "}
                        {m.severe_high !== null &&
                          `${m.severe_high_operator === ">=" ? "at or above" : "above"} ${m.severe_high}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Sources</h3>
            <ol>
              {data.sources.map((x) => (
                <li key={x.key}>
                  {x.citation} — <strong>{x.status}</strong>
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
    </Panel>
  );
}
