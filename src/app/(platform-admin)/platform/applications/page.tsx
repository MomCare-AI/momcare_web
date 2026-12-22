"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Inbox } from "lucide-react";

import { ApplicationCharts } from "@/features/platform-admin/components/ApplicationCharts";
import { PlatformPageSkeleton } from "@/features/platform-admin/components/PlatformSkeletons";
import { Pager } from "@/features/platform-admin/components/Pager";
import { StatusBadge } from "@/features/platform-admin/components/StatusBadge";
import { fmtDate } from "@/features/platform-admin/components/format";
import {
  useApplications,
  usePrefetchApplication,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import {
  GROUP_LABEL,
  type ApplicationFilters,
  type ApplicationRow,
  type OrgType,
  type StatusGroup,
} from "@/features/platform-admin/types";
import {
  FilterBar,
  DataTable,
  LoadError,
  Nothing,
  OrgDot,
  Panel,
  RowsWait,
  SearchBox,
  Segments,
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";

const TYPE_TABS: { value: OrgType | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "hospital", label: "Hospitals" },
  { value: "ngo", label: "NGOs" },
];

const GROUPS: (StatusGroup | "all")[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "suspended",
];

const asType = (v: string | null): OrgType | "all" =>
  v === "hospital" || v === "ngo" ? v : "all";

const asGroup = (v: string | null): StatusGroup | "all" =>
  GROUPS.includes(v as StatusGroup) && v !== "all" ? (v as StatusGroup) : "all";

const COLUMNS: Column<ApplicationRow>[] = [
  {
    key: "name",
    label: "Organization",
    width: "minmax(0, 2.4fr)",
    cell: (r) => (
      <Who
        picture={<OrgDot type={r.type} />}
        name={r.name}
        sub={[r.type === "hospital" ? "Hospital" : "NGO", r.location]
          .filter(Boolean)
          .join(" · ")}
      />
    ),
  },
  {
    key: "number",
    label: "Licence or registration",
    width: "minmax(0, 1.3fr)",
    cell: (r) => r.identifier || "Not given",
    full: true,
  },
  {
    key: "submitted",
    label: "Submitted",
    width: "minmax(0, 0.9fr)",
    cell: (r) => fmtDate(r.submitted_at),
  },
  {
    key: "decided",
    label: "Decided",
    width: "minmax(0, 0.9fr)",
    cell: (r) =>
      r.reviewed_at
        ? fmtDate(r.reviewed_at)
        : r.group === "pending"
          ? "Not yet"
          : "No date kept",
  },
  {
    key: "status",
    label: "Status",
    width: "184px",
    cell: (r) => <StatusBadge group={r.group} label={r.status_label} />,
    full: true,
  },
];

function Applications() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // Filters start from the URL (so a refresh or a shared link keeps the view)
  // and are written back to it as they change.
  const [type, setType] = useState(() => asType(params.get("type")));
  const [group, setGroup] = useState(() => asGroup(params.get("status")));
  const [search, setSearch] = useState(() => params.get("q") ?? "");
  const debouncedSearch = useDebouncedValue(search, 250);

  const [pageNo, setPageNo] = useState(1);
  // A new filter starts again at the first page.
  const changeFilter =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPageNo(1);
    };

  const filters: ApplicationFilters = useMemo(
    () => ({ type, group, search: debouncedSearch, page: pageNo }),
    [type, group, debouncedSearch, pageNo]
  );

  useEffect(() => {
    const next = new URLSearchParams();
    if (type !== "all") next.set("type", type);
    if (group !== "all") next.set("status", group);
    if (debouncedSearch.trim()) next.set("q", debouncedSearch.trim());
    const qs = next.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    const current = params.toString();
    if (qs !== current) router.replace(url, { scroll: false });
  }, [type, group, debouncedSearch, pathname, params, router]);

  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useApplications(filters);
  const prefetch = usePrefetchApplication();
  const filtered = type !== "all" || group !== "all" || search.trim() !== "";

  const clear = () => {
    setType("all");
    setGroup("all");
    setSearch("");
    setPageNo(1);
  };

  return (
    <>
      <PageHeader title="Applications" />

      <FilterBar>
        <Segments
          tabs
          label="Organization type"
          options={TYPE_TABS}
          value={type}
          onChange={changeFilter(setType)}
        />
        <Segments
          label="Status"
          options={GROUPS.map((g) => ({
            value: g,
            label: g === "all" ? "Any status" : GROUP_LABEL[g],
          }))}
          value={group}
          onChange={changeFilter(setGroup)}
        />
        <SearchBox
          label="Search applications"
          placeholder="Name, number or place"
          value={search}
          onChange={changeFilter(setSearch)}
        />
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Counting applications" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <ApplicationCharts
            rows={data.results}
            total={data.count}
            group={group}
            onGroup={changeFilter(setGroup)}
          />
        )
      )}

      <Panel title="Applications" count={data?.count} flush>
        {isPending ? (
          <RowsWait />
        ) : isError ? (
          <LoadError
            title="Could not load applications"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Inbox}
            title="No applications match"
            text="Try a different status or clear the search."
            actions={
              filtered ? (
                <button type="button" className="mc-btn-ghost" onClick={clear}>
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <DataTable
            label="Applications"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(r) => r.key}
            hrefOf={(r) => `/platform/applications/${r.type}/${r.id}`}
            onWarm={(r) => void prefetch(r.type, r.id)}
            busy={isPlaceholderData}
          />
        )}
      </Panel>
      {data && (
        <Pager
          page={data.page}
          totalPages={data.total_pages}
          count={data.count}
          onPage={setPageNo}
          busy={isPlaceholderData}
        />
      )}
    </>
  );
}

export default function ApplicationsPage() {
  // `useSearchParams` needs a Suspense boundary so the rest of the page can
  // be prerendered.
  return (
    <Suspense fallback={<PlatformPageSkeleton />}>
      <Applications />
    </Suspense>
  );
}
