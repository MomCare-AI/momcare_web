"use client";

import { useState } from "react";
import Link from "next/link";

import { ApiError } from "@/core/api/request";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { useNow } from "@/shared/lib/useNow";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useLabReview, useRejectLab, useSaveLab, useVerifyLab } from "../hooks";
import type { LabReviewDetail, ReviewResult } from "../types";
import { UploadModal } from "./PatientLabsPanel";
import { ReadingReport } from "./ReadingReport";
import {
  ANALYTES,
  analyteLabel,
  collectedOn,
  labNumber,
  readingNotice,
  readingState,
  rowErrors,
  SOURCE_LABEL,
  startingRows,
  STATUS_BADGE,
  STATUS_LABEL,
  toInput,
} from "../words";
import { todayInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";

/** While the report waits for a clinician: what the automatic name check found, when it needs a look. */
export function nameNotice(
  review: LabReviewDetail
): { tone: string; text: string } | null {
  if (review.status !== "pending" || !review.checked_at) return null;
  const her = review.patient.full_name;
  switch (review.name_check) {
    case "mismatch":
      return {
        tone: "mc-alert-error",
        text: `The name on the report (${review.name_on_report}) does not match ${her}. Make sure it is hers before you verify it.`,
      };
    case "unclear":
      return {
        tone: "mc-alert-notice",
        text: `The name on the report (${review.name_on_report}) could not be read with confidence. Check that it is ${her}'s report before you verify it.`,
      };
    case "not_found":
      return {
        tone: "mc-alert-notice",
        text: `No patient name was found on the report. Check that it is ${her}'s report before you verify it.`,
      };
    default:
      return null;
  }
}

function RejectModal({
  id,
  staffFiled,
  onClose,
  onDone,
}: {
  id: string;
  /** Uploaded by a staff member, not from her app: the reason goes to them. */
  staffFiled: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const reject = useRejectLab();
  const [reason, setReason] = useState("");
  const [wrongPatient, setWrongPatient] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();
  return (
    <Modal
      open
      onClose={onClose}
      title="Reject this report"
      subtitle={
        staffFiled
          ? "Nothing is stored from it. A staff member uploaded it, so your reason goes to them, not to her."
          : "Nothing is stored from it. She sees your reason beside the document in her app, so say what she should do."
      }
    >
      <label className="mc-label" htmlFor="lab-reject">
        Reason <span className="mc-req">*</span>
      </label>
      <textarea
        id="lab-reject"
        className="mc-input"
        rows={4}
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <span className="mc-hint">
        3 to 500 characters.{" "}
        {staffFiled
          ? "The person who uploaded it will read it."
          : "She will read it."}
      </span>
      {staffFiled && (
        <label
          style={{
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
            marginTop: 14,
            fontSize: 14,
            color: "var(--c-ink)",
            cursor: "pointer",
          }}
        >
          <input
            type="checkbox"
            checked={wrongPatient}
            onChange={(e) => setWrongPatient(e.target.checked)}
          />
          <span>
            This is another woman&apos;s report: remove it from this
            patient&apos;s record.
          </span>
        </label>
      )}
      {error && (
        <div
          className="mc-alert mc-alert-error"
          role="alert"
          style={{ marginTop: 12 }}
        >
          {error}
        </div>
      )}
      <div className="mc-modal-actions" style={{ marginTop: 20 }}>
        <button type="button" className="mc-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="mc-btn-danger"
          disabled={trimmed.length < 3 || reject.isPending}
          onClick={async () => {
            setError(null);
            try {
              await reject.mutateAsync({
                id,
                reason: trimmed,
                wrongPatient: staffFiled && wrongPatient,
              });
              onDone();
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Could not reject this report."
              );
            }
          }}
        >
          {reject.isPending ? "Rejecting…" : "Reject report"}
        </button>
      </div>
    </Modal>
  );
}

function Editor({
  review,
  canDecide,
}: {
  review: LabReviewDetail;
  canDecide: boolean;
}) {
  const save = useSaveLab();
  const verify = useVerifyLab();
  // Re-read now and then, so a report left waiting turns into "waited too
  // long" without a reload.
  const reading = readingNotice(review, useNow());
  const [date, setDate] = useState(collectedOn(review.fields));
  const [rows, setRows] = useState<ReviewResult[]>(startingRows(review.fields));
  const [adding, setAdding] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<LabReviewDetail | null>(null);
  const [rejected, setRejected] = useState(false);
  const [typing, setTyping] = useState(false);

  const perRow = rowErrors(fields);
  const busy = save.isPending || verify.isPending;

  const patch = (i: number, change: Partial<ReviewResult>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...change } : r)));

  const blank = (): string | null => {
    if (rows.length === 0) return "Add at least one result.";
    const i = rows.findIndex((r) => !String(r.value ?? "").trim());
    return i >= 0
      ? `Enter a value for ${analyteLabel(rows[i].analyte)}.`
      : null;
  };

  const run = async (kind: "save" | "verify") => {
    setProblem(null);
    setFields({});
    setNotice(null);
    const missing = blank();
    if (missing) {
      setProblem(missing);
      return;
    }
    const input = toInput(date, rows);
    try {
      if (kind === "save") {
        await save.mutateAsync({ id: review.id, input });
        setNotice(
          "Your corrections are saved as a draft. Nothing is on her record until you verify."
        );
      } else {
        setOutcome(await verify.mutateAsync({ id: review.id, input }));
      }
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.fields).length > 0) {
        // The reasons sit beside the values they are about; the banner only points to them.
        setFields(e.fields);
        setProblem(
          "Some values were not accepted. Check the fields marked below."
        );
      } else {
        setProblem(e instanceof Error ? e.message : "Something went wrong.");
      }
    }
  };

  if (outcome) {
    return (
      <Card>
        <CardHeader>
          <h2 className="mc-card-title">Verified</h2>
        </CardHeader>
        <CardBody>
          <div className="mc-alert mc-alert-success" role="status">
            {outcome.results.length}{" "}
            {outcome.results.length === 1 ? "result is" : "results are"} now on
            her record.
          </div>
          {outcome.reading ? (
            <p style={{ marginTop: 12 }}>
              A reading was added for the collection date and scored like any
              other
              {outcome.reading.final_risk_level
                ? `: risk is ${outcome.reading.final_risk_level}.`
                : "."}
            </p>
          ) : null}
          {outcome.reading_note && (
            <p className="mc-hint">{outcome.reading_note}</p>
          )}
        </CardBody>
      </Card>
    );
  }
  if (rejected) {
    return (
      <div className="mc-alert mc-alert-success" role="status">
        {review.source === "staff"
          ? "The report was rejected. The person who uploaded it has been told."
          : "The report was rejected. She will see your reason in her app."}
      </div>
    );
  }

  // While the reader has it and nothing is filled in yet: the reading animation, not an empty
  // form (seen 10 Dec 2026). A report waiting too long shows the form with its warning instead.
  if (reading?.tone === "info" && rows.length === 0 && !typing) {
    return (
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">What the report says</h2>
            <p className="mc-card-sub">
              The values fill in here as soon as the report is read.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <ReadingReport
            text={reading.text}
            onTypeInstead={canDecide ? () => setTyping(true) : undefined}
          />
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">What the report says</h2>
          <p className="mc-card-sub">
            Check each value against the photo. Values are shown in the
            platform&rsquo;s unit; the figure as printed is kept beside them.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {reading && (
          <div
            className={
              reading.tone === "error"
                ? "mc-alert mc-alert-error"
                : reading.tone === "warn"
                  ? "mc-alert mc-alert-notice"
                  : "mc-alert"
            }
            role={reading.tone === "error" ? "alert" : "status"}
            style={{ marginBottom: 12 }}
          >
            {reading.text}
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label className="mc-label" htmlFor="lab-date">
            Collected on <span className="mc-req">*</span>
          </label>
          <input
            id="lab-date"
            type="date"
            className="mc-input"
            style={{ maxWidth: 200 }}
            value={date}
            max={todayInput()}
            disabled={!canDecide}
            onChange={(e) => setDate(e.target.value)}
          />
          {typeof review.fields.collected_on === "object" &&
            review.fields.collected_on?.note && (
              <span className="mc-hint">{review.fields.collected_on.note}</span>
            )}
          {fields.collected_on && (
            <span className="mc-field-error">{fields.collected_on[0]}</span>
          )}
        </div>

        {rows.length > 0 && (
          <div className="mc-lab-cols" aria-hidden>
            <span>Value</span>
            <span>Unit</span>
            <span style={{ gridColumn: "3 / 6" }}>Reference range</span>
          </div>
        )}
        <div className="mc-rows">
          {rows.map((r, i) => (
            <div key={`${r.analyte}-${i}`} className="mc-lab-row">
              <div>
                <span className="mc-row-title">{analyteLabel(r.analyte)}</span>
                {r.original_value ? (
                  <span className="mc-lab-printed">
                    printed as {r.original_value} {r.original_unit ?? ""}
                    {r.reference_text ? ` · range ${r.reference_text}` : ""}
                  </span>
                ) : null}
                {r.needs_attention && (
                  <div
                    className="mc-row-meta"
                    style={{ color: "var(--c-moderate-text)", fontWeight: 500 }}
                  >
                    Check this one
                    {r.note ? `: ${r.note}` : ": the reading was not certain"}.
                  </div>
                )}
              </div>
              {canDecide ? (
                <button
                  type="button"
                  className="mc-lab-remove"
                  aria-label={`Remove ${analyteLabel(r.analyte)}`}
                  title="Remove"
                  onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              ) : (
                <span />
              )}
              <div className="mc-lab-inputs">
                <label className="mc-sr-only" htmlFor={`lab-v-${i}`}>
                  Value
                </label>
                <input
                  maxLength={12}
                  id={`lab-v-${i}`}
                  className="mc-input"
                  inputMode="decimal"
                  value={r.value ?? ""}
                  disabled={!canDecide}
                  onChange={(e) => patch(i, { value: e.target.value })}
                />
                <label className="mc-sr-only" htmlFor={`lab-u-${i}`}>
                  Unit
                </label>
                <input
                  maxLength={20}
                  id={`lab-u-${i}`}
                  className="mc-input"
                  value={r.unit ?? ""}
                  disabled={!canDecide}
                  onChange={(e) => patch(i, { unit: e.target.value })}
                />
                <label className="mc-sr-only" htmlFor={`lab-lo-${i}`}>
                  Range from
                </label>
                <input
                  maxLength={12}
                  id={`lab-lo-${i}`}
                  className="mc-input"
                  inputMode="decimal"
                  value={r.reference_low ?? ""}
                  disabled={!canDecide}
                  onChange={(e) => patch(i, { reference_low: e.target.value })}
                />
                <span className="mc-lab-dash" aria-hidden>
                  –
                </span>
                <label className="mc-sr-only" htmlFor={`lab-hi-${i}`}>
                  to
                </label>
                <input
                  maxLength={12}
                  id={`lab-hi-${i}`}
                  className="mc-input"
                  inputMode="decimal"
                  value={r.reference_high ?? ""}
                  disabled={!canDecide}
                  onChange={(e) => patch(i, { reference_high: e.target.value })}
                />
              </div>
              {perRow[i] && (
                <div style={{ gridColumn: "1 / -1" }}>
                  {Object.entries(perRow[i]).map(([field, msg]) => (
                    <span key={field} className="mc-field-error" role="alert">
                      {msg}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {fields.results && (
          <span className="mc-field-error">{fields.results[0]}</span>
        )}

        {canDecide && (
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginTop: 12,
              flexWrap: "wrap",
            }}
          >
            <label className="mc-label" htmlFor="lab-add" style={{ margin: 0 }}>
              Add a result
            </label>
            <SelectField
              id="lab-add"
              className="mc-input"
              style={{ maxWidth: 240 }}
              value={adding}
              onChange={(e) => {
                const a = ANALYTES.find((x) => x.code === e.target.value);
                setAdding("");
                if (a)
                  setRows((rs) => [
                    ...rs,
                    { analyte: a.code, value: "", unit: a.unit },
                  ]);
              }}
            >
              <option value="">Choose…</option>
              {ANALYTES.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.label}
                </option>
              ))}
            </SelectField>
          </div>
        )}

        {problem && (
          <div
            className="mc-alert mc-alert-error"
            role="alert"
            style={{ marginTop: 14 }}
          >
            {problem}
          </div>
        )}
        {notice && (
          <div
            className="mc-alert mc-alert-success"
            role="status"
            style={{ marginTop: 14 }}
          >
            {notice}
          </div>
        )}

        {canDecide ? (
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginTop: 20,
              paddingTop: 16,
              borderTop: "1px solid var(--c-border-soft)",
            }}
          >
            <button
              type="button"
              className="mc-btn"
              disabled={busy}
              onClick={() => void run("verify")}
            >
              {verify.isPending ? "Verifying…" : "Verify and add to her record"}
            </button>
            <button
              type="button"
              className="mc-btn-ghost"
              disabled={busy}
              onClick={() => void run("save")}
            >
              {save.isPending ? "Saving…" : "Save draft"}
            </button>
            <button
              type="button"
              className="mc-btn-ghost"
              disabled={busy}
              onClick={() => setRejecting(true)}
            >
              Reject
            </button>
          </div>
        ) : (
          <p className="mc-hint" style={{ marginTop: 14 }}>
            Only a clinician or the hospital administrator can verify or reject
            a report.
          </p>
        )}
      </CardBody>
      {rejecting && (
        <RejectModal
          id={review.id}
          staffFiled={review.source === "staff"}
          onClose={() => setRejecting(false)}
          onDone={() => {
            setRejecting(false);
            setRejected(true);
          }}
        />
      )}
    </Card>
  );
}

function Decided({ review }: { review: LabReviewDetail }) {
  const [uploading, setUploading] = useState(false);
  const automatic = review.status === "rejected" && review.auto_check !== "";
  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">
            {review.status === "verified"
              ? "What was verified"
              : automatic
                ? "Sent back automatically"
                : "Why it was rejected"}
          </h2>
          <p className="mc-card-sub">
            {automatic
              ? "Checked when the report was read, before any review. "
              : review.reviewed_by
                ? `${review.reviewed_by.name}, `
                : ""}
            {formatDateTime(review.reviewed_at)}
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {review.status === "rejected" ? (
          <>
            <p>{review.reject_reason}</p>
            {automatic && (
              <>
                <p className="mc-hint">
                  {review.source === "patient_app"
                    ? "She has been asked in her app to upload it again. Nothing from this report was stored."
                    : "Nothing from this report was stored."}
                </p>
                <button
                  type="button"
                  className="mc-btn"
                  style={{ marginTop: 12 }}
                  onClick={() => setUploading(true)}
                >
                  Upload a new report
                </button>
                {uploading && (
                  <UploadModal
                    patientId={review.patient.id}
                    onClose={() => setUploading(false)}
                  />
                )}
              </>
            )}
          </>
        ) : review.results.length === 0 ? (
          <p className="mc-hint">No results were stored.</p>
        ) : (
          <div className="mc-rows">
            {review.results.map((r) => (
              <div key={r.id} className="mc-row">
                <div className="mc-row-main">
                  <div className="mc-row-title">
                    {r.analyte_label}: {labNumber(r.value)} {r.unit}
                  </div>
                  <div className="mc-row-meta">
                    Collected {r.collected_on}
                    {r.original_value
                      ? ` · printed ${r.original_value} ${r.original_unit ?? ""}`
                      : ""}
                    {r.reference_text ? ` · range ${r.reference_text}` : ""}
                  </div>
                </div>
                {r.out_of_reference === true && (
                  <span className="mc-badge mc-badge-medium">
                    Outside the printed range
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/** One lab report: the photo beside the values a clinician checks, corrects, and verifies or rejects. */
export function LabReviewScreen({
  id,
  canDecide,
}: {
  id: string;
  canDecide: boolean;
}) {
  const { data, isPending, isError, error } = useLabReview(id);

  if (isPending)
    return (
      <>
        <div className="mc-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <Skeleton
              className="h-7"
              style={{ width: 180, marginBottom: 10 }}
            />
            <Skeleton className="h-4" style={{ width: "min(360px, 80%)" }} />
          </div>
        </div>
        <div className="mc-grid-even" style={{ alignItems: "start" }}>
          <Card>
            <CardBody>
              <Skeleton
                style={{
                  width: "100%",
                  aspectRatio: "3 / 4",
                  borderRadius: "var(--r-control)",
                }}
              />
            </CardBody>
          </Card>
          <Card>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </Card>
        </div>
      </>
    );
  if (isError)
    return (
      <EmptyState
        title="Could not open this report"
        text={error?.message ?? "Try again in a moment."}
      />
    );

  const nameWarning = nameNotice(data);
  const file = data.file_link;

  return (
    <>
      <div className="mc-head">
        <div>
          <h1 className="mc-h1">Lab report</h1>
          <p className="mc-sub">
            <Link href={`/dashboard/patients/${data.patient.id}`}>
              {data.patient.full_name}
            </Link>
            {data.patient.mrn ? ` · MRN ${data.patient.mrn}` : ""} ·{" "}
            {data.source === "patient_app"
              ? SOURCE_LABEL.patient_app
              : SOURCE_LABEL.staff}{" "}
            · {formatDateTime(data.created_at)}
          </p>
        </div>
        <span className={`mc-badge ${STATUS_BADGE[data.status]}`}>
          {STATUS_LABEL[data.status]}
        </span>
      </div>

      {nameWarning && (
        <div
          className={`mc-alert ${nameWarning.tone}`}
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {nameWarning.text}
        </div>
      )}

      <div className="mc-grid-even" style={{ alignItems: "start" }}>
        <Card>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">The report</h2>
              <p className="mc-card-sub">
                {readingState(data.extraction_status)}
                {data.name_on_report
                  ? ` · name on report: ${data.name_on_report}`
                  : ""}
              </p>
            </div>
          </CardHeader>
          <CardBody>
            {file ? (
              <>
                {file.mime_type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={file.url}
                    alt="The lab report as uploaded"
                    style={{
                      display: "block",
                      width: "100%",
                      height: "auto",
                      borderRadius: "var(--r-control)",
                      border: "1px solid var(--c-border)",
                      background: "var(--c-ground)",
                    }}
                  />
                ) : null}
                <p style={{ marginTop: 12 }}>
                  <a
                    className="mc-link"
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open {file.filename || "the file"} in a new tab
                  </a>
                </p>
                <p className="mc-hint">
                  The link works for{" "}
                  {Math.max(1, Math.round(file.expires_in / 60))} minutes and
                  each opening is logged. Reload the page for a new one.
                </p>
              </>
            ) : (
              <p className="mc-hint">The file is no longer stored.</p>
            )}
          </CardBody>
        </Card>

        {data.status === "pending" ? (
          <Editor
            key={`${data.id}:${data.extraction_status}:${data.edited_at ?? ""}`}
            review={data}
            canDecide={canDecide}
          />
        ) : (
          <Decided review={data} />
        )}
      </div>
    </>
  );
}
