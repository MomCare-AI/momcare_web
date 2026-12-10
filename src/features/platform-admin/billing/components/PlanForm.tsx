"use client";

import { useState } from "react";

import { useSavePlan } from "@/features/platform-admin/billing/hooks";
import {
  checkPlanForm,
  emptyPlanForm,
  fromPlanForm,
  planChanges,
  toPlanForm,
  type PlanFormValues,
} from "@/features/platform-admin/billing/planFields";
import {
  COUNTERS,
  type Currency,
  type Plan,
} from "@/features/platform-admin/billing/types";
import { COUNTER_LABEL } from "@/features/platform-admin/billing/words";
import { PlatformApiError } from "@/features/platform-admin/api";
import { useFeatureCatalogue } from "@/features/platform-admin/switches/hooks";
import { Modal } from "@/shared/ui/Modal";

/** Adds a plan, or changes one. A price change applies to invoices issued from now on; issued ones stay as they were. */
export function PlanForm({
  plan,
  onClose,
  onSaved,
}: {
  /** Omit to add a plan. */
  plan?: Plan;
  onClose: () => void;
  onSaved: (saved: Plan) => void;
}) {
  const save = useSavePlan();
  const catalogue = useFeatureCatalogue();
  const [values, setValues] = useState<PlanFormValues>(() =>
    plan ? toPlanForm(plan) : emptyPlanForm()
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof PlanFormValues>(k: K, v: PlanFormValues[K]) =>
    setValues((s) => ({ ...s, [k]: v }));
  const setMap = (
    group: "included" | "unit_prices",
    counter: (typeof COUNTERS)[number],
    v: string
  ) => setValues((s) => ({ ...s, [group]: { ...s[group], [counter]: v } }));

  const toggleFeature = (key: string, on: boolean) =>
    setValues((s) => ({
      ...s,
      feature_keys: on
        ? [...new Set([...s.feature_keys, key])]
        : s.feature_keys.filter((k) => k !== key),
    }));

  const show = (name: string) =>
    (errors[name] ?? []).map((m) => (
      <span key={m} className="mc-field-error">
        {m}
      </span>
    ));

  const submit = async () => {
    const problems = checkPlanForm(values, !plan);
    if (Object.keys(problems).length > 0) {
      setErrors(
        Object.fromEntries(Object.entries(problems).map(([k, m]) => [k, [m]]))
      );
      setError("Some fields need another look.");
      return;
    }
    const input = fromPlanForm(values);
    const patch = plan ? planChanges(plan, input) : undefined;
    if (plan && patch && Object.keys(patch).length === 0) {
      setErrors({});
      setError("Change something first.");
      return;
    }
    setErrors({});
    setError(null);
    try {
      onSaved(await save.mutateAsync({ id: plan?.id, input, patch }));
    } catch (e) {
      if (e instanceof PlatformApiError && Object.keys(e.fields).length > 0) {
        setErrors(e.fields);
        setError("Some fields need another look.");
      } else {
        setError(
          e instanceof Error ? e.message : "The plan could not be saved."
        );
      }
    }
  };

  const switchable = (catalogue.data?.results ?? []).filter((f) => !f.locked);

  return (
    <Modal
      open
      onClose={onClose}
      title={plan ? `Change ${plan.name}` : "Add a plan"}
      subtitle="A plan names a monthly price and how much of each thing is included. Limits are shown beside usage and never enforced: billing does not limit care."
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div className="mc-grid-even">
          <div>
            <label className="mc-label" htmlFor="plan-name">
              Name
            </label>
            <input
              id="plan-name"
              className="mc-input"
              maxLength={100}
              value={values.name}
              onChange={(e) => set("name", e.target.value)}
            />
            {show("name")}
          </div>
          <div>
            <label className="mc-label" htmlFor="plan-code">
              Code
            </label>
            <input
              id="plan-code"
              className="mc-input"
              maxLength={40}
              disabled={Boolean(plan)}
              value={values.code}
              onChange={(e) => set("code", e.target.value)}
            />
            <span className="mc-hint">
              {plan
                ? "The code never changes: subscriptions find the plan by it."
                : "Short and unique, for example district-premium."}
            </span>
            {show("code")}
          </div>
        </div>

        <div>
          <label className="mc-label" htmlFor="plan-description">
            Description
          </label>
          <textarea
            id="plan-description"
            className="mc-input"
            rows={2}
            maxLength={500}
            value={values.description}
            onChange={(e) => set("description", e.target.value)}
          />
          {show("description")}
        </div>

        <div className="mc-grid-even">
          <div>
            <label className="mc-label" htmlFor="plan-price">
              Monthly price
            </label>
            <input
              maxLength={12}
              id="plan-price"
              className="mc-input"
              inputMode="decimal"
              value={values.monthly_price}
              onChange={(e) => set("monthly_price", e.target.value)}
            />
            {show("monthly_price")}
          </div>
          <div>
            <label className="mc-label" htmlFor="plan-currency">
              Currency
            </label>
            <select
              id="plan-currency"
              className="mc-input"
              value={values.currency}
              onChange={(e) => set("currency", e.target.value as Currency)}
            >
              <option value="PKR">PKR</option>
              <option value="USD">USD</option>
            </select>
            {show("currency")}
          </div>
          <div>
            <label className="mc-label" htmlFor="plan-trial">
              Free trial (days)
            </label>
            <input
              maxLength={4}
              id="plan-trial"
              className="mc-input"
              inputMode="numeric"
              value={values.trial_days}
              onChange={(e) => set("trial_days", e.target.value)}
            />
            {show("trial_days")}
          </div>
        </div>

        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="mc-label">Included and priced</legend>
          <span className="mc-hint" style={{ marginBottom: 8 }}>
            For each counter: how much is included each month, and the price of
            each unit above that. Leave the price blank and the counter is not
            charged; leave the included amount blank and there is no limit.
          </span>
          <div style={{ display: "grid", gap: 10 }}>
            {COUNTERS.map((c) => (
              <div
                key={c}
                style={{
                  display: "grid",
                  gap: 10,
                  gridTemplateColumns: "minmax(140px, 1.2fr) 1fr 1fr",
                  alignItems: "start",
                }}
              >
                <div style={{ paddingTop: 10, fontWeight: 500 }}>
                  {COUNTER_LABEL[c]}
                </div>
                <div>
                  <input
                    maxLength={12}
                    className="mc-input"
                    inputMode="numeric"
                    aria-label={`Included ${COUNTER_LABEL[c]}`}
                    placeholder="Included"
                    value={values.included[c]}
                    onChange={(e) => setMap("included", c, e.target.value)}
                  />
                  {show(`included.${c}`)}
                </div>
                <div>
                  <input
                    maxLength={12}
                    className="mc-input"
                    inputMode="decimal"
                    aria-label={`Price per extra unit of ${COUNTER_LABEL[c]}`}
                    placeholder="Price per extra"
                    value={values.unit_prices[c]}
                    onChange={(e) => setMap("unit_prices", c, e.target.value)}
                  />
                  {show(`unit_prices.${c}`)}
                </div>
              </div>
            ))}
          </div>
          {show("included")}
          {show("unit_prices")}
        </fieldset>

        <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
          <legend className="mc-label">Features it is sold with</legend>
          <span className="mc-hint" style={{ marginBottom: 8 }}>
            A record of what the plan promises. It does not switch anything on:
            features are switched one hospital at a time.
          </span>
          {catalogue.isPending ? (
            <span className="mc-hint">Loading the features…</span>
          ) : catalogue.isError ? (
            <span className="mc-field-error">
              The feature list could not be loaded.
            </span>
          ) : (
            <div style={{ display: "grid", gap: 6 }}>
              {switchable.map((f) => (
                <label key={f.key} className="mc-check">
                  <input
                    type="checkbox"
                    checked={values.feature_keys.includes(f.key)}
                    onChange={(e) => toggleFeature(f.key, e.target.checked)}
                  />
                  {f.label}
                </label>
              ))}
            </div>
          )}
          {show("feature_keys")}
        </fieldset>

        <div>
          <label className="mc-check" htmlFor="plan-active">
            <input
              id="plan-active"
              type="checkbox"
              checked={values.is_active}
              onChange={(e) => set("is_active", e.target.checked)}
            />
            Offered to hospitals
          </label>
          <span className="mc-hint">
            Untick to retire it. A retired plan cannot be newly assigned;
            hospitals already on it keep it.
          </span>
          {show("is_active")}
        </div>
      </div>

      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: 10,
          marginTop: 18,
        }}
      >
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn"
          disabled={save.isPending}
          onClick={() => void submit()}
        >
          {save.isPending ? "Saving…" : plan ? "Save changes" : "Add plan"}
        </button>
      </div>
    </Modal>
  );
}
