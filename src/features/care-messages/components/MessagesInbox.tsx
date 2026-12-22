"use client";

import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { refusalMessages } from "@/core/api/request";
import { Pager } from "@/features/platform-admin/components/Pager";
import { formatZoned } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PageHeader } from "@/shared/ui/PageHeader";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

import { useInbox } from "../hooks";
import type { InboxRow, InboxStatus } from "../types";
import {
  EMPTY_TEXT,
  EXPECTATION_TEXT,
  FEATURE_OFF_TEXT,
  STATUS_FILTERS,
  dueText,
  NEEDS_CALL_TEXT,
  isFeatureOff,
  selfHarmFirst,
} from "../words";

function Row({ r, zone }: { r: InboxRow; zone: string | null }) {
  const name = r.patient?.name ?? "A patient";
  const due = r.open_count > 0 ? dueText(r.oldest_due_at) : null;
  const href = r.patient ? `/dashboard/messages/${r.patient.id}` : null;
  const body = (
    <div className="mc-main" style={{ minWidth: 0 }}>
      <div className="mc-title">
        {href ? (
          <Link href={href} style={{ color: "inherit" }}>
            {name}
          </Link>
        ) : (
          name
        )}{" "}
        {r.urgent_count > 0 && (
          <span className="mc-badge mc-badge-critical">
            Urgent{r.urgent_count > 1 ? ` (${r.urgent_count})` : ""}
          </span>
        )}{" "}
        {r.open_count > 0 && (
          <span className="mc-badge mc-badge-info">{r.open_count} waiting</span>
        )}
      </div>
      {(r.has_open_self_harm || r.open_danger_signs.length > 0) && (
        <div
          style={{ display: "flex", flexWrap: "wrap", gap: 4, margin: "3px 0" }}
        >
          {r.has_open_self_harm && (
            <span className="mc-badge mc-badge-critical">
              {NEEDS_CALL_TEXT}
            </span>
          )}
          {r.open_danger_signs.map((s) => (
            <span key={s.code} className="mc-badge mc-badge-high">
              {s.label}
            </span>
          ))}
        </div>
      )}
      {r.last_message && (
        <p
          className="mc-meta"
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            margin: "2px 0",
          }}
        >
          {r.last_message.text}
        </p>
      )}
      <div className="mc-meta tabular-nums">
        {due && (
          <>
            <span
              className={due.overdue ? "mc-badge mc-badge-medium" : undefined}
            >
              {due.text}
            </span>
            {" · "}
          </>
        )}
        {r.open_count > 0
          ? r.owner
            ? `Owner: ${r.owner.name}`
            : "No owner yet"
          : "Answered"}
        {" · "}last message {formatZoned(r.last_message_at, zone)}
        {r.patient?.location ? ` · ${r.patient.location.name}` : ""}
      </div>
    </div>
  );
  return (
    <article
      className="mc-row"
      aria-label={`Messages from ${name}`}
      data-urgent={r.urgent_count > 0 || undefined}
      data-self-harm={r.has_open_self_harm || undefined}
      style={{
        alignItems: "flex-start",
        ...(r.urgent_count > 0
          ? { boxShadow: "inset 3px 0 0 var(--c-critical)" }
          : null),
      }}
    >
      {body}
      {href && (
        <div className="mc-actions" style={{ marginBottom: 0 }}>
          <Link href={href} className="mc-btn-ghost mc-btn-sm">
            Open
          </Link>
        </div>
      )}
    </article>
  );
}

/**
 * The care team's message inbox: one row per mother with a message waiting (urgent first, then overdue,
 * then the oldest due), or the answered ones under Handled. Opening a row opens her conversation.
 */
export function MessagesInbox({
  zone,
  branches,
  initialStatus = "open",
}: {
  zone: string | null;
  /** The hospital's branches, for the admin's filter; omitted for everyone else. */
  branches?: { id: string; name: string }[];
  initialStatus?: InboxStatus;
}) {
  const [status, setStatus] = useState<InboxStatus>(initialStatus);
  const [location, setLocation] = useState("");
  const [page, setPage] = useState(1);
  const q = useInbox({ status, location, page });
  // The urgent count beside its filter, in red: a separate one-row ask, so it shows on every filter.
  const urgent = useInbox({ status: "urgent", location, page: 1 });
  const urgentCount = urgent.data?.count ?? 0;

  const header = <PageHeader title="Messages" description={EXPECTATION_TEXT} />;

  if (q.isError && isFeatureOff(q.error))
    return (
      <>
        {header}
        <p className="mc-alert mc-alert-notice">{FEATURE_OFF_TEXT}</p>
      </>
    );

  return (
    <>
      {header}
      <Card>
        <CardHeader>
          <div
            className="mc-segmented"
            role="tablist"
            aria-label="Which messages"
          >
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={status === f.value}
                className="mc-segment"
                style={
                  status === f.value
                    ? { background: "var(--c-teal)", color: "#fff" }
                    : undefined
                }
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
              >
                {f.label}
                {f.value === "urgent" && urgentCount > 0 && (
                  <>
                    {" "}
                    <span
                      className="mc-badge mc-badge-critical"
                      aria-label={`${urgentCount} urgent`}
                    >
                      {urgentCount}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
          {branches && branches.length > 1 && (
            <div style={{ minWidth: 200 }}>
              <label className="mc-label" htmlFor="messages-branch">
                Branch
              </label>
              <SelectField
                id="messages-branch"
                className="mc-input"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
        </CardHeader>
        <CardBody>
          {q.isPending ? (
            <RowSkeleton count={4} />
          ) : q.isError ? (
            <p className="mc-alert mc-alert-error" role="alert">
              {refusalMessages(q.error, "Could not load the messages.").join(
                " "
              )}
            </p>
          ) : q.data.results.length === 0 ? (
            <EmptyState
              icon={<MessagesSquare size={20} strokeWidth={1.9} aria-hidden />}
              title="Nothing here"
              text={EMPTY_TEXT[status]}
            />
          ) : (
            <>
              <div className="mc-rows">
                {selfHarmFirst(q.data.results).map((r, i) => (
                  <Row key={r.patient?.id ?? `row-${i}`} r={r} zone={zone} />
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
    </>
  );
}
