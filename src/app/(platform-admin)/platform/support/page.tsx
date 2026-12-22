"use client";

import { useState } from "react";
import Link from "next/link";
import { LifeBuoy, MessageSquareDot } from "lucide-react";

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
  type DeskTicket,
} from "@/features/platform-admin/desk/types";
import {
  PRIORITY_BADGE,
  PRIORITY_LABEL,
  STATUS_BADGE,
  STATUS_LABEL,
} from "@/features/platform-admin/desk/words";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { DeskCharts } from "@/features/platform-admin/desk/components/DeskCharts";
import {
  DataTable,
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  PersonWho,
  RowsWait,
  SearchBox,
  Segments,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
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
    <Panel
      title="New for you"
      sub={`${data.unread_count} unread`}
      flush
      tools={
        <button
          type="button"
          className="mc-btn-ghost"
          disabled={mark.all.isPending}
          onClick={() => mark.all.mutate()}
        >
          Mark all as read
        </button>
      }
    >
      <div className="mc-rows" style={{ paddingBottom: 8 }}>
        {data.results.map((n) => (
          <div key={n.id} className="mc-row">
            <div className="mc-row-main">
              <Who
                picture={
                  <span className="mc-dot" data-tone="lime">
                    <MessageSquareDot size={20} strokeWidth={1.9} aria-hidden />
                  </span>
                }
                name={n.message}
                sub={fmtDateTime(n.created_at)}
              />
            </div>
            {n.target?.kind === "support_ticket" ? (
              <Link
                href={`/platform/support/${n.target.id}`}
                className="mc-btn-ghost mc-btn-sm"
                onClick={() => mark.one.mutate(n.id)}
              >
                Open
              </Link>
            ) : (
              <button
                type="button"
                className="mc-btn-ghost mc-btn-sm"
                onClick={() => mark.one.mutate(n.id)}
              >
                Mark as read
              </button>
            )}
          </div>
        ))}
      </div>
    </Panel>
  );
}

const COLUMNS: Column<DeskTicket>[] = [
  {
    key: "request",
    label: "Request",
    width: "minmax(0, 3fr)",
    cell: (t) => (
      <PersonWho
        id={t.requester.id}
        name={t.subject_redacted ? "Subject removed" : t.subject}
        sub={`${t.reference} · ${t.tenant.name} (${
          t.tenant.kind === "ngo" ? "NGO" : "hospital"
        }) · ${t.requester.name}`}
      />
    ),
  },
  {
    key: "topic",
    label: "Topic",
    width: "minmax(0, 1.2fr)",
    full: true,
    cell: (t) => t.category_display,
  },
  {
    key: "priority",
    label: "Priority",
    width: "92px",
    cell: (t) => (
      <span className={PRIORITY_BADGE[t.priority]}>
        {PRIORITY_LABEL[t.priority]}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    width: "176px",
    cell: (t) => (
      <span className={STATUS_BADGE[t.status]}>
        {STATUS_LABEL[t.status] ?? t.status_display}
      </span>
    ),
  },
  {
    key: "owner",
    label: "Handled by",
    width: "minmax(0, 1fr)",
    cell: (t) =>
      t.assigned_to ? `Assigned to ${t.assigned_to.name}` : "Unassigned",
  },
  {
    key: "last",
    label: "Last activity",
    width: "148px",
    cell: (t) => fmtDateTime(t.last_message_at),
  },
];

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
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useDeskTickets(filters);
  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <PageHeader title="Support" />

      <Notifications />

      <FilterBar>
        <Segments
          label="Status"
          options={STATES}
          value={status}
          onChange={reset(setStatus)}
        />
        <SelectField
          className="mc-input"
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
        <SearchBox
          label="Search requests"
          placeholder="Reference, subject or hospital"
          value={search}
          onChange={reset(setSearch)}
        />
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="chat" label="Opening the inbox" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <DeskCharts rows={data.results} total={data.count} />
        )
      )}

      <Panel
        title="Requests"
        count={data?.count}
        sub="People are told never to write patient details. If one slips through, open the request and remove it."
        flush
      >
        {isPending ? (
          <RowsWait count={4} />
        ) : isError ? (
          <LoadError
            title="Could not load the requests"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={LifeBuoy}
            title="No requests here"
            text="Nothing matches these filters."
          />
        ) : (
          <DataTable
            label="Requests"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(t) => t.id}
            hrefOf={(t) => `/platform/support/${t.id}`}
            nameOf={(t) =>
              `${t.reference} ${t.subject_redacted ? "subject removed" : t.subject}`
            }
            busy={isPlaceholderData}
          />
        )}
      </Panel>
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
