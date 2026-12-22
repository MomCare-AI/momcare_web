"use client";

import { useState } from "react";
import { History } from "lucide-react";

import { ExportActivity } from "@/features/platform-admin/compliance/components/ExportActivity";
import { ActivityCharts } from "@/features/platform-admin/components/ActivityCharts";
import {
  actionText,
  ActorFace,
  actorOf,
  TargetDot,
} from "@/features/platform-admin/components/ActivityRow";
import { fmtDateTime } from "@/features/platform-admin/components/format";
import { Pager } from "@/features/platform-admin/components/Pager";
import { useActivity } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import type { ActivityEvent } from "@/features/platform-admin/types";
import {
  DataTable,
  FilterBar,
  LoadError,
  Nothing,
  Panel,
  RowsWait,
  SearchBox,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

/** The server's target types, in its own words. */
const TARGETS = [
  { value: "organization", label: "Hospital" },
  { value: "ngo", label: "NGO" },
  { value: "deactivation_request", label: "Deactivation request" },
  { value: "user", label: "User account" },
  { value: "platform", label: "Platform setting" },
  { value: "device_model", label: "Band model" },
  { value: "content", label: "Content version" },
  { value: "announcement", label: "Announcement" },
  { value: "support_ticket", label: "Support ticket" },
  { value: "plan", label: "Plan" },
  { value: "invoice", label: "Invoice" },
  { value: "ip_rule", label: "Admin IP rule" },
  { value: "retention", label: "Retention setting" },
];

const COLUMNS: Column<ActivityEvent>[] = [
  {
    key: "action",
    label: "What was done",
    width: "minmax(0, 2fr)",
    cell: (e) => (
      <Who
        picture={<TargetDot type={e.target_type} />}
        name={actionText(e.action)}
        sub={e.target_label}
      />
    ),
  },
  {
    key: "kind",
    label: "Kind",
    width: "minmax(0, 0.9fr)",
    cell: (e) => e.target_type_display,
  },
  {
    key: "organization",
    label: "Organization",
    width: "minmax(0, 1.2fr)",
    cell: (e) =>
      e.organization_name && e.organization_name !== e.target_label
        ? e.organization_name
        : "—",
  },
  {
    key: "who",
    label: "Done by",
    width: "minmax(0, 1.3fr)",
    full: true,
    cell: (e) => (
      <Who picture={<ActorFace event={e} size={36} />} name={actorOf(e)} />
    ),
  },
  {
    key: "when",
    label: "When",
    width: "158px",
    full: true,
    cell: (e) => fmtDateTime(e.created_at),
  },
];

export default function ActivityPage() {
  const [target, setTarget] = useState("");
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 250);
  const debouncedAction = useDebouncedValue(action, 250);

  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useActivity({
      action: debouncedAction.trim(),
      target_type: target,
      search: debounced,
      since,
      until,
      page,
    });

  const reset =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  return (
    <>
      <PageHeader title="Activity" />

      <FilterBar>
        <SelectField
          className="mc-input"
          aria-label="Filter by what it was done to"
          value={target}
          onChange={(e) => reset(setTarget)(e.target.value)}
        >
          <option value="">Anything</option>
          {TARGETS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </SelectField>
        <input
          maxLength={100}
          className="mc-input"
          size={20}
          placeholder="Action, e.g. hospital"
          aria-label="Filter by action"
          value={action}
          onChange={(e) => reset(setAction)(e.target.value)}
        />
        <label>
          From{" "}
          <input
            type="date"
            className="mc-input"
            value={since}
            onChange={(e) => reset(setSince)(e.target.value)}
          />
        </label>
        <label>
          To{" "}
          <input
            type="date"
            className="mc-input"
            value={until}
            onChange={(e) => reset(setUntil)(e.target.value)}
          />
        </label>
        <SearchBox
          label="Search activity"
          placeholder="Name, note or person"
          value={search}
          onChange={reset(setSearch)}
        />
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Counting actions" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <ActivityCharts rows={data.results} total={data.count} />
        )
      )}

      <Panel
        title="What administrators did"
        count={data?.count}
        flush
        tools={
          <ExportActivity
            filters={{
              action: debouncedAction.trim(),
              target_type: target,
              search: debounced,
              since,
              until,
            }}
          />
        }
      >
        {isPending ? (
          <RowsWait count={4} />
        ) : isError ? (
          <LoadError
            title="Could not load the activity"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length > 0 ? (
          <DataTable
            label="Activity"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(e) => e.id}
            below={(e) => e.note && <>Note: {e.note}</>}
            busy={isPlaceholderData}
          />
        ) : (
          <Nothing
            Icon={History}
            title="Nothing matches"
            text="Try a different filter, or a wider range of dates."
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
