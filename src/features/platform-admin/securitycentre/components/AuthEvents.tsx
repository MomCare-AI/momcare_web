"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";

import {
  fmtDate,
  fmtDateTime,
} from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { useAuthEvents } from "@/features/platform-admin/securitycentre/hooks";
import type {
  AuthEvent,
  EventKind,
} from "@/features/platform-admin/securitycentre/types";
import {
  KIND_LABEL,
  portal,
  role,
} from "@/features/platform-admin/securitycentre/words";
import { partial } from "@/features/platform-admin/ui/chartData";
import {
  DataTable,
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  Row,
  RowsWait,
  type Column,
  type DotTone,
} from "@/features/platform-admin/ui/parts";
import { RankBars, ShareRows } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

/** A failed or refused event is marked; a plain sign-in is not. */
const TONE: Partial<Record<EventKind, DotTone>> = {
  login_failed: "medium",
  login_locked_out: "high",
  mfa_failed: "medium",
  refresh_replay: "high",
  ip_refused: "high",
  login_succeeded: "green",
};

const columns: Column<AuthEvent>[] = [
  {
    key: "event",
    label: "Event",
    width: "minmax(0, 1.6fr)",
    cell: (e) => (
      <span className="inline-flex flex-wrap items-center gap-2.5">
        <span
          className="mc-dot"
          data-tone={TONE[e.kind] ?? "soft"}
          style={{ width: 12, height: 12 }}
          aria-hidden
        />
        <b style={{ fontWeight: 500, color: "var(--c-ink)" }}>{e.kind_label}</b>
        {e.reason && (
          <span className="mc-badge mc-badge-neutral">{e.reason}</span>
        )}
      </span>
    ),
  },
  {
    key: "who",
    label: "Account and where from",
    width: "minmax(0, 2.2fr)",
    full: true,
    cell: (e) =>
      [
        e.role ? role(e.role).replace(/s$/, "") : "Unknown account",
        e.portal ? portal(e.portal) : null,
        e.client_type === "mobile"
          ? "Phone"
          : e.client_type === "web"
            ? "Web"
            : null,
        e.ip_prefix ? `Network ${e.ip_prefix}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
  },
  {
    key: "when",
    label: "When",
    width: "minmax(0, 1fr)",
    end: true,
    cell: (e) => fmtDateTime(e.created_at),
  },
];

/** What the events on this page are, and which portals they came through. */
function EventCharts({ rows, total }: { rows: AuthEvent[]; total: number }) {
  const kinds = new Map<
    string,
    { label: string; kind: EventKind; n: number }
  >();
  for (const e of rows) {
    const k = kinds.get(e.kind) ?? { label: e.kind_label, kind: e.kind, n: 0 };
    k.n += 1;
    kinds.set(e.kind, k);
  }
  const portals = new Map<string, number>();
  for (const e of rows)
    portals.set(
      e.portal || "unknown",
      (portals.get(e.portal || "unknown") ?? 0) + 1
    );
  const TONES = ["main", "lime", "ink", "soft", "green", "medium"] as const;
  return (
    <Row>
      <Panel title="What happened" sub={partial(rows.length, total)}>
        <div role="group" aria-label="Events by kind">
          <RankBars
            items={[...kinds.values()]
              .sort((a, b) => b.n - a.n)
              .slice(0, 8)
              .map((k) => ({
                key: k.kind,
                label: k.label,
                value: k.n,
                tone:
                  TONE[k.kind] === "high" || TONE[k.kind] === "medium"
                    ? "medium"
                    : "main",
              }))}
          />
        </div>
      </Panel>
      <Panel title="Through which portal" sub={partial(rows.length, total)}>
        <ShareRows
          label="Events by portal"
          slices={[...portals]
            .sort((a, b) => b[1] - a[1])
            .map(([p, n], i) => ({
              key: p,
              label: portal(p),
              value: n,
              tone: TONES[i % TONES.length],
            }))}
        />
      </Panel>
    </Row>
  );
}

const FAILED = "login_failed,login_locked_out";

/** Sign-in events, newest first. Never an email address or a full network address. */
export function AuthEvents() {
  const [kind, setKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, isFetching, refetch } =
    useAuthEvents({
      kind,
      from,
      to,
      page,
    });
  const today = new Date().toISOString().slice(0, 10);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <PageHeader title="Sign-in events" />

      <FilterBar>
        <SelectField
          className="mc-input"
          aria-label="Kind"
          value={kind}
          onChange={(e) => reset(setKind)(e.target.value)}
        >
          <option value="">All events</option>
          <option value={FAILED}>Failed sign-ins and lock-outs</option>
          {(Object.keys(KIND_LABEL) as EventKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </SelectField>
        <label>
          From
          <input
            type="date"
            className="mc-input"
            max={to || today}
            value={from}
            onChange={(e) => reset(setFrom)(e.target.value)}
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
            onChange={(e) => reset(setTo)(e.target.value)}
          />
        </label>
        {data && (
          <span>
            {fmtDate(data.period.from)} to {fmtDate(data.period.to)} (UTC days).
          </span>
        )}
      </FilterBar>

      {isPending ? (
        <Panel title="What happened">
          <Loader kind="pulse" label="Reading the sign-in log" />
        </Panel>
      ) : data && data.results.length > 0 ? (
        <EventCharts rows={data.results} total={data.count} />
      ) : null}

      <Panel
        title="Every event"
        count={data?.count}
        sub="Newest first. Kept for 90 days unless the retention setting says otherwise."
        flush
      >
        {isPending ? (
          <RowsWait count={6} />
        ) : isError ? (
          <LoadError
            title="Could not load the events"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={ShieldCheck}
            title="No events"
            text="Nothing matches these filters."
          />
        ) : (
          <DataTable
            label="Sign-in events"
            columns={columns}
            rows={data.results}
            keyOf={(e) => e.id}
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
