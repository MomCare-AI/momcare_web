"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Upload } from "lucide-react";

import { Filter, Panel } from "@/features/daily-work/parts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useLabResults,
  useLabReviews,
  useLabTrend,
  useUploadLab,
} from "../hooks";
import { analyteLabel } from "../words";
import { LabTrend } from "./LabTrend";
import { ReviewRow } from "./LabQueue";
import { ResultRow } from "./ResultRow";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./labs.module.css";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

export function UploadModal({
  patientId,
  onClose,
}: {
  patientId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const upload = useUploadLab();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal
      open
      onClose={onClose}
      title="Upload a lab report"
      subtitle="A photo (JPEG, PNG or WebP, up to 10 MB) or a PDF (up to 10 pages). It is read automatically, then you check the values before anything reaches her record. Needs her consent to keep documents."
    >
      <label className="mc-label" htmlFor="lab-file">
        File <span className="mc-req">*</span>
      </label>
      <input
        id="lab-file"
        type="file"
        accept={ACCEPT}
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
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
          className="mc-btn"
          disabled={!file || upload.isPending}
          onClick={async () => {
            if (!file) return;
            setError(null);
            try {
              const review = await upload.mutateAsync({
                patient: patientId,
                file,
              });
              router.push(`/dashboard/labs/${review.id}`);
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "The report could not be uploaded."
              );
            }
          }}
        >
          {upload.isPending ? "Uploading…" : "Upload"}
        </button>
      </div>
    </Modal>
  );
}

/** One patient's lab history: reports and their state, verified results, and any analyte over time. */
export function PatientLabsPanel({
  patientId,
  canUpload,
}: {
  patientId: string;
  canUpload: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [page, setPage] = useState(1);
  const [analyte, setAnalyte] = useState("");
  const reviews = useLabReviews({
    status: "",
    mine: false,
    patient: patientId,
    page: 1,
  });
  const results = useLabResults(patientId, "", page);
  const trend = useLabTrend(patientId, analyte);

  const present = Array.from(
    new Map(
      (results.data?.results ?? []).map((r) => [r.analyte, r.analyte_label])
    ).entries()
  );

  return (
    <>
      <Panel
        flush
        title="Lab reports"
        count={reviews.data?.count}
        note="Only verified values count towards her readings and risk."
        aside={
          canUpload && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setUploading(true)}
            >
              <Upload size={17} strokeWidth={1.9} aria-hidden />
              Upload a report
            </button>
          )
        }
      >
        {reviews.isPending ? (
          <RowSkeleton count={2} variant="plain" />
        ) : reviews.isError ? (
          <EmptyState
            title="Could not load her lab reports"
            text={reviews.error?.message ?? ""}
          />
        ) : reviews.data.results.length === 0 ? (
          <EmptyState
            icon={<FlaskConical size={22} strokeWidth={1.9} aria-hidden />}
            title="No lab reports yet"
            text="Nothing has been sent or uploaded for her."
          />
        ) : (
          reviews.data.results.map((r) => <ReviewRow key={r.id} r={r} hers />)
        )}
      </Panel>

      {present.length > 0 && (
        <Panel
          title="One test over time"
          note="Her verified values in the order they were collected."
          aside={
            <Filter label="Test" htmlFor="lab-trend">
              <SelectField
                id="lab-trend"
                className="mc-input"
                value={analyte}
                onChange={(e) => setAnalyte(e.target.value)}
              >
                <option value="">Choose…</option>
                {present.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label || analyteLabel(code)}
                  </option>
                ))}
              </SelectField>
            </Filter>
          }
        >
          {analyte && trend.isPending ? (
            <RowSkeleton count={2} variant="plain" />
          ) : trend.isError ? (
            <p className="mc-field-error" role="alert">
              {trend.error?.message}
            </p>
          ) : trend.data ? (
            <LabTrend trend={trend.data} />
          ) : (
            <p className="mc-hint">Choose a test to draw its values.</p>
          )}
        </Panel>
      )}

      <Panel
        flush
        title="Verified results"
        count={results.data?.count}
        note="Newest collection first. Ranges are the ones printed on each report."
      >
        {results.isPending ? (
          <RowSkeleton count={3} variant="plain" />
        ) : results.isError ? (
          <EmptyState
            title="Could not load her results"
            text={results.error?.message ?? ""}
          />
        ) : results.data.results.length === 0 ? (
          <EmptyState
            title="No verified results"
            text="Results appear here once a clinician verifies a report."
          />
        ) : (
          <>
            {results.data.results.map((r) => (
              <ResultRow key={r.id} r={r} />
            ))}
            {results.data.total_pages > 1 && (
              <div className={s.pages}>
                <Pager
                  page={results.data.page}
                  totalPages={results.data.total_pages}
                  count={results.data.count}
                  onPage={setPage}
                />
              </div>
            )}
          </>
        )}
      </Panel>

      {uploading && (
        <UploadModal
          patientId={patientId}
          onClose={() => setUploading(false)}
        />
      )}
    </>
  );
}
