"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";

import { useUsage } from "@/features/platform-admin/billing/hooks";
import {
  COUNTERS,
  type Counter,
  type UsageRow,
} from "@/features/platform-admin/billing/types";
import {
  COUNTER_LABEL,
  SUBSCRIPTION_STATUS,
  count,
  monthLabel,
  thisMonth,
} from "@/features/platform-admin/billing/words";
import { Pager } from "@/features/platform-admin/components/Pager";
import { partial } from "@/features/platform-admin/ui/chartData";
import {
  DataTable,
  Figures,
  FilterBar,
  LoadError,
  NoChart,
  Nothing,
  OrgDot,
  Panel,
  RowsWait,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { RankBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

import { usedOf } from "../charts";

const amount = (n: number, metric: Counter) =>
  count(n, metric === "storage_mb" ? 2 : 0);

const SHORT: Record<Counter, string> = {
  active_pregnancies: "Pregnancies",
  readings: "Readings",
  ai_calls: "AI calls",
  emails: "Emails",
  storage_mb: "Files, MB",
  staff_seats: "Staff",
};

const columns: Column<UsageRow>[] = [
  {
    key: "hospital",
    label: "Hospital",
    width: "minmax(0, 2.3fr)",
    cell: (r) => (
      <Who
        picture={<OrgDot type="hospital" />}
        name={r.organization_name}
        sub={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {r.plan ?? (
              <span className="mc-badge mc-badge-neutral">No subscription</span>
            )}
            {r.subscription_status && (
              <span
                className={SUBSCRIPTION_STATUS[r.subscription_status].badge}
              >
                {SUBSCRIPTION_STATUS[r.subscription_status].label}
              </span>
            )}
            {r.status === "suspended" && (
              <span className="mc-badge mc-badge-high">Suspended</span>
            )}
          </span>
        }
      />
    ),
  },
  ...COUNTERS.map((metric): Column<UsageRow> => ({
    key: metric,
    label: SHORT[metric],
    width: "minmax(0, 1fr)",
    cell: (r) => {
      const a = usedOf(r, metric);
      if (!a) return "—";
      return (
        <span className="grid justify-items-start gap-0.5">
          <b style={{ fontWeight: 500, color: "var(--c-ink)" }}>
            {amount(a.used, metric)}
          </b>
          {a.included !== null &&
            (a.over_limit ? (
              <span className="mc-badge mc-badge-medium">
                Over {count(a.included)}
              </span>
            ) : (
              <small style={{ fontSize: 13 }}>of {count(a.included)}</small>
            ))}
        </span>
      );
    },
  })),
];

const aiCost = ({ counters: c }: UsageRow) =>
  c.ai_cost_usd
    ? `AI cost reported by the provider: US$ ${c.ai_cost_usd}${
        c.ai_calls_without_cost
          ? ` (${count(c.ai_calls_without_cost)} calls reported none)`
          : ""
      }`
    : c.ai_calls > 0
      ? "The provider reported no AI cost."
      : null;

/** One counter across the hospitals on this page, the most used first. */
function CompareHospitals({
  rows,
  total,
}: {
  rows: UsageRow[];
  total: number;
}) {
  const [metric, setMetric] = useState<Counter>("readings");
  const items = rows
    .flatMap((r) => {
      const a = usedOf(r, metric);
      return a
        ? [{ key: r.organization_id, label: r.organization_name, a }]
        : [];
    })
    .sort((x, y) => y.a.used - x.a.used);
  const sum = items.reduce((n, i) => n + i.a.used, 0);
  const over = items.filter((i) => i.a.over_limit).length;

  return (
    <Panel
      title="Hospitals compared"
      sub={partial(rows.length, total)}
      tools={
        <SelectField
          className="mc-input"
          aria-label="Compare by"
          value={metric}
          onChange={(e) => setMetric(e.target.value as Counter)}
        >
          {COUNTERS.map((c) => (
            <option key={c} value={c}>
              {COUNTER_LABEL[c]}
            </option>
          ))}
        </SelectField>
      }
    >
      <div className="mc-chart-split">
        <Figures
          items={[
            {
              label: COUNTER_LABEL[metric].toLowerCase(),
              value: amount(sum, metric),
            },
            {
              label:
                over === 1
                  ? "hospital over its plan"
                  : "hospitals over their plan",
              value: String(over),
            },
          ]}
        />
        {sum === 0 ? (
          <NoChart>
            No hospital here has any {COUNTER_LABEL[metric].toLowerCase()} for
            this month.
          </NoChart>
        ) : (
          <div role="group" aria-label={`${COUNTER_LABEL[metric]} by hospital`}>
            <RankBars
              key={metric}
              items={items
                .filter((i) => i.a.used > 0)
                .slice(0, 8)
                .map((i) => ({
                  key: i.key,
                  label: i.label,
                  value: i.a.used,
                  tone: i.a.over_limit ? "medium" : "main",
                }))}
              format={(v) => amount(v, metric)}
            />
          </div>
        )}
      </div>
    </Panel>
  );
}

/** One month's usage for every hospital, drawn straight from the records. */
export function UsageList() {
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, isFetching, refetch } = useUsage(
    month,
    page
  );

  return (
    <>
      <PageHeader title="Usage" />

      <FilterBar>
        <label>
          Month
          <input
            type="month"
            className="mc-input"
            max={thisMonth()}
            value={month || data?.month || ""}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {data && (
          <span>
            {monthLabel(data.month)} (UTC calendar month). Stored files and
            staff accounts are counted now, not for the month.
          </span>
        )}
      </FilterBar>

      {isPending ? (
        <Panel title="Hospitals compared">
          <Loader kind="report" label="Counting what was used" />
        </Panel>
      ) : data && data.results.length > 0 ? (
        <CompareHospitals rows={data.results} total={data.count} />
      ) : null}

      <Panel
        title="Every hospital"
        count={data?.count}
        sub="Counted from the records, beside what the plan includes, and stored only when an invoice is issued. Over the plan is shown, never blocked."
        flush
      >
        {isPending ? (
          <RowsWait count={4} />
        ) : isError ? (
          <LoadError
            title="Could not load the usage"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Building2}
            title="No hospitals"
            text="Only approved or suspended hospitals have usage."
          />
        ) : (
          <DataTable
            label="Usage by hospital"
            columns={columns}
            rows={data.results}
            keyOf={(r) => r.organization_id}
            hrefOf={(r) => `/platform/billing/hospitals/${r.organization_id}`}
            nameOf={(r) => r.organization_name}
            below={aiCost}
            busy={isFetching}
          />
        )}
      </Panel>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isFetching}
        />
      )}
    </>
  );
}
