"use client";

import { useState } from "react";

import { useAiUsage } from "@/features/platform-admin/aiusage/hooks";
import type {
  AiFigures,
  AiGroup,
  AiGroupBy,
} from "@/features/platform-admin/aiusage/types";
import {
  FEATURES,
  GROUPS,
  ms,
  num,
  usd,
} from "@/features/platform-admin/aiusage/words";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div
      style={{
        border: "1px solid var(--c-border, #e2e8f0)",
        borderRadius: 12,
        padding: "12px 14px",
        minWidth: 150,
        flex: "1 1 150px",
      }}
    >
      <div className="mc-hint" style={{ margin: 0 }}>
        {label}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 2 }}>{value}</div>
      {hint && (
        <div className="mc-hint" style={{ margin: "2px 0 0" }}>
          {hint}
        </div>
      )}
    </div>
  );
}

const costText = (f: AiFigures) =>
  f.cost_usd === null
    ? "None reported"
    : f.calls_without_cost > 0
      ? `${usd(f.cost_usd)} (${num(f.calls_without_cost)} reported none)`
      : usd(f.cost_usd);

/** AI calls, tokens, the provider's reported cost and speed, by day, hospital, feature or model. */
export function AiUsageDashboard() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [groupBy, setGroupBy] = useState<AiGroupBy>("day");
  const [feature, setFeature] = useState("");
  const [model, setModel] = useState("");
  // Drilled into one hospital (or the platform's own calls) from the hospital view.
  const [scope, setScope] = useState<{ id: string; label: string } | null>(
    null
  );
  const debouncedModel = useDebouncedValue(model, 300);

  const { data, isPending, isError, error, isFetching } = useAiUsage({
    from,
    to,
    organization: scope?.id ?? "",
    feature,
    model: debouncedModel,
    group_by: groupBy,
  });

  const today = new Date().toISOString().slice(0, 10);
  const drill = (g: AiGroup) => {
    setScope({ id: g.key ?? "platform", label: g.label });
    setGroupBy("day");
  };

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">AI usage</h1>
          <p className="mc-sub">
            How much the platform asks the AI provider, what it reported
            charging, and how long it took. Only counts are kept: no prompt and
            no answer is ever stored. Days are UTC days; the default is the last
            30.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "flex-end",
          marginBottom: 16,
        }}
      >
        <div>
          <label className="mc-label" htmlFor="ai-from">
            From
          </label>
          <input
            id="ai-from"
            type="date"
            className="mc-input"
            max={to || today}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="ai-to">
            To
          </label>
          <input
            id="ai-to"
            type="date"
            className="mc-input"
            min={from || undefined}
            max={today}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="ai-group">
            Group by
          </label>
          <SelectField
            id="ai-group"
            className="mc-input"
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as AiGroupBy)}
          >
            {GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="ai-feature">
            Feature
          </label>
          <SelectField
            id="ai-feature"
            className="mc-input"
            value={feature}
            onChange={(e) => setFeature(e.target.value)}
          >
            <option value="">All features</option>
            {FEATURES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </SelectField>
        </div>
        <div>
          <label className="mc-label" htmlFor="ai-model">
            Model
          </label>
          <input
            maxLength={200}
            id="ai-model"
            className="mc-input"
            placeholder="All models"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          />
        </div>
        {(from || to || feature || model || scope) && (
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={() => {
              setFrom("");
              setTo("");
              setFeature("");
              setModel("");
              setScope(null);
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {scope && (
        <p className="mc-hint" style={{ marginBottom: 12 }}>
          Showing only <strong>{scope.label}</strong>.
        </p>
      )}

      {isPending ? (
        <Card>
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        </Card>
      ) : isError ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Could not load the AI usage"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        </Card>
      ) : (
        <div style={{ opacity: isFetching ? 0.7 : 1 }}>
          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 18,
            }}
          >
            <Tile
              label="Calls"
              value={num(data.totals.calls)}
              hint={`${num(data.totals.failures)} failed`}
            />
            <Tile
              label="Tokens"
              value={num(data.totals.total_tokens)}
              hint={`${num(data.totals.prompt_tokens)} in, ${num(data.totals.completion_tokens)} out`}
            />
            <Tile
              label="Cost the provider reported"
              value={usd(data.totals.cost_usd)}
              hint={
                data.totals.calls_without_cost > 0
                  ? `${num(data.totals.calls_without_cost)} calls reported none`
                  : undefined
              }
            />
            <Tile
              label="Typical speed"
              value={ms(data.totals.latency_ms_p50)}
              hint={`9 in 10 within ${ms(data.totals.latency_ms_p90)}`}
            />
          </div>

          <Card>
            <CardHeader>
              <div>
                <h2 className="mc-card-title">
                  By{" "}
                  {GROUPS.find(
                    (g) => g.value === data.group_by
                  )?.label.toLowerCase()}
                </h2>
                <p className="mc-card-sub">
                  {data.period.from} to {data.period.to} (UTC days)
                </p>
              </div>
            </CardHeader>
            {data.groups.length === 0 ? (
              <CardBody>
                <EmptyState
                  title="No AI calls"
                  text="Nothing was recorded for these filters."
                />
              </CardBody>
            ) : (
              <div className="mc-rows">
                {data.groups.map((g) => (
                  <div key={g.key ?? "platform"} className="mc-row">
                    <div className="mc-row-main">
                      <div className="mc-row-title">{g.label}</div>
                      <div className="mc-row-meta">
                        {[
                          `${num(g.calls)} calls`,
                          g.failures > 0 ? `${num(g.failures)} failed` : null,
                          `${num(g.total_tokens)} tokens`,
                          `Cost ${costText(g)}`,
                          `${ms(g.latency_ms_p50)} typical, ${ms(g.latency_ms_p90)} slowest tenth`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>
                    {data.group_by === "organization" && (
                      <button
                        type="button"
                        className="mc-btn-ghost mc-btn-sm"
                        aria-label={`See ${g.label} by day`}
                        onClick={() => drill(g)}
                      >
                        See by day
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <ul className="mc-hint" style={{ marginTop: 14, paddingLeft: 18 }}>
            {data.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
