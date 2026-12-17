"use client";

import { useState } from "react";
import Link from "next/link";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useLabReviews } from "../hooks";
import type { LabReviewRow, ReviewStatus } from "../types";
import {
  isReading,
  readingState,
  SOURCE_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "../words";

const TABS: { value: ReviewStatus | ""; label: string }[] = [
  { value: "pending", label: "Waiting" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "", label: "All" },
];

export function ReviewRow({ r }: { r: LabReviewRow }) {
  return (
    <Link
      href={`/dashboard/labs/${r.id}`}
      className="mc-row mc-row-link"
      style={{ color: "inherit" }}
    >
      <div className="mc-row-main">
        <div className="mc-row-title">
          {r.patient.full_name}
          {r.patient.mrn ? ` · MRN ${r.patient.mrn}` : ""}
        </div>
        <div className="mc-row-meta">
          {[
            r.source === "patient_app"
              ? SOURCE_LABEL.patient_app
              : `${SOURCE_LABEL.staff}${r.uploaded_by ? ` by ${r.uploaded_by.name}` : ""}`,
            formatDateTime(r.created_at),
            r.status === "pending" ? readingState(r.extraction_status) : null,
            r.status === "rejected" && r.reject_reason
              ? `${r.auto_check ? "Sent back automatically" : "Reason"}: ${r.reject_reason}`
              : null,
            r.status !== "pending" && r.reviewed_by
              ? `by ${r.reviewed_by.name}`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <span className={`mc-badge ${STATUS_BADGE[r.status]}`}>
        {isReading(r.extraction_status) && r.status === "pending"
          ? "Being read"
          : STATUS_LABEL[r.status]}
      </span>
    </Link>
  );
}

/** Every lab report the hospital has received, waiting ones first by default. */
export function LabQueue() {
  const [status, setStatus] = useState<ReviewStatus | "">("pending");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error } = useLabReviews({
    status,
    mine,
    patient: "",
    page,
  });

  return (
    <>
      <PageHeader
        title="Lab reports"
        description="Reports sent by patients or uploaded by staff. Nothing reaches her record until a clinician has checked the values against the photo and verified them."
      />

      <div className="mc-tabs-bar">
        <nav className="mc-tabs" aria-label="Report status">
          {TABS.map((t) => (
            <button
              key={t.label}
              type="button"
              className="mc-tab"
              aria-current={status === t.value ? "page" : undefined}
              onClick={() => {
                setStatus(t.value);
                setPage(1);
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="mc-tabs-actions">
          <label className="mc-check">
            <input
              type="checkbox"
              checked={mine}
              onChange={(e) => {
                setMine(e.target.checked);
                setPage(1);
              }}
            />
            Only patients I look after
          </label>
        </div>
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the lab reports"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title={
                status === "pending" ? "Nothing is waiting" : "No reports here"
              }
              text={
                status === "pending"
                  ? "Every report that has arrived has been decided."
                  : "No lab report matches this view."
              }
            />
          </CardBody>
        ) : (
          <div className="mc-rows">
            {data.results.map((r) => (
              <ReviewRow key={r.id} r={r} />
            ))}
          </div>
        )}
      </Card>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPage}
        />
      )}
    </>
  );
}
