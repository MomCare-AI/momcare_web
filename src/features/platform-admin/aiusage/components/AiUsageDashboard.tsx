"use client";

import { useState } from "react";
import {
  CircleDollarSign,
  Gauge,
  Info,
  MessageSquareText,
  Sparkles,
  Type,
  X,
} from "lucide-react";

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
import { fmtDate } from "@/features/platform-admin/components/format";
import {
  Counters,
  DataTable,
  FilterBar,
  LoadError,
  NoteCard,
  Nothing,
  Panel,
  Row,
  Segments,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

import { AiUsageChart } from "./AiUsageChart";

const costText = (f: AiFigures) =>
  f.cost_usd === null
    ? "None reported"
    : f.calls_without_cost > 0
      ? `${usd(f.cost_usd)} (${num(f.calls_without_cost)} reported none)`
      : usd(f.cost_usd);

const columns = (first: string): Column<AiGroup>[] => [
  {
    key: "name",
    label: first,
    width: "minmax(0, 1.8fr)",
    cell: (g) => (
      <b style={{ fontWeight: 500, color: "var(--c-ink)" }}>
        {first === "Day" && g.key ? fmtDate(g.key) : g.label}
      </b>
    ),
  },
  {
    key: "calls",
    label: "Calls",
    width: "minmax(0, 0.7fr)",
    end: true,
    cell: (g) => num(g.calls),
  },
  {
    key: "failed",
    label: "Failed",
    width: "minmax(0, 0.7fr)",
    end: true,
    cell: (g) => num(g.failures),
  },
  {
    key: "tokens",
    label: "Tokens",
    width: "minmax(0, 0.9fr)",
    end: true,
    cell: (g) => num(g.total_tokens),
  },
  {
    key: "cost",
    label: "Cost",
    width: "minmax(0, 1.4fr)",
    end: true,
    full: true,
    cell: costText,
  },
  {
    key: "typical",
    label: "Typical time",
    width: "minmax(0, 0.9fr)",
    end: true,
    cell: (g) => ms(g.latency_ms_p50),
  },
  {
    key: "slowest",
    label: "Slowest tenth",
    width: "minmax(0, 0.9fr)",
    end: true,
    cell: (g) => ms(g.latency_ms_p90),
  },
];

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

  const { data, isPending, isError, error, isFetching, refetch } = useAiUsage({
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

  const totals = data?.totals;
  const group = GROUPS.find((g) => g.value === data?.group_by);

  return (
    <>
      <PageHeader title="AI usage" />

      <FilterBar>
        <Segments
          label="Group by"
          options={[...GROUPS]}
          value={groupBy}
          onChange={setGroupBy}
        />
        <label>
          From
          <input
            type="date"
            className="mc-input"
            max={to || today}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          To
          <input
            type="date"
            className="mc-input"
            min={from || undefined}
            max={today}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <SelectField
          className="mc-input"
          aria-label="Feature"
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
        <input
          maxLength={200}
          size={16}
          className="mc-input"
          aria-label="Model"
          placeholder="All models"
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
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
            <X size={16} strokeWidth={2} aria-hidden />
            Clear filters
          </button>
        )}
      </FilterBar>

      {scope && (
        <p style={{ margin: "0 0 14px" }}>
          Showing only <strong>{scope.label}</strong>.
        </p>
      )}

      {!isError && (
        <Counters
          columns={4}
          items={[
            {
              label: "Calls",
              value: totals && num(totals.calls),
              note: totals && `${num(totals.failures)} failed`,
              Icon: MessageSquareText,
              tone: "main",
            },
            {
              label: "Tokens",
              value: totals && num(totals.total_tokens),
              note:
                totals &&
                `${num(totals.prompt_tokens)} in, ${num(totals.completion_tokens)} out`,
              Icon: Type,
              tone: "lime",
            },
            {
              label: "Cost the provider reported",
              value: totals && usd(totals.cost_usd),
              note:
                totals && totals.calls_without_cost > 0
                  ? `${num(totals.calls_without_cost)} calls reported none`
                  : undefined,
              Icon: CircleDollarSign,
              tone: "ink",
            },
            {
              label: "Typical time",
              value: totals && ms(totals.latency_ms_p50),
              note: totals && `9 in 10 within ${ms(totals.latency_ms_p90)}`,
              Icon: Gauge,
              tone: "soft",
            },
          ]}
        />
      )}

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Adding up the AI calls" />
        </Panel>
      ) : isError ? (
        <Panel>
          <LoadError
            title="Could not load the AI usage"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        </Panel>
      ) : data.groups.length === 0 ? (
        <Panel>
          <Nothing
            Icon={Sparkles}
            title="No AI calls"
            text="Nothing was recorded for these filters."
          />
        </Panel>
      ) : (
        <div style={{ opacity: isFetching ? 0.7 : 1 }}>
          <Row split="side">
            <AiUsageChart data={data} />
            <NoteCard
              title="How this is counted"
              items={data.notes.map((text) => ({ Icon: Info, text }))}
            />
          </Row>
          <Panel
            title={`By ${group?.label.toLowerCase()}`}
            count={data.groups.length}
            sub={
              data.group_by === "organization"
                ? "Open a hospital to see it day by day."
                : undefined
            }
            flush
          >
            <DataTable
              label="AI usage"
              columns={columns(group?.label ?? "Day")}
              rows={
                data.group_by === "day"
                  ? [...data.groups].reverse()
                  : data.groups
              }
              keyOf={(g) => g.key ?? "platform"}
              onOpen={data.group_by === "organization" ? drill : undefined}
              nameOf={(g) => `See ${g.label} by day`}
            />
          </Panel>
        </div>
      )}
    </>
  );
}
