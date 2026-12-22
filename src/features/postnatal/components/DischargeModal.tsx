"use client";

import Link from "next/link";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { todayIn } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";

import { useDischarge } from "../hooks";
import type { Discharged } from "../types";
import {
  BIRTH_STATUSES,
  DISCHARGE_REASONS,
  EPISODE_STATUSES,
  NOTES_MAX,
  buildDischargeInput,
  dischargeProblem,
  dischargeReasonLabel,
  emptyDischarge,
  isLiveAlertsRefusal,
  statusLabel,
  type DischargeForm,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import ui from "./postnatal.module.css";

/**
 * End her care episode. This is the only way an episode ends: it stops her reminders and schedules,
 * returns a hospital band to the shelf and cannot be undone. The server refuses while she has a live
 * alert, so nothing is closed silently.
 */
export function DischargeModal({
  pregnancyId,
  hasBirth,
  zone,
  onClose,
  onDone,
}: {
  pregnancyId: string;
  hasBirth: boolean;
  zone: string | null;
  onClose: () => void;
  onDone: (d: Discharged) => void;
}) {
  const discharge = useDischarge(pregnancyId);
  const [f, setF] = useState<DischargeForm>(() => emptyDischarge(hasBirth));
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<{
    messages: string[];
    liveAlerts: boolean;
  } | null>(null);
  const today = todayIn(zone);
  const set = <K extends keyof DischargeForm>(k: K, v: DischargeForm[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const statuses = hasBirth
    ? EPISODE_STATUSES.filter((s) => BIRTH_STATUSES.includes(s.value))
    : EPISODE_STATUSES;

  const review = () => {
    setRefused(null);
    const p = dischargeProblem(f, hasBirth, today);
    setProblem(p);
    if (!p) setConfirming(true);
  };

  const end = () =>
    discharge.mutate(buildDischargeInput(f, hasBirth), {
      onSuccess: (d) => onDone(d as Discharged),
      onError: (e) => {
        setConfirming(false);
        setRefused({
          messages: refusalMessages(e, "Could not end her care."),
          liveAlerts: isLiveAlertsRefusal(e),
        });
      },
    });

  return (
    <Modal
      open
      onClose={onClose}
      title="End her care episode"
      subtitle="Ending her care stops her reminders and schedules and returns a hospital band. It cannot be undone."
    >
      <div className={ui.dialog}>
        {confirming ? (
          <>
            <p className="mc-modal-text">
              End this care episode as{" "}
              <strong>{statusLabel(f.status).toLowerCase()}</strong>, because of{" "}
              <strong>{dischargeReasonLabel(f.reason).toLowerCase()}</strong>?
            </p>
            <div className="mc-modal-actions">
              <button
                type="button"
                className="mc-btn-ghost"
                disabled={discharge.isPending}
                onClick={() => setConfirming(false)}
              >
                Back
              </button>
              <button
                type="button"
                className="mc-btn-danger"
                disabled={discharge.isPending}
                onClick={end}
              >
                {discharge.isPending ? "Working…" : "End her care now"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mc-formgrid">
              <div>
                <label className="mc-label" htmlFor="dis-status">
                  How the pregnancy ended <span className="mc-req">*</span>
                </label>
                <SelectField
                  id="dis-status"
                  className="mc-input"
                  value={f.status}
                  onChange={(e) =>
                    set("status", e.target.value as DischargeForm["status"])
                  }
                >
                  {!hasBirth && <option value="">Choose…</option>}
                  {statuses.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div>
                <label className="mc-label" htmlFor="dis-reason">
                  Why her care is ending <span className="mc-req">*</span>
                </label>
                <SelectField
                  id="dis-reason"
                  className="mc-input"
                  value={f.reason}
                  onChange={(e) =>
                    set("reason", e.target.value as DischargeForm["reason"])
                  }
                >
                  <option value="">Choose…</option>
                  {DISCHARGE_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </SelectField>
              </div>
              {!hasBirth && (
                <div>
                  <label className="mc-label" htmlFor="dis-date">
                    Date it ended
                  </label>
                  <input
                    id="dis-date"
                    type="date"
                    className="mc-input"
                    max={today}
                    value={f.outcomeDate}
                    onChange={(e) => set("outcomeDate", e.target.value)}
                  />
                  <p className="mc-hint">Left empty it is today.</p>
                </div>
              )}
            </div>
            {hasBirth && (
              <p className="mc-hint">
                The date is the date of the birth on her record.
              </p>
            )}
            <div style={{ marginTop: 12 }}>
              <label className="mc-label" htmlFor="dis-follow">
                Follow-up plan
              </label>
              <textarea
                id="dis-follow"
                className="mc-input"
                rows={3}
                maxLength={NOTES_MAX}
                value={f.followUp}
                onChange={(e) => set("followUp", e.target.value)}
              />
            </div>
            {problem && (
              <div
                className="mc-alert mc-alert-error"
                role="alert"
                style={{ marginTop: 12 }}
              >
                {problem}
              </div>
            )}
            {refused && (
              <div
                className="mc-alert mc-alert-error"
                role="alert"
                style={{ marginTop: 12 }}
              >
                {refused.messages.map((m) => (
                  <div key={m}>{m}</div>
                ))}
                {refused.liveAlerts && (
                  <div style={{ marginTop: 6 }}>
                    <Link href="/dashboard/alerts" className="mc-link">
                      Open the alerts
                    </Link>
                  </div>
                )}
              </div>
            )}
            <div className="mc-modal-actions" style={{ marginTop: 20 }}>
              <button type="button" className="mc-btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button type="button" className="mc-btn" onClick={review}>
                Review
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
