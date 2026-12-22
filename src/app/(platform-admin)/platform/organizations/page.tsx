"use client";

import { useState } from "react";
import { Building2 } from "lucide-react";

import { DirectoryCharts } from "@/features/platform-admin/components/DirectoryCharts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { StatusBadge } from "@/features/platform-admin/components/StatusBadge";
import { fmtDate, num } from "@/features/platform-admin/components/format";
import {
  useOrganizations,
  usePrefetchApplication,
} from "@/features/platform-admin/hooks/usePlatformAdmin";
import type {
  DirectoryFilters,
  DirectoryRow,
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
  Who,
  type Column,
} from "@/features/platform-admin/ui/parts";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { SelectField } from "@/shared/ui/SelectField";

const ORDERINGS = [
  { value: "name", label: "Name" },
  { value: "-patient_total", label: "Most patients" },
  { value: "-staff_total", label: "Most staff" },
  { value: "-location_total", label: "Most branches" },
  { value: "-reviewed_at", label: "Recently reviewed" },
];

const COLUMNS: Column<DirectoryRow>[] = [
  {
    key: "name",
    label: "Hospital",
    width: "minmax(0, 2.2fr)",
    cell: (o) => (
      <Who
        picture={<OrgDot type="hospital" />}
        name={o.name}
        sub={[o.city, o.state, o.country].filter(Boolean).join(", ")}
      />
    ),
  },
  {
    key: "owner",
    label: "Owner",
    width: "minmax(0, 1.3fr)",
    cell: (o) => o.owner_name || o.owner_email || "—",
    full: true,
  },
  {
    key: "patients",
    label: "Patients",
    width: "84px",
    end: true,
    cell: (o) => <b>{num(o.patient_total)}</b>,
  },
  {
    key: "staff",
    label: "Staff",
    width: "64px",
    end: true,
    cell: (o) => num(o.staff_total),
  },
  {
    key: "branches",
    label: "Branches",
    width: "76px",
    end: true,
    cell: (o) => num(o.location_total),
  },
  {
    key: "approved",
    label: "Approved on",
    width: "116px",
    cell: (o) => fmtDate(o.reviewed_at),
  },
  {
    key: "status",
    label: "Status",
    width: "146px",
    full: true,
    cell: (o) => (
      <span className="mc-head-badges">
        <StatusBadge group={o.status} label={o.status_display} />
        {!o.is_active && (
          <span className="mc-badge mc-badge-neutral">Deactivated</span>
        )}
      </span>
    ),
  },
];

export default function OrganizationsPage() {
  const [status, setStatus] = useState<DirectoryFilters["status"]>("");
  const [active, setActive] = useState<DirectoryFilters["is_active"]>("");
  const [ordering, setOrdering] = useState("name");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 250);

  const prefetch = usePrefetchApplication();
  const { data, isPending, isError, error, isPlaceholderData, refetch } =
    useOrganizations({
      status,
      is_active: active,
      search: debounced,
      ordering,
      page,
    });

  return (
    <>
      <PageHeader title="Organizations" />

      <FilterBar>
        <SelectField
          className="mc-input"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as DirectoryFilters["status"]);
            setPage(1);
          }}
        >
          <option value="">Approved and suspended</option>
          <option value="approved">Approved</option>
          <option value="suspended">Suspended</option>
        </SelectField>
        <SelectField
          className="mc-input"
          aria-label="Filter by access"
          value={active}
          onChange={(e) => {
            setActive(e.target.value as DirectoryFilters["is_active"]);
            setPage(1);
          }}
        >
          <option value="">Active or deactivated</option>
          <option value="true">Active only</option>
          <option value="false">Deactivated only</option>
        </SelectField>
        <SelectField
          className="mc-input"
          aria-label="Sort by"
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
        >
          {ORDERINGS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </SelectField>
        <SearchBox
          label="Search organizations"
          placeholder="Name, licence, owner or city"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
      </FilterBar>

      {isPending ? (
        <Panel>
          <Loader kind="report" label="Counting hospitals" />
        </Panel>
      ) : (
        data &&
        data.results.length > 0 && (
          <DirectoryCharts rows={data.results} total={data.count} />
        )
      )}

      <Panel
        title="Hospitals"
        count={data?.count}
        sub="Approved hospitals, now or before. NGOs are under Applications."
        flush
      >
        {isPending ? (
          <RowsWait count={4} />
        ) : isError ? (
          <LoadError
            title="Could not load organizations"
            message={error?.message}
            onRetry={() => void refetch()}
          />
        ) : data.results.length === 0 ? (
          <Nothing
            Icon={Building2}
            title="No organizations match"
            text="Approve an application and it will appear here."
          />
        ) : (
          <DataTable
            label="Hospitals"
            columns={COLUMNS}
            rows={data.results}
            keyOf={(o) => o.id}
            hrefOf={(o) => `/platform/applications/hospital/${o.id}`}
            onWarm={(o) => void prefetch("hospital", o.id)}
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
