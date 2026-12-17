"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useImports } from "../hooks";
import { KIND_LABEL, STATUS, countsText } from "../words";

/** Every file this hospital has uploaded, newest first. */
export function ImportsList({
  zone,
  selectedId,
  onSelect,
}: {
  zone: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [page, setPage] = useState(1);
  const q = useImports(page);
  return (
    <Card>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Earlier imports</h2>
          <p className="mc-card-sub">Open one to read its report again.</p>
        </div>
      </CardHeader>
      <CardBody>
        {q.isPending ? (
          <div className="mc-rows">
            <RowSkeleton count={3} variant="plain" />
          </div>
        ) : q.isError ? (
          <p className="mc-alert mc-alert-error" role="alert">
            {q.error instanceof Error
              ? q.error.message
              : "Could not load the imports."}
          </p>
        ) : q.data.results.length === 0 ? (
          <EmptyState
            title="No imports yet"
            text="Upload a file above to begin."
          />
        ) : (
          <>
            <div className="mc-rows">
              {q.data.results.map((j) => (
                <article
                  key={j.id}
                  className="mc-row"
                  aria-label={`Import ${j.original_filename || j.id}`}
                >
                  <div className="mc-main">
                    <div className="mc-title">
                      {j.original_filename || KIND_LABEL[j.kind]}{" "}
                      <span className={STATUS[j.status].badge}>
                        {STATUS[j.status].label}
                      </span>
                    </div>
                    <div className="mc-meta">
                      {KIND_LABEL[j.kind]} · uploaded{" "}
                      {formatZoned(j.created_at, zone)}
                    </div>
                    <div className="mc-hint">{countsText(j)}</div>
                  </div>
                  <div className="mc-actions">
                    <button
                      type="button"
                      className="mc-btn-ghost mc-btn-sm"
                      aria-pressed={selectedId === j.id}
                      onClick={() => onSelect(j.id)}
                    >
                      Open
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <Pager
              page={page}
              totalPages={q.data.total_pages}
              count={q.data.count}
              onPage={setPage}
            />
          </>
        )}
      </CardBody>
    </Card>
  );
}
