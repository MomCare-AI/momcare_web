"use client";

import { useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

import { ApiError } from "@/core/api/request";
import { Panel } from "@/features/daily-work/parts";
import { stamp } from "@/features/daily-work/when";
import { Face } from "@/shared/faces/Face";
import { useNow } from "@/shared/lib/useNow";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Modal } from "@/shared/ui/Modal";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useLabReview, useRejectLab, useSaveLab, useVerifyLab } from "../hooks";
import type { LabReviewDetail, ReviewResult } from "../types";
import { UploadModal } from "./PatientLabsPanel";
import { RangeMark } from "./RangeMark";
import { ReadingReport } from "./ReadingReport";
import { ResultRow } from "./ResultRow";
import {
  ANALYTES,
  analyteLabel,
  collectedOn,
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
import s from "./labs.module.css";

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
      <Panel title="Verified">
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
      </Panel>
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
      <Panel
        title="What the report says"
        note="The values fill in here as soon as the report is read."
      >
        <ReadingReport
          text={reading.text}
          onTypeInstead={canDecide ? () => setTyping(true) : undefined}
        />
      </Panel>
    );
  }

  return (
    <Panel
      title="What the report says"
      note="Check each value against the photo. The figure as printed stays beside it."
    >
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
        <div className={s.cols} aria-hidden>
          <span>Test</span>
          <span>Value</span>
          <span>Unit</span>
          <span>Reference range</span>
          <span>Against the range</span>
        </div>
      )}
      {rows.map((r, i) => (
        <div key={`${r.analyte}-${i}`} className={s.value}>
          <div>
            <span className={s.test}>{analyteLabel(r.analyte)}</span>
            {r.original_value ? (
              <span className={s.printed}>
                printed as {r.original_value} {r.original_unit ?? ""}
                {r.reference_text ? ` · range ${r.reference_text}` : ""}
              </span>
            ) : null}
            {r.needs_attention && (
              <div className={s.check}>
                Check this one
                {r.note
                  ? `: ${r.note.replace(/\.$/, "")}`
                  : ": the reading was not certain"}
                .
              </div>
            )}
          </div>
          <div>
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
          </div>
          <div>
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
          </div>
          <div className={s.pair}>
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
            <span aria-hidden>–</span>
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
          <RangeMark
            value={r.value}
            low={r.reference_low}
            high={r.reference_high}
          />
          {canDecide && (
            <button
              type="button"
              className={s.remove}
              aria-label={`Remove ${analyteLabel(r.analyte)}`}
              title="Remove"
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
            >
              <X size={17} strokeWidth={1.9} aria-hidden />
            </button>
          )}
          {perRow[i] && (
            <div className={s.wrong}>
              {Object.entries(perRow[i]).map(([field, msg]) => (
                <span key={field} className="mc-field-error" role="alert">
                  {msg}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
      {fields.results && (
        <span className="mc-field-error">{fields.results[0]}</span>
      )}

      {canDecide && (
        <div className={s.add}>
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
        <div className={s.actions}>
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
          Only a clinician or the hospital administrator can verify or reject a
          report.
        </p>
      )}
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
    </Panel>
  );
}

function Decided({ review }: { review: LabReviewDetail }) {
  const [uploading, setUploading] = useState(false);
  const automatic = review.status === "rejected" && review.auto_check !== "";
  return (
    <Panel
      title={
        review.status === "verified"
          ? "What was verified"
          : automatic
            ? "Sent back automatically"
            : "Why it was rejected"
      }
      note={
        <>
          {automatic
            ? "Checked when the report was read, before any review. "
            : review.reviewed_by
              ? `${review.reviewed_by.name}, `
              : ""}
          {stamp(review.reviewed_at)}
        </>
      }
      flush={review.status === "verified" && review.results.length > 0}
    >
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
        review.results.map((r) => <ResultRow key={r.id} r={r} />)
      )}
    </Panel>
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
        <div className={s.sides}>
          <Panel>
            <Skeleton
              style={{
                width: "100%",
                aspectRatio: "3 / 4",
                borderRadius: "var(--r-control)",
              }}
            />
          </Panel>
          <Panel>
            <RowSkeleton count={4} variant="plain" />
          </Panel>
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
      <PageHeader title="Lab report" />
      <section className={s.her} aria-label="Whose report this is">
        <div className="mc-who">
          <Face id={data.patient.id} size={52} />
          <div className="mc-who-text">
            <Link
              href={`/dashboard/patients/${data.patient.id}`}
              className="mc-link"
            >
              {data.patient.full_name}
            </Link>
            <span className="mc-who-sub">
              {data.patient.mrn ? `MRN ${data.patient.mrn}` : "No MRN"}
            </span>
          </div>
        </div>
        <div className={s.fact}>
          <span>Where it came from</span>
          {data.source === "patient_app"
            ? SOURCE_LABEL.patient_app
            : `${SOURCE_LABEL.staff}${data.uploaded_by ? ` by ${data.uploaded_by.name}` : ""}`}
        </div>
        <div className={s.fact}>
          <span>Received</span>
          {stamp(data.created_at)}
        </div>
        {data.name_on_report && (
          <div className={s.fact}>
            <span>Name on the report</span>
            {data.name_on_report}
          </div>
        )}
        <span className={`mc-badge ${STATUS_BADGE[data.status]}`}>
          {STATUS_LABEL[data.status]}
        </span>
      </section>

      {nameWarning && (
        <div
          className={`mc-alert ${nameWarning.tone}`}
          role="alert"
          style={{ marginBottom: 14 }}
        >
          {nameWarning.text}
        </div>
      )}

      <div className={s.sides} data-twocol>
        <Panel
          className={s.photo}
          title="The report"
          note={readingState(data.extraction_status)}
        >
          {file ? (
            <>
              {file.mime_type.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={file.url}
                  alt="The lab report as uploaded"
                  className={s.picture}
                />
              ) : null}
              <p style={{ marginTop: 12 }}>
                <a
                  className="mc-btn-ghost"
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open {file.filename || "the file"} in a new tab
                </a>
              </p>
              <p className="mc-hint">
                The link works for{" "}
                {Math.max(1, Math.round(file.expires_in / 60))} minutes and each
                opening is logged. Reload the page for a new one.
              </p>
            </>
          ) : (
            <p className="mc-hint">The file is no longer stored.</p>
          )}
        </Panel>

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
