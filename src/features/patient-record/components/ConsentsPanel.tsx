"use client";

import { useState } from "react";
import {
  Camera,
  FileLock2,
  HandHeart,
  MapPin,
  Mail,
  Users,
  type LucideIcon,
} from "lucide-react";

import { refusalMessages } from "@/core/api/request";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";

import { useConsentHistory, useConsents, useRecordConsent } from "../hooks";
import type { ConsentPurpose, ConsentState } from "../types";
import {
  NOTE_MAX,
  NOT_RECORDED_TEXT,
  STATUS_BADGE,
  STATUS_LABEL,
  buildConsent,
  consentProblem,
  consentResultText,
  helpFor,
  historyChangeText,
  purposeLabel,
  recordedText,
} from "../words";
import { SelectField } from "@/shared/ui/SelectField";
import { Loader } from "@/shared/ui/Loader";
import s from "./consents.module.css";

const ICON: Record<ConsentPurpose, LucideIcon> = {
  family_alerts: Mail,
  ngo_band_programme: HandHeart,
  emergency_location: MapPin,
  document_storage: FileLock2,
  ai_meal_recognition: Camera,
};

function RecordModal({
  patientId,
  consent,
  onClose,
  onDone,
}: {
  patientId: string;
  consent: ConsentState;
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const record = useRecordConsent(patientId);
  const [status, setStatus] = useState<"granted" | "withdrawn" | "">("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [refused, setRefused] = useState<string[]>([]);

  const submit = () => {
    setRefused([]);
    const p = consentProblem(status, note);
    setProblem(p);
    if (p || status === "") return;
    record.mutate(buildConsent(consent.purpose, status, note), {
      onSuccess: (c) => onDone(consentResultText(c)),
      onError: (e) =>
        setRefused(refusalMessages(e, "Could not record her answer.")),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={consent.label}
      subtitle="Record what she told you or signed. Every change is kept in the history."
    >
      <p className="mc-hint" style={{ marginTop: 0 }}>
        {helpFor(consent.purpose)}
      </p>
      <fieldset style={{ border: 0, padding: 0, margin: "12px 0 0" }}>
        <legend className="mc-label" style={{ padding: 0 }}>
          Her answer <span className="mc-req">*</span>
        </legend>
        <label className="mc-check">
          <input
            type="radio"
            name="consent-status"
            checked={status === "granted"}
            onChange={() => setStatus("granted")}
          />
          She agreed
        </label>
        <label className="mc-check">
          <input
            type="radio"
            name="consent-status"
            checked={status === "withdrawn"}
            onChange={() => setStatus("withdrawn")}
          />
          She withdrew
        </label>
      </fieldset>
      <div style={{ marginTop: 12 }}>
        <label className="mc-label" htmlFor="consent-note">
          Note
        </label>
        <textarea
          id="consent-note"
          className="mc-input"
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="mc-hint">
          For example where the signed form is kept. Up to {NOTE_MAX}{" "}
          characters.
        </p>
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
      {refused.length > 0 && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {refused.map((m) => (
            <div key={m}>{m}</div>
          ))}
        </div>
      )}
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-dark"
          disabled={record.isPending}
          onClick={submit}
        >
          {record.isPending ? "Saving…" : "Record her answer"}
        </button>
      </div>
    </Modal>
  );
}

function History({
  patientId,
  zone,
  labels,
}: {
  patientId: string;
  zone: string | null;
  labels: ConsentState[];
}) {
  const [purpose, setPurpose] = useState<ConsentPurpose | "">("");
  const [page, setPage] = useState(1);
  const q = useConsentHistory(patientId, purpose, page);
  return (
    <section className={s.panel} aria-label="History of her answers">
      <header className={s.historyHead}>
        <div className={s.head}>
          <h2>History of her answers</h2>
          <p>Newest first. Nothing here can be edited or removed.</p>
        </div>
        <div className={s.show}>
          <label className="mc-label" htmlFor="consent-history-purpose">
            Show
          </label>
          <SelectField
            id="consent-history-purpose"
            className="mc-input"
            value={purpose}
            onChange={(e) => {
              setPurpose(e.target.value as ConsentPurpose | "");
              setPage(1);
            }}
          >
            <option value="">Every consent</option>
            {labels.map((l) => (
              <option key={l.purpose} value={l.purpose}>
                {l.label}
              </option>
            ))}
          </SelectField>
        </div>
      </header>
      {q.isPending ? (
        <Loader kind="report" size="sm" label="Loading the history" />
      ) : q.isError ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {q.error instanceof Error
            ? q.error.message
            : "Could not load the history."}
        </p>
      ) : q.data.results.length === 0 ? (
        <EmptyState
          title="No answers yet"
          text="Nothing has been recorded for this consent."
        />
      ) : (
        <>
          <ol className={s.changes}>
            {q.data.results.map((h) => (
              <li key={h.id} data-status={h.status}>
                <article
                  aria-label={`${purposeLabel(h.purpose, labels)} on ${formatZoned(h.created_at, zone)}`}
                >
                  <div className={s.change}>
                    <div className={s.changeTitle}>
                      {purposeLabel(h.purpose, labels)}
                    </div>
                    <div className={s.changeWhat}>
                      {historyChangeText(h.status, h.previous_status)}
                    </div>
                    <div className={s.meta}>
                      {recordedText(h.recorded_via, h.recorded_by)} ·{" "}
                      {formatZoned(h.created_at, zone)} · wording{" "}
                      {h.text_version}
                    </div>
                    {h.note && <div className={s.note}>{h.note}</div>}
                  </div>
                </article>
              </li>
            ))}
          </ol>
          {q.data.total_pages > 1 && (
            <div>
              <Pager
                page={page}
                totalPages={q.data.total_pages}
                count={q.data.count}
                onPage={setPage}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}

/**
 * Her current answer for each thing that needs her consent, and the history of every change. A feature that
 * shares her data runs only while the answer is "agreed": never asked counts as no.
 */
export function ConsentsPanel({
  patientId,
  zone,
  canRecord,
}: {
  patientId: string;
  zone: string | null;
  canRecord: boolean;
}) {
  const q = useConsents(patientId);
  const [recording, setRecording] = useState<ConsentState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <div className={s.page}>
      {notice && (
        <p className={`mc-alert mc-alert-success ${s.notice}`} role="status">
          {notice}
        </p>
      )}
      <section className={s.panel} aria-label="Her consents">
        <header className={s.head}>
          <h2>Her consents</h2>
          <p>
            Including the answers she gave in her app before this hospital
            enrolled her. {NOT_RECORDED_TEXT}
          </p>
        </header>
        {q.isPending ? (
          <Loader kind="report" label="Reading her consents" />
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load her consents."}
          </p>
        ) : (
          <>
            <dl className={s.count}>
              {(["granted", "withdrawn", "not_recorded"] as const).map(
                (status) => (
                  <div key={status} data-status={status}>
                    <dt>{STATUS_LABEL[status]}</dt>
                    <dd className="mc-kpi-number">
                      {q.data.results.filter((c) => c.status === status).length}
                    </dd>
                  </div>
                )
              )}
            </dl>
            <div className={s.tiles}>
              {q.data.results.map((c) => {
                const Icon =
                  ICON[c.purpose] ??
                  (c.purpose.includes("family") ? Users : FileLock2);
                return (
                  <article
                    key={c.purpose}
                    className={s.tile}
                    data-status={c.status}
                    aria-label={c.label}
                  >
                    <div className={s.tileTop}>
                      <span className={s.icon} aria-hidden>
                        <Icon size={20} strokeWidth={1.8} />
                      </span>
                      <span className={`mc-badge ${STATUS_BADGE[c.status]}`}>
                        {STATUS_LABEL[c.status]}
                      </span>
                    </div>
                    <h3>{c.label}</h3>
                    <p className={s.help} data-line="help">
                      {helpFor(c.purpose)}
                    </p>
                    {c.status !== "not_recorded" && (
                      <p className={s.meta} data-line="recorded">
                        {recordedText(c.recorded_via, c.recorded_by)}
                        {c.changed_at
                          ? ` · ${formatZoned(c.changed_at, zone)}`
                          : ""}
                      </p>
                    )}
                    {c.status === "granted" &&
                      c.text_version &&
                      c.text_version !== c.current_text_version && (
                        <p className={s.wording}>
                          She agreed to wording {c.text_version}; the current
                          wording is {c.current_text_version}.
                        </p>
                      )}
                    {canRecord && (
                      <button
                        type="button"
                        className={`mc-btn-ghost mc-btn-sm ${s.record}`}
                        onClick={() => setRecording(c)}
                      >
                        Record her answer
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
      {q.data && (
        <History patientId={patientId} zone={zone} labels={q.data.results} />
      )}
      {recording && (
        <RecordModal
          patientId={patientId}
          consent={recording}
          onClose={() => setRecording(null)}
          onDone={(t) => {
            setRecording(null);
            setNotice(t);
          }}
        />
      )}
    </div>
  );
}
