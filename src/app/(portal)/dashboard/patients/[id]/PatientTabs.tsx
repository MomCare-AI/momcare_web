"use client";

import { useEffect, useRef, type ReactNode } from "react";

import {
  groupOf,
  visibleGroups,
  visiblePages,
  type PatientTab,
  type PatientTabContext,
} from "./patientTabGroups";

/**
 * Two rows: the six groups, and under the open group its own pages (hidden
 * when the group has only one). Opening a group lands on the page last used in
 * it during this visit, else its first page.
 */
export function PatientTabs({
  tab,
  onSelect,
  ctx,
  aside,
}: {
  tab: PatientTab;
  onSelect: (tab: PatientTab) => void;
  ctx: PatientTabContext;
  /** Something real at the right end of the groups row, so it is balanced. */
  aside?: ReactNode;
}) {
  const current = groupOf(tab);
  const lastInGroup = useRef<Partial<Record<string, PatientTab>>>({});
  useEffect(() => {
    lastInGroup.current[current.id] = tab;
  }, [tab, current.id]);

  const pages = visiblePages(current, ctx);

  return (
    <>
      <div className="mc-subnav">
        <nav className="mc-subnav-tabs" aria-label="Patient sections">
          {visibleGroups(ctx).map((group) => (
            <button
              key={group.id}
              type="button"
              className="mc-subnav-tab"
              aria-current={group.id === current.id ? "page" : undefined}
              onClick={() => {
                if (group.id === current.id) return;
                const remembered = lastInGroup.current[group.id];
                const first = visiblePages(group, ctx)[0].id;
                onSelect(
                  remembered &&
                    visiblePages(group, ctx).some((p) => p.id === remembered)
                    ? remembered
                    : first
                );
              }}
            >
              {group.label}
            </button>
          ))}
        </nav>
        <div className="mc-subnav-aside">{aside}</div>
      </div>
      {pages.length > 1 && (
        <nav className="mc-pagetabs" aria-label={`${current.label} pages`}>
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              className="mc-pagetab"
              aria-current={page.id === tab ? "page" : undefined}
              onClick={() => onSelect(page.id)}
            >
              {page.label}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
