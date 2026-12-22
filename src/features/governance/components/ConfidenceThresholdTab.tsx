"use client";

import { useState } from "react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { useUpdateConfidenceThreshold } from "@/features/portal/hooks/usePortalData";
import { Panel } from "@/features/reports/components/Panel";
import s from "./manage.module.css";

/**
 * How sure the model has to be before its answer is accepted without a second
 * look.
 *
 * Entered as a percentage because that is how the result is read everywhere
 * else in the portal; stored as the 0-1 fraction the API expects. Raising it
 * flags more assessments for review, which is the safer direction and also
 * the noisier one — so the consequence is stated rather than left to be
 * discovered from the review queue filling up.
 */
export function ConfidenceThresholdTab() {
  const { org } = usePortal();
  const update = useUpdateConfidenceThreshold();
  const effectivePercent = Math.round(
    Number(org.effective_confidence_threshold) * 100
  );
  const hasOverride = org.confidence_threshold !== null;

  const [value, setValue] = useState(String(effectivePercent));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const percent = Number(value);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) return;
    update.mutate(percent / 100);
  };

  const typed = Number(value);
  const line =
    value !== "" && Number.isFinite(typed) && typed >= 0 && typed <= 100
      ? typed
      : effectivePercent;

  return (
    <Panel
      title="Model confidence threshold"
      note="An assessment the model is less sure of than this is flagged for a clinician to look again — whatever risk level it landed on."
    >
      <form onSubmit={submit} className={s.threshold}>
        <div className={s.gauge}>
          <strong className="mc-kpi-number">{effectivePercent}%</strong>
          <span>
            Currently in use ·{" "}
            {hasOverride
              ? `${org.name}'s own setting`
              : "Platform default (this hospital has not set one)"}
          </span>
          <div className={s.scale} aria-hidden>
            {line > 0 && (
              <span data-part="flagged" style={{ flexGrow: line }} />
            )}
            {line < 100 && (
              <span data-part="accepted" style={{ flexGrow: 100 - line }} />
            )}
          </div>
          <div className={s.ends}>
            <span>
              <b>Below {line}%</b>
              Flagged for another look
            </span>
            <span>
              <b>{line}% and above</b>
              Accepted as it is
            </span>
          </div>
        </div>

        <div>
          <label className="mc-label" htmlFor="confidence_threshold">
            Threshold <span className="mc-unit">(%)</span>
          </label>
          <input
            id="confidence_threshold"
            className="mc-input"
            type="number"
            min="0"
            max="100"
            step="1"
            style={{ maxWidth: 200 }}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <p className="mc-hint">
            A higher line flags more assessments for a clinician.
          </p>

          {update.isError && (
            <p className="mc-alert mc-alert-error" role="alert">
              {update.error instanceof Error
                ? update.error.message
                : "Could not save this threshold."}
            </p>
          )}
          {update.isSuccess && !update.isPending && (
            <p className="mc-alert mc-alert-success" role="status">
              Threshold saved.
            </p>
          )}

          <div className="mc-actions" style={{ marginTop: 16 }}>
            <button
              type="submit"
              className="mc-btn"
              disabled={update.isPending}
            >
              {update.isPending ? "Saving…" : "Save threshold"}
            </button>
            {hasOverride && (
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={update.isPending}
                // Clearing is not the same as setting the default's current
                // number: it follows the platform default from now on, including
                // any later change to it.
                onClick={() => update.mutate(null)}
              >
                Follow the platform default instead
              </button>
            )}
          </div>
        </div>
      </form>
    </Panel>
  );
}
