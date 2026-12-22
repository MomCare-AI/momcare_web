"use client";

import { useState } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { FileSpreadsheet } from "lucide-react";

import { Panel } from "@/features/reports/components/Panel";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useImports } from "../hooks";
import { KIND_LABEL, STATUS, countsText } from "../words";
import s from "./bulk.module.css";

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
    <Panel
      title="Earlier imports"
      note="Open one to read its report again."
      flush
    >
      {q.isPending ? (
        <Loader size="sm" label="Loading the imports" />
      ) : q.isError ? (
        <p className="mc-alert mc-alert-error" role="alert">
          {q.error instanceof Error
            ? q.error.message
            : "Could not load the imports."}
        </p>
      ) : q.data.results.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet size={20} strokeWidth={1.9} aria-hidden />}
          title="No imports yet"
          text="Upload a file above to begin."
        />
      ) : (
        <>
          <div>
            {q.data.results.map((j) => (
              <article
                key={j.id}
                className={s.job}
                aria-label={`Import ${j.original_filename || j.id}`}
                data-open={selectedId === j.id ? "true" : undefined}
              >
                <span className="mc-dot" data-tone="soft" aria-hidden>
                  <FileSpreadsheet size={20} strokeWidth={1.9} />
                </span>
                <div>
                  <b>
                    {j.original_filename || KIND_LABEL[j.kind]}{" "}
                    <span className={STATUS[j.status].badge}>
                      {STATUS[j.status].label}
                    </span>
                  </b>
                  <p>
                    {KIND_LABEL[j.kind]} · uploaded{" "}
                    {formatZoned(j.created_at, zone)}
                  </p>
                  <p className={s.faint}>{countsText(j)}</p>
                </div>
                <button
                  type="button"
                  className="mc-btn-ghost mc-btn-sm"
                  aria-pressed={selectedId === j.id}
                  onClick={() => onSelect(j.id)}
                >
                  Open
                </button>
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
    </Panel>
  );
}
