"use client";

import { useRef, useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

import {
  patchFor,
  patchSize,
  suggestionsFrom,
  type CurrentValues,
  type PrefillPatch,
} from "../apply";
import { usePrefillExtraction, useStartPrefill } from "../hooks";
import type { PrefillPurpose } from "../types";
import {
  ACCEPT,
  ALWAYS_CHECK,
  KEEP_COPY_HINT,
  KEEP_COPY_LABEL,
  NOTHING_READ,
  PURPOSE_TEXT,
  READ_FAILED,
  appliedText,
  confidenceText,
  fileProblem,
} from "../words";

/**
 * Optional help at the top of the enrolment form: read a photo of her ID card or her record, then offer what was
 * found. Nothing goes onto the form until a person ticks it and presses the button, values already typed are
 * never replaced unless ticked on purpose, and nothing is saved to her record until the enrolment is.
 */
export function PrefillPanel({
  purpose,
  current,
  onApply,
  keep,
  onKeep,
  onDocument,
}: {
  purpose: PrefillPurpose;
  /** What the form holds now, by the reader's keys. */
  current: CurrentValues;
  onApply: (patch: PrefillPatch) => void;
  /** Whether she agreed to a copy being kept in her record: one answer for every document on the form. */
  keep: boolean;
  onKeep: (keep: boolean) => void;
  /** The stored file this panel made; the new one replaces the old, which the server deletes after 24 hours. */
  onDocument: (documentId: string) => void;
}) {
  const text = PURPOSE_TEXT[purpose];
  const start = useStartPrefill();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [extractionId, setExtractionId] = useState<string | null>(null);
  const [stored, setStored] = useState(false);
  // Only the ticks a person changed; the rest follow the suggestion's own default.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [applied, setApplied] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const job = usePrefillExtraction(extractionId);

  const send = () => {
    const p = fileProblem(file);
    setProblem(p);
    if (p || !file) return;
    start.mutate(
      { file, purpose },
      {
        onSuccess: ({ extraction }) => {
          setExtractionId(extraction.id);
          setTicks({});
          setApplied(null);
          setFile(null);
          if (input.current) input.current.value = "";
          setStored(true);
          onDocument(extraction.document_id);
        },
      }
    );
  };

  const extraction = job.data;
  const reading =
    start.isPending ||
    (Boolean(extractionId) &&
      (job.isPending ||
        extraction?.status === "queued" ||
        extraction?.status === "running"));
  const suggestions =
    extraction?.status === "ready"
      ? suggestionsFrom(purpose, extraction.fields, current)
      : [];
  const checked = (key: string, byDefault: boolean) => ticks[key] ?? byDefault;
  const chosen = suggestions.filter(
    (s) => !s.same && checked(s.key, s.tickedByDefault)
  );

  const apply = () => {
    const patch = patchFor(chosen);
    onApply(patch);
    setApplied(patchSize(patch));
    setTicks({});
  };

  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">{text.title}</h2>
          <p className="mc-card-sub">{text.hint}</p>
        </div>
      </CardHeader>
      <CardBody>
        <label className="mc-label" htmlFor={`prefill-${purpose}`}>
          {text.choose}
        </label>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
          }}
        >
          <input
            id={`prefill-${purpose}`}
            ref={input}
            type="file"
            accept={ACCEPT}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setProblem(null);
              start.reset();
            }}
          />
          <button
            type="button"
            className="mc-btn mc-btn-sm"
            disabled={reading}
            onClick={send}
          >
            {start.isPending ? "Uploading…" : "Read the document"}
          </button>
        </div>
        <p className="mc-hint">
          JPEG, PNG, WebP or PDF, up to 10 MB. {ALWAYS_CHECK}
        </p>

        {problem && (
          <p className="mc-alert mc-alert-error" role="alert">
            {problem}
          </p>
        )}
        {start.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(
              start.error,
              "Could not upload the document."
            ).join(" ")}
          </p>
        )}
        {job.isError && (
          <p className="mc-alert mc-alert-error" role="alert">
            {refusalMessages(
              job.error,
              "Could not check on the document."
            ).join(" ")}
          </p>
        )}

        {reading && !start.isPending && (
          <p role="status" className="mc-hint">
            Reading the document…
          </p>
        )}

        {extraction?.status === "failed" && (
          <p className="mc-alert mc-alert-notice" role="alert">
            {extraction.error || READ_FAILED}
          </p>
        )}

        {extraction?.status === "ready" && suggestions.length === 0 && (
          <p className="mc-alert mc-alert-notice" role="status">
            {NOTHING_READ}
          </p>
        )}

        {suggestions.length > 0 && (
          <>
            <div
              className="mc-rows"
              aria-label="What was read"
              style={{ marginTop: 10 }}
            >
              {suggestions.map((s) => (
                <div key={s.key} className="mc-row">
                  <div className="mc-main">
                    <label
                      className="mc-check"
                      style={{
                        display: "flex",
                        gap: 8,
                        alignItems: "flex-start",
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Use ${s.label}`}
                        checked={!s.same && checked(s.key, s.tickedByDefault)}
                        disabled={s.same}
                        onChange={(e) =>
                          setTicks((t) => ({ ...t, [s.key]: e.target.checked }))
                        }
                      />
                      <span>
                        <span className="mc-title">{s.label}: </span>
                        <strong>{s.shown}</strong>
                      </span>
                    </label>
                    <div className="mc-meta">
                      {s.same ? (
                        <span>Already on the form.</span>
                      ) : (
                        <span
                          className={
                            s.needsAttention
                              ? "mc-badge mc-badge-medium"
                              : "mc-badge mc-badge-stable"
                          }
                        >
                          {confidenceText(s.confidence, s.needsAttention)}
                        </span>
                      )}
                      {s.replaces !== null && (
                        <span>
                          {" "}
                          Replaces what is on the form now: {s.replaces}.
                        </span>
                      )}
                      {s.note && <span> {s.note}.</span>}
                    </div>
                    {s.sourceText && (
                      <div className="mc-meta">Read from: {s.sourceText}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div
              style={{
                marginTop: 12,
                display: "flex",
                gap: 10,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="mc-btn"
                disabled={chosen.length === 0}
                onClick={apply}
              >
                {chosen.length === 0
                  ? "Nothing ticked"
                  : `Use the ticked values (${chosen.length})`}
              </button>
              {applied !== null && (
                <span className="mc-hint" role="status" style={{ margin: 0 }}>
                  {appliedText(applied)}
                </span>
              )}
            </div>
          </>
        )}

        {stored && (
          <div style={{ marginTop: 14 }}>
            <label
              className="mc-check"
              style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
            >
              <input
                type="checkbox"
                checked={keep}
                onChange={(e) => onKeep(e.target.checked)}
              />
              {KEEP_COPY_LABEL}
            </label>
            <p className="mc-hint">{KEEP_COPY_HINT}</p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
