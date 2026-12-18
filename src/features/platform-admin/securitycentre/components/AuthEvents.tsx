"use client";

import { useState } from "react";

import { fmtDateTime } from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { SecurityTabs } from "@/features/platform-admin/securitycentre/components/SecurityTabs";
import { useAuthEvents } from "@/features/platform-admin/securitycentre/hooks";
import type { EventKind } from "@/features/platform-admin/securitycentre/types";
import {
  KIND_LABEL,
  portal,
  role,
} from "@/features/platform-admin/securitycentre/words";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

const FAILED = "login_failed,login_locked_out";

/** Sign-in events, newest first. Never an email address or a full network address. */
export function AuthEvents() {
  const [kind, setKind] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, isFetching } = useAuthEvents({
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
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Security</h1>
          <p className="mc-sub">
            Every sign-in event in the period, newest first. They are kept for
            90 days unless the retention setting says otherwise.
          </p>
        </div>
      </div>
      <SecurityTabs />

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
          <label className="mc-label" htmlFor="ev-kind">
            Kind
          </label>
          <SelectField
            id="ev-kind"
            className="mc-input"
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
        </div>
        <div>
          <label className="mc-label" htmlFor="ev-from">
            From
          </label>
          <input
            id="ev-from"
            type="date"
            className="mc-input"
            max={to || today}
            value={from}
            onChange={(e) => reset(setFrom)(e.target.value)}
          />
        </div>
        <div>
          <label className="mc-label" htmlFor="ev-to">
            To
          </label>
          <input
            id="ev-to"
            type="date"
            className="mc-input"
            min={from || undefined}
            max={today}
            value={to}
            onChange={(e) => reset(setTo)(e.target.value)}
          />
        </div>
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={6} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the events"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No events"
              text="Nothing matches these filters."
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((e) => (
              <div key={e.id} className="mc-row">
                <div className="mc-row-main">
                  <div
                    className="mc-row-title"
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    {e.kind_label}
                    {e.reason && (
                      <span className="mc-badge mc-badge-neutral">
                        {e.reason}
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    {[
                      e.role
                        ? role(e.role).replace(/s$/, "")
                        : "Unknown account",
                      e.portal ? portal(e.portal) : null,
                      e.client_type === "mobile"
                        ? "Phone"
                        : e.client_type === "web"
                          ? "Web"
                          : null,
                      e.ip_prefix ? `Network ${e.ip_prefix}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <span className="mc-hint" style={{ margin: 0 }}>
                  {fmtDateTime(e.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
      {data && (
        <>
          <p className="mc-hint" style={{ marginTop: 10 }}>
            {data.period.from} to {data.period.to} (UTC days).
          </p>
          <Pager
            page={data.page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={setPage}
            busy={isFetching}
          />
        </>
      )}
    </>
  );
}
