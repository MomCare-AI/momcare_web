/**
 * How the NGO portal's pages are grouped, the same way as the hospital's
 * (`app/(portal)/dashboard/hubs.ts`): the sidebar lists a few sections, and a
 * section with more than one page shows its pages as a row of tabs above the
 * page. Every page keeps its own address. This file is the only place the
 * grouping lives; a test fails for any NGO page that is in no section.
 */

import {
  BarChart3,
  CheckSquare,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  Siren,
  Watch,
} from "lucide-react";

import { pathIsUnder } from "@/app/(portal)/dashboard/components/pathIsUnder";
import type { NavItem } from "@/app/(portal)/dashboard/components/SidebarNavItem";
import type { HubTabRow } from "@/app/(portal)/dashboard/hubs";

/** A live count shown beside a tab (and added up on its section's entry). */
export type NgoBadgeKey = "unread" | "waiting";
export type NgoCounts = Record<NgoBadgeKey, number>;

export interface NgoHubTab {
  href: string;
  label: string;
  badge?: NgoBadgeKey;
  /** What that count is counting, said to screen readers. */
  badgeNoun?: string;
}

export interface NgoHub {
  key: string;
  label: string;
  Icon: NavItem["Icon"];
  tabs: NgoHubTab[];
}

export const NGO_HUBS: NgoHub[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    Icon: LayoutDashboard,
    tabs: [{ href: "/ngo/dashboard", label: "Dashboard" }],
  },
  {
    key: "bands",
    label: "Bands",
    Icon: Watch,
    tabs: [
      { href: "/ngo/bands", label: "Bands" },
      { href: "/ngo/applications", label: "Applications" },
      { href: "/ngo/beneficiaries", label: "Beneficiaries" },
    ],
  },
  {
    key: "emergencies",
    label: "Emergencies",
    Icon: Siren,
    tabs: [
      {
        href: "/ngo/emergencies",
        label: "Emergencies",
        badge: "waiting",
        badgeNoun: "waiting",
      },
      { href: "/ngo/fleet", label: "Fleet" },
    ],
  },
  {
    key: "outreach",
    label: "Outreach",
    Icon: HeartHandshake,
    tabs: [
      { href: "/ngo/community", label: "Community" },
      { href: "/ngo/camps", label: "Camps" },
      { href: "/ngo/programs", label: "Programs" },
    ],
  },
  {
    key: "operations",
    label: "Tasks & supplies",
    Icon: CheckSquare,
    tabs: [
      { href: "/ngo/tasks", label: "Tasks" },
      { href: "/ngo/supplies", label: "Supplies" },
    ],
  },
  {
    key: "reports",
    label: "Reports",
    Icon: BarChart3,
    tabs: [{ href: "/ngo/reports", label: "Reports" }],
  },
  {
    key: "inbox",
    label: "Inbox",
    Icon: Inbox,
    tabs: [
      {
        href: "/ngo/notifications",
        label: "Notifications",
        badge: "unread",
        badgeNoun: "unread",
      },
      { href: "/ngo/support", label: "Support" },
    ],
  },
];

/** The sidebar: one entry per section, linking to its first page, with its
 *  pages' counts added up; it stays highlighted on any of its pages (and on
 *  their detail pages, which sit under the same address). */
export function ngoNavItems(counts: NgoCounts): NavItem[] {
  return NGO_HUBS.map((hub) => {
    const badge = hub.tabs.reduce(
      (sum, tab) => sum + (tab.badge ? counts[tab.badge] : 0),
      0
    );
    const nouns = hub.tabs.flatMap((tab) =>
      tab.badge && counts[tab.badge] > 0 && tab.badgeNoun ? [tab.badgeNoun] : []
    );
    return {
      href: hub.tabs[0].href,
      label: hub.label,
      Icon: hub.Icon,
      matches: hub.tabs.map((tab) => tab.href),
      badge: badge > 0 ? badge : undefined,
      badgeNoun: nouns.length === 1 ? nouns[0] : undefined,
    };
  });
}

/** The section a page belongs to (its own page or one under it), or null. */
export function ngoHubFor(pathname: string): NgoHub | null {
  return (
    NGO_HUBS.find((hub) =>
      hub.tabs.some((tab) => pathIsUnder(pathname, tab.href))
    ) ?? null
  );
}

/** The row of tabs above a section's own page; null on a section with one
 *  page, and on a detail page (which has its own way back). */
export function ngoTabRowFor(
  pathname: string,
  counts: NgoCounts
): HubTabRow | null {
  const hub = NGO_HUBS.find((h) => h.tabs.some((t) => t.href === pathname));
  if (!hub || hub.tabs.length < 2) return null;
  return {
    label: hub.label,
    tabs: hub.tabs.map((tab) => ({
      href: tab.href,
      label: tab.label,
      badge: tab.badge && counts[tab.badge] > 0 ? counts[tab.badge] : undefined,
      badgeNoun: tab.badgeNoun,
    })),
  };
}
