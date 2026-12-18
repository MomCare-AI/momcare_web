"use client";

import { useState } from "react";
import Link from "next/link";

import { Pager } from "@/features/platform-admin/components/Pager";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import {
  useDeskTickets,
  useMarkNotifications,
  useSupportNotifications,
} from "@/features/platform-admin/desk/hooks";
import {
  CATEGORIES,
  PRIORITIES,
  type DeskFilters,
} from "@/features/platform-admin/desk/types";
import {
  PRIORITY_BADGE,
  PRIORITY_LABEL,
  STATUS_BADGE,
} from "@/features/platform-admin/desk/words";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { TagChip } from "@/shared/ui/TagChip";
import { SelectField } from "@/shared/ui/SelectField";

const STATES = [
  { value: "open,waiting_on_platform", label: "Needs us" },
  { value: "waiting_on_customer", label: "Waiting on them" },
  { value: "resolved,closed", label: "Ended" },
  { value: "", label: "All" },
];

const OWNERS = [
  { value: "", label: "Assigned to anyone" },
  { value: "me", label: "Assigned to me" },
  { value: "none", label: "Unassigned" },
];

function Notifications() {
  const { data } = useSupportNotifications();
  const mark = useMarkNotifications();
  if (!data || data.results.length === 0) return null;
  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">New for you</h2>
          <p className="mc-card-sub">{data.unread_count} unread</p>
        </div>
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={mark.all.isPending}
          onClick={() => mark.all.mutate()}
        >
          Mark all as read
        </button>
      </CardHeader>
      <div className="mc-rows">
        {data.results.map((n) => (
          <div key={n.id} className="mc-row">
            <div className="mc-row-main">
              <div className="mc-row-title">{n.message}</div>
              <div className="mc-row-meta">{fmtDateTime(n.created_at)}</div>
            </div>
            {n.target?.kind === "support_ticket" ? (
              <Link
                href={`/platform/support/${n.target.id}`}
                className="mc-btn-ghost"
                onClick={() => mark.one.mutate(n.id)}
              >
                Open
              </Link>
            ) : (
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => mark.one.mutate(n.id)}
              >
                Mark as read
              </button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function SupportQueuePage() {
  const [status, setStatus] = useState("open,waiting_on_platform");
  const [owner, setOwner] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 250);

  const filters: DeskFilters = {
    status,
    category,
    priority,
    assigned_to: owner,
    q: debounced,
    page,
  };
  const { data, isPending, isError, error, isPlaceholderData } =
    useDeskTickets(filters);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Support</h1>
          <p className="mc-sub">
            Requests from hospitals and NGOs. They are told never to write
            patient details; if one slips through, open the request and remove
            it.
          </p>
        </div>
      </div>

      <Notifications />

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        {STATES.map((s) => (
          <TagChip
            key={s.label}
            label={s.label}
            active={status === s.value}
            onClick={() => reset(setStatus)(s.value)}
          />
        ))}
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
          aria-label="Filter by who it is assigned to"
          value={owner}
          onChange={(e) => reset(setOwner)(e.target.value)}
        >
          {OWNERS.map((o) => (
            <option key={o.label} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
          aria-label="Filter by priority"
          value={priority}
          onChange={(e) => reset(setPriority)(e.target.value)}
        >
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
          aria-label="Filter by topic"
          value={category}
          onChange={(e) => reset(setCategory)(e.target.value)}
        >
          <option value="">Any topic</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </SelectField>
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ flex: "1 1 200px", minWidth: 200, maxWidth: 320 }}
          placeholder="Reference, subject or hospital"
          aria-label="Search requests"
          value={search}
          onChange={(e) => reset(setSearch)(e.target.value)}
        />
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
              title="Could not load the requests"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No requests here"
              text="Nothing matches these filters."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((t) => (
              <Link
                key={t.id}
                href={`/platform/support/${t.id}`}
                className="mc-row mc-row-link"
                aria-label={`${t.reference} ${t.subject_redacted ? "subject removed" : t.subject}`}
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
                    {t.subject_redacted ? "Subject removed" : t.subject}
                    <span className={STATUS_BADGE[t.status]}>
                      {t.status_display}
                    </span>
                    <span className={PRIORITY_BADGE[t.priority]}>
                      {PRIORITY_LABEL[t.priority]}
                    </span>
                  </div>
                  <div className="mc-row-meta">
                    {t.reference} · {t.tenant.name} (
                    {t.tenant.kind === "ngo" ? "NGO" : "hospital"}) ·{" "}
                    {t.requester.name} · {t.category_display}
                  </div>
                  <div className="mc-row-meta" style={{ marginTop: 4 }}>
                    {t.assigned_to
                      ? `Assigned to ${t.assigned_to.name}`
                      : "Unassigned"}
                    {" · "}Last activity {fmtDateTime(t.last_message_at)}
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
    </>
  );
}
