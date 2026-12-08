"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AnnouncementForm } from "@/features/platform-admin/announcements/components/AnnouncementForm";
import { useAnnouncements } from "@/features/platform-admin/announcements/hooks";
import type { AnnouncementStatus } from "@/features/platform-admin/announcements/types";
import {
  SEVERITY_BADGE,
  STATUS_BADGE,
  audienceWords,
  severityWords,
} from "@/features/platform-admin/announcements/words";
import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { TagChip } from "@/shared/ui/TagChip";

type Filter = "" | AnnouncementStatus;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "published", label: "Published" },
  { value: "withdrawn", label: "Withdrawn" },
];

export default function AnnouncementsPage() {
  const router = useRouter();
  const [status, setStatus] = useState<Filter>("");
  const [page, setPage] = useState(1);
  const [writing, setWriting] = useState(false);
  const { data, isPending, isError, error, isPlaceholderData } =
    useAnnouncements(status, page);

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 className="mc-h1">Announcements</h1>
          <p className="mc-sub" style={{ marginBottom: 18 }}>
            Short notices shown in the portals and apps you choose, such as
            planned maintenance. They are worked out for each person when they
            open the app; nobody gets a separate message.
          </p>
        </div>
        <button
          type="button"
          className="mc-btn"
          onClick={() => setWriting(true)}
        >
          New announcement
        </button>
      </div>

      <div
        style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}
      >
        {FILTERS.map((f) => (
          <TagChip
            key={f.label}
            label={f.label}
            active={status === f.value}
            onClick={() => {
              setStatus(f.value);
              setPage(1);
            }}
          />
        ))}
      </div>

      <Card>
        {isPending ? (
          <CardBody>
            <div className="mc-rows">
              <RowSkeleton count={3} variant="plain" />
            </div>
          </CardBody>
        ) : isError ? (
          <CardBody>
            <EmptyState
              title="Could not load the announcements"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No announcements here"
              text="Write one to tell people about something coming up."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((a) => (
              <Link
                key={a.id}
                href={`/platform/announcements/${a.id}`}
                className="mc-row"
                aria-label={a.title}
              >
                <div className="mc-row-main">
                  <div
                    className="mc-row-title"
                    style={{
                      display: "flex",
                      gap: 10,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    {a.title}
                    <span className={STATUS_BADGE[a.status]}>
                      {a.status_display}
                    </span>
                    <span className={SEVERITY_BADGE[a.severity]}>
                      {severityWords(a.severity)}
                    </span>
                  </div>
                  <div className="mc-row-meta">{audienceWords(a)}</div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {a.published_at
                      ? `Published ${fmtDateTime(a.published_at)}`
                      : `Written ${fmtDateTime(a.created_at)}`}
                    {a.ends_at && <> · Ends {fmtDateTime(a.ends_at)}</>}
                  </div>
                </div>
              </Link>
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
          busy={isPlaceholderData}
        />
      )}

      {writing && (
        <AnnouncementForm
          onClose={() => setWriting(false)}
          onSaved={(a) => router.push(`/platform/announcements/${a.id}`)}
        />
      )}
    </>
  );
}
