"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "motion/react";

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
  // On a narrow screen the row scrolls: bring the open page's tab into view.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = nav.current;
    const open = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && open)
      row.scrollLeft =
        open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav ref={nav} className="mc-hubnav" aria-label={`${row.label} sections`}>
      {row.tabs.map((tab) => {
        const active = tab.href === pathname;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className="mc-hubnav-link"
            aria-current={active ? "page" : undefined}
          >
            {active && (
              <motion.span
                layoutId={`mc-hubnav-${row.label}`}
                className="mc-hubnav-pill"
                aria-hidden
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            )}
            <span className="mc-hubnav-text">{tab.label}</span>
            {tab.badge ? (
              <span
                className="mc-tab-count"
                aria-label={`${tab.badge} ${tab.badgeNoun ?? "waiting"}`}
              >
                {tab.badge > 99 ? "99+" : tab.badge}
              </span>
            ) : null}
            {tab.urgentBadge ? (
              <span
                className="mc-tab-count mc-tab-count-urgent"
                aria-label={`${tab.urgentBadge} urgent`}
              >
                {tab.urgentBadge > 99 ? "99+" : tab.urgentBadge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
