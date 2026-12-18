"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Modal } from "@/shared/ui/Modal";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import {
  useLabResults,
  useLabReviews,
  useLabTrend,
  useUploadLab,
} from "../hooks";
import { analyteLabel, labNumber } from "../words";
import { LabTrend } from "./LabTrend";
import { ReviewRow } from "./LabQueue";
import { SelectField } from "@/shared/ui/SelectField";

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
      <Card>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Lab reports</h2>
            <p className="mc-card-sub">
              Sent by her or uploaded here. Only verified values count towards
              her readings and risk.
            </p>
          </div>
          {canUpload && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setUploading(true)}
            >
              Upload a report
            </button>
          )}
        </CardHeader>
        {reviews.isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={2} variant="plain" />
            </div>
          </CardBody>
        ) : reviews.isError ? (
          <CardBody>
            <EmptyState
              title="Could not load her lab reports"
              text={reviews.error?.message ?? ""}
            />
          </CardBody>
        ) : reviews.data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No lab reports yet"
              text="Nothing has been sent or uploaded for her."
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {reviews.data.results.map((r) => (
              <ReviewRow key={r.id} r={r} />
            ))}
          </div>
        )}
      </Card>

      <Card style={{ marginTop: 16 }}>
        <CardHeader>
          <div>
            <h2 className="mc-card-title">Verified results</h2>
            <p className="mc-card-sub">
              Newest collection first. Ranges are the ones printed on each
              report.
            </p>
          </div>
        </CardHeader>
        {results.isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          </CardBody>
        ) : results.isError ? (
          <CardBody>
            <EmptyState
              title="Could not load her results"
              text={results.error?.message ?? ""}
            />
          </CardBody>
        ) : results.data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No verified results"
              text="Results appear here once a clinician verifies a report."
            />
          </CardBody>
        ) : (
          <>
            <div className="mc-rows">
              {results.data.results.map((r) => (
                <div key={r.id} className="mc-row">
                  <div className="mc-row-main">
                    <div className="mc-row-title">
                      {r.analyte_label}: {labNumber(r.value)} {r.unit}
                    </div>
                    <div className="mc-row-meta">
                      {[
                        `Collected ${r.collected_on}`,
                        r.reference_text ? `range ${r.reference_text}` : null,
                        r.verified_by
                          ? `verified by ${r.verified_by.name}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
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
            {results.data.total_pages > 1 && (
              <div style={{ padding: "0 20px 16px" }}>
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
      </Card>

      {present.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <CardHeader>
            <div>
              <h2 className="mc-card-title">Over time</h2>
              <p className="mc-card-sub">
                Pick a test to see its verified values in order.
              </p>
            </div>
          </CardHeader>
          <CardBody>
            <label className="mc-label" htmlFor="lab-trend">
              Test
            </label>
            <SelectField
              id="lab-trend"
              className="mc-input"
              style={{ maxWidth: 260 }}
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
            <div style={{ marginTop: 14 }}>
              {analyte && trend.isPending ? (
                <RowSkeleton count={2} variant="plain" />
              ) : trend.isError ? (
                <p className="mc-field-error" role="alert">
                  {trend.error?.message}
                </p>
              ) : trend.data ? (
                <LabTrend trend={trend.data} />
              ) : null}
            </div>
          </CardBody>
        </Card>
      )}

      {uploading && (
        <UploadModal
          patientId={patientId}
          onClose={() => setUploading(false)}
        />
      )}
    </>
  );
}
