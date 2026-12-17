"use client";

import { useQuery } from "@tanstack/react-query";

import { authFetch } from "@/core/api/authFetch";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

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
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">How the platform lines were chosen</h2>
          <p className="mc-card-sub">
            The fixed table the safety net starts from, with its sources.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {isPending && (
          <div role="status">
            <span className="mc-sr-only">Loading…</span>
            <div aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <Skeleton
                  key={i}
                  className="h-9"
                  style={{
                    width: "100%",
                    marginBottom: 8,
                    borderRadius: "var(--r-control)",
                  }}
                />
              ))}
            </div>
          </div>
        )}
        {error && (
          <p className="mc-alert mc-alert-error">
            {error instanceof Error ? error.message : "Could not load."}
          </p>
        )}
        {data && (
          <>
            <p className="mc-alert mc-alert-notice">{data.disclaimer}</p>
            <p className="mc-hint">{data.overall_rule}</p>
            <div className="mc-dtable-wrap">
              <table className="mc-dtable">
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
            <div className="mc-label" style={{ marginTop: 16 }}>
              Sources
            </div>
            <ul className="mc-hint" style={{ margin: 0, paddingLeft: 18 }}>
              {data.sources.map((s) => (
                <li key={s.key}>
                  {s.citation} — <strong>{s.status}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardBody>
    </Card>
  );
}
