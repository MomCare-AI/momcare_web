"use client";

import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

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
    <Card style={{ marginTop: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">History of her answers</h2>
          <p className="mc-card-sub">
            Newest first. Nothing here can be edited or removed.
          </p>
        </div>
        <div>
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
      </CardHeader>
      {q.isPending ? (
        <div className="mc-rows">
          <RowSkeleton count={3} variant="plain" />
        </div>
      ) : q.isError ? (
        <CardBody>
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the history."}
          </p>
        </CardBody>
      ) : q.data.results.length === 0 ? (
        <CardBody>
          <EmptyState
            title="No answers yet"
            text="Nothing has been recorded for this consent."
          />
        </CardBody>
      ) : (
        <>
          <div className="mc-rows">
            {q.data.results.map((h) => (
              <article
                key={h.id}
                className="mc-row"
                aria-label={`${purposeLabel(h.purpose, labels)} on ${formatZoned(h.created_at, zone)}`}
              >
                <div className="mc-main">
                  <div className="mc-title">
                    {purposeLabel(h.purpose, labels)}
                  </div>
                  <div className="mc-meta">
                    {historyChangeText(h.status, h.previous_status)}
                  </div>
                  <div className="mc-meta">
                    {recordedText(h.recorded_via, h.recorded_by)} ·{" "}
                    {formatZoned(h.created_at, zone)} · wording {h.text_version}
                  </div>
                  {h.note && <div className="mc-hint">{h.note}</div>}
                </div>
              </article>
            ))}
          </div>
          {q.data.total_pages > 1 && (
            <div style={{ padding: "0 20px 16px" }}>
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
    </Card>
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
    <>
      {notice && (
        <p
          className="mc-alert mc-alert-success"
          role="status"
          style={{ marginBottom: 14 }}
        >
          {notice}
        </p>
      )}
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Her consents</h2>
            <p className="mc-card-sub">
              Including the answers she gave in her app before this hospital
              enrolled her. {NOT_RECORDED_TEXT}
            </p>
          </div>
        </CardHeader>
        {q.isPending ? (
          <div className="mc-rows">
            <RowSkeleton count={5} variant="plain" />
          </div>
        ) : q.isError ? (
          <CardBody>
            <p className="mc-alert mc-alert-error" role="alert">
              {q.error instanceof Error
                ? q.error.message
                : "Could not load her consents."}
            </p>
          </CardBody>
        ) : (
          <div className="mc-rows">
            {q.data.results.map((c) => (
              <article
                key={c.purpose}
                className="mc-row"
                aria-label={c.label}
                style={{ alignItems: "flex-start" }}
              >
                <div className="mc-main">
                  <div className="mc-title">
                    {c.label}{" "}
                    <span className={`mc-badge ${STATUS_BADGE[c.status]}`}>
                      {STATUS_LABEL[c.status]}
                    </span>
                  </div>
                  <div className="mc-meta">{helpFor(c.purpose)}</div>
                  {c.status !== "not_recorded" && (
                    <div className="mc-meta">
                      {recordedText(c.recorded_via, c.recorded_by)}
                      {c.changed_at
                        ? ` · ${formatZoned(c.changed_at, zone)}`
                        : ""}
                    </div>
                  )}
                  {c.status === "granted" &&
                    c.text_version &&
                    c.text_version !== c.current_text_version && (
                      <div className="mc-hint">
                        She agreed to wording {c.text_version}; the current
                        wording is {c.current_text_version}.
                      </div>
                    )}
                </div>
                {canRecord && (
                  <div className="mc-actions">
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      onClick={() => setRecording(c)}
                    >
                      Record her answer
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </Card>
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
    </>
  );
}
