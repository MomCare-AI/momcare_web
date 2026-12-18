"use client";

import Link from "next/link";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { formatDay, formatZoned } from "@/shared/lib/zoned";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useAcknowledge, useRecordOutcome, useReferral } from "../hooks";
import type { OutcomeKind, ReferralDetail } from "../types";
import {
  METHOD_LABEL,
  NO_VALUE,
  STATUS_BADGE,
  URGENCY_BADGE,
  URGENCY_LABEL,
  areaText,
  buildOutcome,
  isFeatureOff,
  isOpen,
  FEATURE_OFF_TEXT,
  monthText,
  needsReason,
  outcomeProblem,
  outcomesFor,
  reasonLabel,
  screeningLines,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="border-t border-[var(--c-border-soft)] pt-4"
      style={{ marginTop: 16 }}
    >
      <h3 className="mc-card-title" style={{ marginBottom: 6 }}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Actions({
  r,
  canWork,
  onDone,
}: {
  r: ReferralDetail;
  canWork: boolean;
  onDone: (text: string) => void;
}) {
  const ack = useAcknowledge(r.id);
  const record = useRecordOutcome(r.id);
  const [outcome, setOutcome] = useState<OutcomeKind | "">("");
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);
  const choices = r.outcome_choices;

  if (!canWork) return null;
  if (!isOpen(r.status)) return null;

  const acknowledge = () => {
    setRefused([]);
    ack.mutate(undefined, {
      onSuccess: () => onDone("Marked as received. The NGO can see it."),
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not mark it as received.")),
    });
  };

  const save = () => {
    setRefused([]);
    const p = outcomeProblem(outcome, reason, choices);
    setProblem(p);
    if (p || !outcome) return;
    record.mutate(buildOutcome(outcome, reason, choices), {
      onSuccess: () => {
        setOutcome("");
        setReason("");
        onDone("The answer was sent to the NGO as a category only.");
      },
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not save the answer.")),
    });
  };

  return (
    <Section title="What to do">
      <div className="flex flex-wrap gap-2">
        {r.status === "sent" && (
          <button
            type="button"
            className="mc-btn-ghost"
            disabled={ack.isPending}
            onClick={acknowledge}
          >
            {ack.isPending ? "Saving…" : "Mark as received"}
          </button>
        )}
        <Link
          href={`/dashboard/patients/new?referral=${r.id}`}
          className="mc-btn"
        >
          Enrol her
        </Link>
      </div>
      <p className="mc-hint">
        Enrolling her is the normal enrolment form, filled in with the details
        above.
      </p>

      <div className="mc-grid-even" style={{ marginTop: 10 }}>
        <div>
          <label className="mc-label" htmlFor="ref-outcome">
            Or tell the NGO what happened
          </label>
          <SelectField
            id="ref-outcome"
            className="mc-input"
            value={outcome}
            onChange={(e) => {
              setOutcome(e.target.value as OutcomeKind | "");
              setReason("");
            }}
          >
            <option value="">Choose…</option>
            {outcomesFor(r.status).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </SelectField>
        </div>
        {outcome !== "" && needsReason(choices[outcome]) && (
          <div>
            <label className="mc-label" htmlFor="ref-reason">
              Reason <span className="mc-req">*</span>
            </label>
            <SelectField
              id="ref-reason"
              className="mc-input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              <option value="">Choose…</option>
              {choices[outcome].map((c) => (
                <option key={c} value={c}>
                  {reasonLabel(c)}
                </option>
              ))}
            </SelectField>
          </div>
        )}
      </div>
      <p className="mc-hint">
        The NGO reads a category only. Nothing you type crosses to them, so no
        clinical detail can.
      </p>
      {problem && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 8 }}
        >
          {problem}
        </div>
      )}
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 8 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 10 }}>
        <button
          type="button"
          className="mc-btn-dark"
          disabled={record.isPending}
          onClick={save}
        >
          {record.isPending ? "Saving…" : "Send the answer"}
        </button>
      </div>
    </Section>
  );
}

/**
 * One referral from an NGO: the summary it froze when it sent it, what she agreed to, its history and what
 * the hospital can do. Reading it changes nothing; "Mark as received" is what the NGO sees.
 */
export function ReferralDetailModal({
  id,
  zone,
  canWork,
  onClose,
}: {
  id: string;
  zone: string | null;
  /** Hospital admin or care manager: clinicians read. */
  canWork: boolean;
  onClose: () => void;
}) {
  const q = useReferral(id);
  const [saved, setSaved] = useState<string | null>(null);
  const r = q.data;

  return (
    <Modal
      open
      onClose={onClose}
      title={r?.summary.name || "Referral"}
      subtitle={r ? `From ${r.ngo.name}` : undefined}
    >
      {q.isPending && <RowSkeleton count={4} />}
      {q.isError &&
        (isFeatureOff(q.error) ? (
          <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>
        ) : (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load this referral."}
          </p>
        ))}
      {r && (
        <>
          {saved && (
            <p
              className="mc-alert mc-alert-success"
              role="status"
              style={{ marginBottom: 12 }}
            >
              {saved}
            </p>
          )}
          <div className="mc-meta">
            <span className={`mc-badge ${URGENCY_BADGE[r.urgency]}`}>
              {URGENCY_LABEL[r.urgency]}
            </span>{" "}
            <span className={`mc-badge ${STATUS_BADGE[r.status]}`}>
              {r.status_label}
            </span>
            {r.outcome_reason ? ` · ${reasonLabel(r.outcome_reason)}` : ""}
          </div>
          <div className="mc-meta" style={{ marginTop: 6 }}>
            Sent {formatZoned(r.sent_at, zone)}
            {r.sent_by ? ` by ${r.sent_by}` : ""} · {r.ngo.name}
            {r.ngo.phone ? ` · ${r.ngo.phone}` : ""}
            {r.location ? ` · for ${r.location.name}` : ""}
          </div>
          {r.status === "enrolled" && r.patient_id && (
            <p className="mc-alert mc-alert-success" style={{ marginTop: 10 }}>
              She is enrolled.{" "}
              <Link
                href={`/dashboard/patients/${r.patient_id}`}
                className="mc-link"
              >
                Open her record
              </Link>
            </p>
          )}

          <Section title="Her details">
            <div className="mc-meta">
              {r.summary.phone ?? NO_VALUE}
              {r.summary.age_years !== null
                ? ` · ${r.summary.age_years} years`
                : ""}
              {r.summary.date_of_birth
                ? ` · born ${formatDay(r.summary.date_of_birth)}`
                : ""}
            </div>
            <div className="mc-meta">
              {areaText(r.summary.area) || NO_VALUE}
              {r.summary.expected_delivery_month
                ? ` · due ${monthText(r.summary.expected_delivery_month)}`
                : ""}
            </div>
          </Section>

          {r.summary.danger_signs.length > 0 && (
            <Section title="Danger signs the NGO found">
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {r.summary.danger_signs.map((s) => (
                  <li key={s.code} className="mc-meta">
                    {s.label} <span className="mc-hint">({s.severity})</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {r.summary.screening && (
            <Section title="The NGO's screening">
              <p
                className="mc-alert mc-alert-notice"
                style={{ margin: "0 0 8px" }}
              >
                {r.summary.screening.label}
              </p>
              {screeningLines(r.summary.screening).map((line) => (
                <div key={line} className="mc-meta">
                  {line}
                </div>
              ))}
              {r.summary.screening.level && (
                <div className="mc-meta">
                  The NGO&rsquo;s screening level: {r.summary.screening.level}
                </div>
              )}
              {r.summary.screening.rules_crossed.map((rule) => (
                <div key={`${rule.label}-${rule.rule}`} className="mc-hint">
                  {rule.label}
                  {rule.value !== null
                    ? ` ${rule.value}${rule.unit ? ` ${rule.unit}` : ""}`
                    : ""}
                  : {rule.rule}
                </div>
              ))}
            </Section>
          )}

          {r.note && (
            <Section title="Note from the NGO">
              <p className="mc-meta" style={{ margin: 0 }}>
                {r.note}
              </p>
            </Section>
          )}

          <Section title="What she agreed to">
            <p className="mc-meta" style={{ margin: 0 }}>
              She agreed that this summary comes to your hospital (
              {METHOD_LABEL[r.consent.method] ?? r.consent.method}
              {r.consent.acknowledged_at
                ? `, ${formatZoned(r.consent.acknowledged_at, zone)}`
                : ""}
              ). Wording version {r.consent.text_version || NO_VALUE}.
            </p>
          </Section>

          {r.events.length > 0 && (
            <Section title="History">
              {r.events.map((e, i) => (
                <div key={`${e.type}-${e.at}-${i}`} className="mc-meta">
                  {e.side === "ngo" ? "NGO" : "Hospital"}: {e.label}
                  {e.reason_label ? ` (${e.reason_label})` : ""}
                  {e.by ? ` · ${e.by}` : ""}{" "}
                  <span className="mc-hint">{formatZoned(e.at, zone)}</span>
                </div>
              ))}
            </Section>
          )}

          <Actions
            r={r}
            canWork={canWork}
            onDone={(t) => {
              setSaved(t);
            }}
          />
        </>
      )}
    </Modal>
  );
}
