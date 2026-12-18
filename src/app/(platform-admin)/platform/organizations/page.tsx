"use client";

import { useState } from "react";
import Link from "next/link";

import { Pager } from "@/features/platform-admin/components/Pager";
import {
  StatusBadge,
  TypeChip,
} from "@/features/platform-admin/components/StatusBadge";
import { fmtDate } from "@/features/platform-admin/components/format";
import { useOrganizations } from "@/features/platform-admin/hooks/usePlatformAdmin";
import type { DirectoryFilters } from "@/features/platform-admin/types";
import { useDebouncedValue } from "@/shared/hooks/useDebouncedValue";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { SelectField } from "@/shared/ui/SelectField";

const ORDERINGS = [
  { value: "name", label: "Name" },
  { value: "-patient_total", label: "Most patients" },
  { value: "-staff_total", label: "Most staff" },
  { value: "-location_total", label: "Most branches" },
  { value: "-reviewed_at", label: "Recently reviewed" },
];

export default function OrganizationsPage() {
  const [status, setStatus] = useState<DirectoryFilters["status"]>("");
  const [active, setActive] = useState<DirectoryFilters["is_active"]>("");
  const [ordering, setOrdering] = useState("name");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 250);

  const { data, isPending, isError, error, isPlaceholderData } =
    useOrganizations({
      status,
      is_active: active,
      search: debounced,
      ordering,
      page,
    });

  return (
    <>
      <div className="mc-head">
        <div style={{ minWidth: 0 }}>
          <h1 className="mc-h1">Organizations</h1>
          <p className="mc-sub">
            Hospitals that were approved and are, or were, live, with how big
            each is. Counts only; no patient information. NGOs are listed under
            Applications.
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
          style={{ width: "auto" }}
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
          style={{ width: "auto" }}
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
        <input
          maxLength={100}
          type="search"
          className="mc-input"
          style={{ flex: "1 1 220px", maxWidth: 320, marginLeft: "auto" }}
          placeholder="Search name, licence, owner or city"
          aria-label="Search organizations"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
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
              title="Could not load organizations"
              text={error?.message ?? "Try again in a moment."}
            />
          </CardBody>
        ) : data.results.length === 0 ? (
          <CardBody>
            <EmptyState
              title="No organizations match"
              text="Approve an application and it will appear here."
            />
          </CardBody>
        ) : (
          <div
            className="mc-rows"
            aria-busy={isPlaceholderData}
            style={{ opacity: isPlaceholderData ? 0.55 : 1 }}
          >
            {data.results.map((o) => (
              <Link
                key={o.id}
                href={`/platform/applications/hospital/${o.id}`}
                className="mc-row mc-row-link"
                style={{ textDecoration: "none", color: "inherit" }}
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
                    {o.name}
                    <TypeChip type="hospital" />
                    {!o.is_active && (
                      <span className="mc-badge mc-badge-neutral">
                        Deactivated
                      </span>
                    )}
                  </div>
                  <div className="mc-row-meta">
                    {[o.city, o.state, o.country].filter(Boolean).join(", ")}
                    {" · "}
                    {o.location_total} branches · {o.staff_total} staff ·{" "}
                    {o.patient_total} patients
                    {" · "}Owner {o.owner_name || o.owner_email || "—"}
                    {" · "}Approved {fmtDate(o.reviewed_at)}
                  </div>
                </div>
                <StatusBadge group={o.status} label={o.status_display} />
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
