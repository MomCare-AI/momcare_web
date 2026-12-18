"use client";

import { useState } from "react";

import { BillingTabs } from "@/features/platform-admin/billing/components/BillingTabs";
import { PlanForm } from "@/features/platform-admin/billing/components/PlanForm";
import { usePlans } from "@/features/platform-admin/billing/hooks";
import type { Plan } from "@/features/platform-admin/billing/types";
import {
  COUNTER_LABEL,
  count,
  money,
} from "@/features/platform-admin/billing/words";
import {
  DecisionNotice,
  useDecisionNotice,
} from "@/features/platform-admin/components/DecisionNotice";
import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

const FILTERS = [
  { value: "", label: "All plans" },
  { value: "true", label: "Offered" },
  { value: "false", label: "Retired" },
] as const;

/** The plan catalogue, cheapest first. */
export function PlanList() {
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const { data, isPending, isError, error, isFetching } = usePlans(
    active,
    page
  );

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Billing</h1>
          <p className="mc-sub">
            What a hospital can subscribe to. A plan sets a monthly price, how
            much of each counter is included, and a price for each unit above
            that.
          </p>
        </div>
      </div>
      <BillingTabs />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          alignItems: "flex-end",
          marginBottom: 16,
        }}
      >
        <div>
          <label className="mc-label" htmlFor="plan-filter">
            Show
          </label>
          <SelectField
            id="plan-filter"
            className="mc-input"
            value={active}
            onChange={(e) => {
              setActive(e.target.value as "" | "true" | "false");
              setPage(1);
            }}
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </SelectField>
        </div>
        <button
          type="button"
          className="mc-btn"
          onClick={() => setEditing("new")}
        >
          Add a plan
        </button>
      </div>

      <DecisionNotice message={notice} onClose={clear} />

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the plans"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No plans"
              text={
                active
                  ? "No plan matches this filter."
                  : "Add the first plan, then give a hospital a subscription to it."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((p) => {
              const limits = Object.entries(p.included)
                .map(
                  ([k, v]) =>
                    `${count(v)} ${COUNTER_LABEL[k as keyof typeof COUNTER_LABEL]?.toLowerCase() ?? k}`
                )
                .join(", ");
              return (
                <div
                  key={p.id}
                  className="mc-row"
                  style={{ alignItems: "flex-start" }}
                >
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
                      {p.name}
                      <span className="mc-hint" style={{ margin: 0 }}>
                        {p.code}
                      </span>
                      {p.is_active ? (
                        <span className="mc-badge mc-badge-stable">
                          Offered
                        </span>
                      ) : (
                        <span className="mc-badge mc-badge-neutral">
                          Retired
                        </span>
                      )}
                    </div>
                    {p.description && (
                      <div className="mc-row-meta">{p.description}</div>
                    )}
                    <div className="mc-row-meta" style={{ marginTop: 4 }}>
                      {[
                        `${money(p.monthly_price, p.currency)} a month`,
                        p.trial_days > 0
                          ? `${p.trial_days}-day free trial`
                          : "No free trial",
                        limits ? `Includes ${limits}` : "No included limits",
                        p.feature_keys.length > 0
                          ? `${p.feature_keys.length} ${p.feature_keys.length === 1 ? "feature" : "features"}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mc-btn-ghost"
                    onClick={() => setEditing(p)}
                    aria-label={`Change ${p.name}`}
                  >
                    Change
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
          busy={isFetching}
        />
      )}

      {editing && (
        <PlanForm
          plan={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            const created = editing === "new";
            setEditing(null);
            show(created ? `${saved.name} added.` : `${saved.name} saved.`);
          }}
        />
      )}
    </>
  );
}
