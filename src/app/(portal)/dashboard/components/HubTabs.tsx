"use client";

import Link from "next/link";

import type { HubTabRow } from "../hubs";

/**
 * The pages of one hub, as a row of tabs above the page. Each tab is a real
 * link to that page's own address, so the browser's back button, bookmarks
 * and links from notifications all keep working; only the highlight and the
 * row itself are shared.
 */
export function HubTabs({
  row,
  pathname,
}: {
  row: HubTabRow;
  pathname: string;
}) {
  return (
    <nav className="mc-hubnav" aria-label={`${row.label} sections`}>
      {row.tabs.map((tab) => {
        const active = tab.href === pathname;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="mc-hubnav-link"
            aria-current={active ? "page" : undefined}
          >
            {tab.label}
            {tab.badge ? (
              <span
                className="mc-tab-count"
                aria-label={`${tab.badge} ${tab.badgeNoun ?? "waiting"}`}
              >
                {tab.badge > 99 ? "99+" : tab.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
