"use client";

import { useState } from "react";
import {
  Archive,
  Check,
  Gauge,
  HeartPulse,
  Package,
  PencilLine,
  Plus,
} from "lucide-react";

import { PlanForm } from "@/features/platform-admin/billing/components/PlanForm";
import { usePlans } from "@/features/platform-admin/billing/hooks";
import type { Counter, Plan } from "@/features/platform-admin/billing/types";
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
import {
  FilterBar,
  LoadError,
  NoteCard,
  Nothing,
  Panel,
  RowsWait,
  Segments,
} from "@/features/platform-admin/ui/parts";
import { PageHeader } from "@/shared/ui/PageHeader";

import s from "./plans.module.css";

const FILTERS: { value: "" | "true" | "false"; label: string }[] = [
  { value: "", label: "All plans" },
  { value: "true", label: "Offered" },
  { value: "false", label: "Retired" },
];

function PlanCard({ plan, onChange }: { plan: Plan; onChange: () => void }) {
  const [currency, amount] = money(plan.monthly_price, plan.currency).split(
    " "
  );
  const included = Object.entries(plan.included) as [Counter, number][];
  return (
    <article className={s.plan} aria-label={plan.name}>
      <header>
        <div>
          <h2>{plan.name}</h2>
          <p>{plan.code}</p>
        </div>
        {plan.is_active ? (
          <span className="mc-badge mc-badge-stable">Offered</span>
        ) : (
          <span className="mc-badge mc-badge-neutral">Retired</span>
        )}
      </header>
      <p className={s.price}>
        <span>{currency}</span> <b className="mc-kpi-number">{amount}</b>{" "}
        <span>a month</span>
      </p>
      {plan.description && <p className={s.about}>{plan.description}</p>}
      <ul className={s.gets}>
        {included.length > 0 ? (
          included.map(([key, n]) => (
            <li key={key}>
              <Check size={17} strokeWidth={2.2} aria-hidden />
              <span>
                <b>{count(n)}</b> {COUNTER_LABEL[key]?.toLowerCase() ?? key}
                {plan.unit_prices[key] &&
                  `, then ${money(plan.unit_prices[key], plan.currency)} each`}
              </span>
            </li>
          ))
        ) : (
          <li>
            <Check size={17} strokeWidth={2.2} aria-hidden />
            <span>No included limits</span>
          </li>
        )}
        {plan.feature_keys.length > 0 && (
          <li>
            <Check size={17} strokeWidth={2.2} aria-hidden />
            <span>
              <b>{plan.feature_keys.length}</b>{" "}
              {plan.feature_keys.length === 1 ? "feature" : "features"}
            </span>
          </li>
        )}
      </ul>
      <footer>
        <span>
          {plan.trial_days > 0
            ? `${plan.trial_days}-day free trial`
            : "No free trial"}
        </span>
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={onChange}
          aria-label={`Change ${plan.name}`}
        >
          <PencilLine size={16} strokeWidth={1.9} aria-hidden />
          Change
        </button>
      </footer>
    </article>
  );
}

/** The plan catalogue, cheapest first. */
export function PlanList() {
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Plan | "new" | null>(null);
  const { notice, show, clear } = useDecisionNotice();
  const { data, isPending, isError, error, isFetching, refetch } = usePlans(
    active,
    page
  );

  return (
    <>
      <PageHeader title="Plans" />

      <FilterBar>
        <Segments
          label="Show"
          options={FILTERS}
          value={active}
          onChange={(next) => {
            setActive(next);
            setPage(1);
          }}
        />
        <button
          type="button"
          className="mc-btn"
          style={{ marginLeft: "auto" }}
          onClick={() => setEditing("new")}
        >
          <Plus size={17} strokeWidth={2} aria-hidden />
          Add a plan
        </button>
      </FilterBar>

      <DecisionNotice message={notice} onClose={clear} />

      {isPending ? (
        <Panel flush>
          <RowsWait count={3} />
        </Panel>
      ) : isError ? (
        <Panel>
          <LoadError
            title="Could not load the plans"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        </Panel>
      ) : data.results.length === 0 ? (
        <Panel>
          <Nothing
            Icon={Package}
            title="No plans"
            text={
              active
                ? "No plan matches this filter."
                : "Add the first plan, then give a hospital a subscription to it."
            }
          />
        </Panel>
      ) : (
        <div className={s.plans}>
          {data.results.map((p) => (
            <PlanCard key={p.id} plan={p} onChange={() => setEditing(p)} />
          ))}
          <NoteCard
            title="What a plan does"
            items={[
              {
                Icon: HeartPulse,
                text: "It never limits care. A hospital over its plan is shown, never blocked.",
              },
              {
                Icon: Gauge,
                text: "Each counter has an included amount and a price for each unit above it.",
              },
              {
                Icon: Archive,
                text: "A retired plan stays with the hospitals already on it. No other hospital can take it.",
              },
            ]}
          />
        </div>
      )}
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
