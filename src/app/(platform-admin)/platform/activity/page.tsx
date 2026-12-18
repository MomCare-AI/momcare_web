"use client";

import { useState } from "react";

import { ExportActivity } from "@/features/platform-admin/compliance/components/ExportActivity";
import { ActivityRow } from "@/features/platform-admin/components/ActivityRow";
import { Pager } from "@/features/platform-admin/components/Pager";
import { useActivity } from "@/features/platform-admin/hooks/usePlatformAdmin";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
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

export default function ActivityPage() {
  const [target, setTarget] = useState("");
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [since, setSince] = useState("");
  const [until, setUntil] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 250);
  const debouncedAction = useDebouncedValue(action, 250);

  const { data, isPending, isError, error, isPlaceholderData } = useActivity({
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
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Activity</h1>
          <p className="mc-sub">
            Everything a platform administrator has done: who, what, when and
            why.
          </p>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <SelectField
          className="mc-input"
          style={{ width: "auto" }}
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
          style={{ width: 150 }}
          placeholder="Action, e.g. hospital"
          aria-label="Filter by action"
          value={action}
          onChange={(e) => reset(setAction)(e.target.value)}
        />
        <label className="mc-hint" style={{ margin: 0 }}>
          From{" "}
          <input
            type="date"
            className="mc-input"
            style={{ width: "auto" }}
            value={since}
            onChange={(e) => reset(setSince)(e.target.value)}
          />
        </label>
        <label className="mc-hint" style={{ margin: 0 }}>
          To{" "}
          <input
            type="date"
            className="mc-input"
            style={{ width: "auto" }}
            value={until}
            onChange={(e) => reset(setUntil)(e.target.value)}
          />
        </label>
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ flex: "1 1 200px", maxWidth: 300, marginLeft: "auto" }}
          placeholder="Search name, note or person"
          aria-label="Search activity"
          value={search}
          onChange={(e) => reset(setSearch)(e.target.value)}
        />
      </div>

      <div style={{ marginBottom: 16 }}>
        <ExportActivity
          filters={{
            action: debouncedAction.trim(),
            target_type: target,
            search: debounced,
            since,
            until,
          }}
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
              title="Could not load the activity"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length > 0 ? (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((e) => (
              <ActivityRow key={e.id} event={e} />
            ))}
          </div>
        ) : (
          <CardBody>
            <EmptyState
              title="Nothing matches"
              text="Try a different filter, or a wider range of dates."
            />
          </CardBody>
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
