"use client";

import { useState } from "react";

import { PlatformApiError } from "@/features/platform-admin/api";
import {
  usePlans,
  useSetSubscription,
} from "@/features/platform-admin/billing/hooks";
import {
  hasSubscription,
  type HospitalBilling,
  type SubscriptionInput,
  type SubscriptionStatus,
} from "@/features/platform-admin/billing/types";
import { SUBSCRIPTION_STATUS } from "@/features/platform-admin/billing/words";
import { Modal } from "@/shared/ui/Modal";

const STATUSES: SubscriptionStatus[] = [
  "trialing",
  "active",
  "past_due",
  "cancelled",
];

/** Gives a hospital a plan, or changes its plan, status or dates. Changing it never changes what the hospital can do. */
export function SubscriptionForm({
  billing,
  onClose,
  onSaved,
}: {
  billing: HospitalBilling;
  onClose: () => void;
  onSaved: () => void;
}) {
  const current = hasSubscription(billing) ? billing : null;
  const set = useSetSubscription(billing.organization_id);
  const plans = usePlans("", 1);
  const [plan, setPlan] = useState(current?.plan.code ?? "");
  const [status, setStatus] = useState<SubscriptionStatus>(
    current?.status ?? "trialing"
  );
  const [trialEnds, setTrialEnds] = useState(current?.trial_ends_on ?? "");
  const [start, setStart] = useState(current?.current_period_start ?? "");
  const [end, setEnd] = useState(current?.current_period_end ?? "");
  const [email, setEmail] = useState(current?.billing_email ?? "");
  const [notes, setNotes] = useState(current?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);

  // A retired plan stays chosen for a hospital already on it, but cannot be newly assigned.
  const options = (plans.data?.results ?? []).filter(
    (p) => p.is_active || p.code === current?.plan.code
  );
  const show = (name: string) =>
    (errors[name] ?? []).map((m) => (
      <span key={m} className="mc-field-error">
        {m}
      </span>
    ));

  const submit = async () => {
    if (!plan) {
      setErrors({ plan: ["Choose a plan."] });
      setError("Some fields need another look.");
      return;
    }
    setErrors({});
    setError(null);
    const input: SubscriptionInput = {
      plan,
      status,
      trial_ends_on: trialEnds || null,
      current_period_start: start || null,
      current_period_end: end || null,
      billing_email: email.trim(),
      notes: notes.trim(),
    };
    try {
      await set.mutateAsync(input);
      onSaved();
    } catch (e) {
      if (e instanceof PlatformApiError && Object.keys(e.fields).length > 0) {
        setErrors(e.fields);
        setError("Some fields need another look.");
      } else {
        setError(
          e instanceof Error
            ? e.message
            : "The subscription could not be saved."
        );
      }
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={current ? "Change the subscription" : "Give a plan"}
      subtitle={`${billing.organization_name}. Billing never limits care: nothing here changes what the hospital can do.`}
    >
      <div style={{ display: "grid", gap: 14 }}>
        <div className="mc-grid-even">
          <div>
            <label className="mc-label" htmlFor="sub-plan">
              Plan
            </label>
            <select
              id="sub-plan"
              className="mc-input"
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
            >
              <option value="">Choose a plan</option>
              {options.map((p) => (
                <option key={p.id} value={p.code}>
                  {p.name}
                  {p.is_active ? "" : " (retired)"}
                </option>
              ))}
            </select>
            {show("plan")}
          </div>
          <div>
            <label className="mc-label" htmlFor="sub-status">
              Status
            </label>
            <select
              id="sub-status"
              className="mc-input"
              value={status}
              onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {SUBSCRIPTION_STATUS[s].label}
                </option>
              ))}
            </select>
            {show("status")}
          </div>
        </div>

        <div className="mc-grid-even">
          <div>
            <label className="mc-label" htmlFor="sub-trial">
              Trial ends
            </label>
            <input
              id="sub-trial"
              type="date"
              className="mc-input"
              value={trialEnds}
              onChange={(e) => setTrialEnds(e.target.value)}
            />
            <span className="mc-hint">
              Left blank on a new trial, it ends after the plan&rsquo;s
              free-trial days.
            </span>
            {show("trial_ends_on")}
          </div>
          <div>
            <label className="mc-label" htmlFor="sub-start">
              Period starts
            </label>
            <input
              id="sub-start"
              type="date"
              className="mc-input"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            {show("current_period_start")}
          </div>
          <div>
            <label className="mc-label" htmlFor="sub-end">
              Period ends
            </label>
            <input
              id="sub-end"
              type="date"
              className="mc-input"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
            {show("current_period_end")}
          </div>
        </div>

        <div>
          <label className="mc-label" htmlFor="sub-email">
            Billing email
          </label>
          <input
            id="sub-email"
            type="email"
            className="mc-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {show("billing_email")}
        </div>

        <div>
          <label className="mc-label" htmlFor="sub-notes">
            Notes
          </label>
          <textarea
            id="sub-notes"
            className="mc-input"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <span className="mc-hint">
            For the console only. The hospital never sees them.
          </span>
          {show("notes")}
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
          disabled={set.isPending}
          onClick={() => void submit()}
        >
          {set.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </Modal>
  );
}
