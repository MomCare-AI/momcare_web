"use client";

import { memo } from "react";
import Link from "next/link";

import { usePrefetchApplication } from "../hooks/usePlatformAdmin";
import type { ApplicationRow } from "../types";
import { OrgDot } from "../ui/parts";
import { fmtDate } from "./format";
import { StatusBadge } from "./StatusBadge";

/**
 * One organization in a short list: links to its review page, and warms that
 * page's data when the row is hovered, focused or touched so opening it is
 * instant. Memoised so typing in a search box does not re-render every row.
 */
export const OrgRowItem = memo(function OrgRowItem({
  row,
}: {
  row: ApplicationRow;
}) {
  const prefetch = usePrefetchApplication();
  const warm = () => void prefetch(row.type, row.id);

  return (
    <Link
      href={`/platform/applications/${row.type}/${row.id}`}
      className="mc-feed-row"
      onMouseEnter={warm}
      onFocus={warm}
      onTouchStart={warm}
    >
      <OrgDot type={row.type} />
      <span className="mc-feed-text">
        <b>{row.name}</b>
        <span>
          {[row.type === "hospital" ? "Hospital" : "NGO", row.location]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span className="mc-feed-end">
        <StatusBadge group={row.group} label={row.status_label} />
        <span>{fmtDate(row.submitted_at)}</span>
      </span>
    </Link>
  );
});
