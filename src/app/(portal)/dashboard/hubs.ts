/**
 * How the hospital portal's pages are grouped.
 *
 * The sidebar used to list every page (up to 18 entries). It now lists eight
 * "hubs" (Quick lookup has its own entry, at the owner's request); each hub shows its pages as a row of tabs above the page. Related
 * work sits in one place, and every page keeps its own address, so links,
 * notifications, bookmarks and the back button behave exactly as before.
 *
 * This file is the only place the grouping lives: the sidebar entry, the tab
 * row and "which hub is this page in" are all derived from it. Who may see a
 * page is unchanged from the old flat menu (the `adminOnly` and
 * `locationManagerToo` rules were copied across, not reinvented).
 */

import {
  ArrowRightLeft,
  BarChart3,
  Bell,
  ClipboardList,
  Search,
  ShieldCheck,
  Users,
  Watch,
} from "lucide-react";

import { pathIsUnder } from "./components/pathIsUnder";
import type { NavItem } from "./components/SidebarNavItem";

/** A live count shown beside a tab (and added up on its hub's sidebar entry). */
export type BadgeKey = "unread" | "referrals" | "messages" | "messagesUrgent";

export interface HubTab {
  href: string;
  label: string;
  /** Only the hospital admin sees it (and a branch manager, if also set below). */
  adminOnly?: boolean;
  locationManagerToo?: boolean;
  badge?: BadgeKey;
  /** A second count, shown in red beside the first: the urgent part of it. */
  urgentBadge?: BadgeKey;
  /** What that count is counting, said to screen readers ("waiting" if unset). */
  badgeNoun?: string;
  /** Other routes that belong under this tab (its detail pages), by prefix. */
  owns?: string[];
  /** A hospital feature switch: the tab is hidden once the server says the switch is off. */
  feature?: "care_messages";
}

export interface Hub {
  key: string;
  label: string;
  Icon: NavItem["Icon"];
  /** What the hub's sidebar count is counting, said to screen readers. */
  badgeNoun?: string;
  tabs: HubTab[];
}

export interface HubContext {
  isAdmin: boolean;
  /** Manages at least one active branch (opens the branch reports). */
  managesBranch: boolean;
  /** Feature switches the server reported as off (unknown = shown). */
  featuresOff?: HubTab["feature"][];
}

export type HubCounts = Record<BadgeKey, number>;

export const HUBS: Hub[] = [
  {
    key: "patients",
    label: "Patients",
    Icon: Users,
    tabs: [
      {
        href: "/dashboard",
        label: "Overview",
        // A patient's own page, and the old /dashboard/patients list address.
        owns: ["/dashboard/patients"],
      },
    ],
  },
  {
    key: "lookup",
    label: "Quick lookup",
    Icon: Search,
    tabs: [{ href: "/dashboard/lookup", label: "Quick lookup" }],
  },
  {
    key: "care",
    label: "Care work",
    Icon: ClipboardList,
    tabs: [
      { href: "/dashboard/alerts", label: "Alerts" },
      { href: "/dashboard/tasks", label: "Tasks & handovers" },
      { href: "/dashboard/symptoms", label: "Symptom reports" },
      { href: "/dashboard/labs", label: "Lab reports" },
      { href: "/dashboard/appointments", label: "Appointments" },
    ],
  },
  {
    key: "referrals",
    label: "Transfers & referrals",
    Icon: ArrowRightLeft,
    badgeNoun: "waiting",
    tabs: [
      { href: "/dashboard/emergencies", label: "Emergency transport" },
      { href: "/dashboard/transfers", label: "Patient transfers" },
      {
        href: "/dashboard/community-referrals",
        label: "Community referrals",
        badge: "referrals",
      },
    ],
  },
  {
    key: "devices",
    label: "Devices",
    Icon: Watch,
    tabs: [
      { href: "/dashboard/devices", label: "Bands" },
      { href: "/dashboard/devices/calibration", label: "Calibration checks" },
    ],
  },
  {
    key: "inbox",
    label: "Inbox & help",
    Icon: Bell,
    tabs: [
      {
        href: "/dashboard/notifications",
        label: "Notifications",
        badge: "unread",
        badgeNoun: "unread",
      },
      {
        href: "/dashboard/messages",
        label: "Messages",
        badge: "messages",
        badgeNoun: "waiting",
        urgentBadge: "messagesUrgent",
        feature: "care_messages",
      },
      { href: "/dashboard/support", label: "Support" },
    ],
  },
  {
    key: "reports",
    label: "Reports & insights",
    Icon: BarChart3,
    tabs: [
      {
        href: "/dashboard/reports",
        label: "Executive dashboard",
        adminOnly: true,
        locationManagerToo: true,
      },
      { href: "/dashboard/account-insights", label: "Account insights" },
    ],
  },
  {
    key: "admin",
    label: "Administration",
    Icon: ShieldCheck,
    tabs: [
      {
        href: "/dashboard/governance",
        label: "System governance",
        adminOnly: true,
      },
      {
        href: "/dashboard/bulk-import",
        label: "Bulk onboarding",
        adminOnly: true,
      },
      {
        href: "/dashboard/account-closures",
        label: "Account closures",
        adminOnly: true,
      },
      { href: "/dashboard/billing", label: "Plan & billing", adminOnly: true },
    ],
  },
];

/** Hidden rather than disabled: a greyed-out link tells somebody only that
 *  they are not trusted with it, without saying why. */
export function isTabVisible(tab: HubTab, ctx: HubContext): boolean {
  if (tab.feature && ctx.featuresOff?.includes(tab.feature)) return false;
  if (!tab.adminOnly) return true;
  return ctx.isAdmin || (Boolean(tab.locationManagerToo) && ctx.managesBranch);
}

export function visibleTabs(hub: Hub, ctx: HubContext): HubTab[] {
  return hub.tabs.filter((tab) => isTabVisible(tab, ctx));
}

function ownsPath(tab: HubTab, pathname: string): boolean {
  return [tab.href, ...(tab.owns ?? [])].some((base) =>
    pathIsUnder(pathname, base)
  );
}

/** Every address a hub covers, for the sidebar's "current section" highlight. */
export function hubMatches(hub: Hub, ctx: HubContext): string[] {
  return visibleTabs(hub, ctx).flatMap((tab) => [
    tab.href,
    ...(tab.owns ?? []),
  ]);
}

/** The sidebar: one entry per hub the person can open anything in. Its link
 *  goes to the hub's first page; its badge adds up the hub's tab counts. */
export function hubNavItems(ctx: HubContext, counts: HubCounts): NavItem[] {
  const items: NavItem[] = [];
  for (const hub of HUBS) {
    const tabs = visibleTabs(hub, ctx);
    if (tabs.length === 0) continue;
    const badge = tabs.reduce(
      (sum, tab) => sum + (tab.badge ? counts[tab.badge] : 0),
      0
    );
    const urgent = tabs.reduce(
      (sum, tab) => sum + (tab.urgentBadge ? counts[tab.urgentBadge] : 0),
      0
    );
    items.push({
      href: tabs[0].href,
      label: hub.label,
      Icon: hub.Icon,
      matches: hubMatches(hub, ctx),
      badge: badge > 0 ? badge : undefined,
      badgeNoun: hub.badgeNoun,
      urgentBadge: urgent > 0 ? urgent : undefined,
    });
  }
  return items;
}

export interface HubTabRow {
  /** The hub's name, for the row's accessible label. */
  label: string;
  tabs: {
    href: string;
    label: string;
    badge?: number;
    badgeNoun?: string;
    urgentBadge?: number;
  }[];
}

/**
 * The row of tabs to show above the page at `pathname`, or null.
 *
 * Shown only on a tab's own page (not on a patient's record or a report's
 * review, which are one level deeper and have their own way back), and only
 * when the person can open at least two pages in the hub.
 */
export function hubTabRowFor(
  pathname: string,
  ctx: HubContext,
  counts: HubCounts
): HubTabRow | null {
  for (const hub of HUBS) {
    const tabs = visibleTabs(hub, ctx);
    if (!tabs.some((tab) => tab.href === pathname)) continue;
    if (tabs.length < 2) return null;
    return {
      label: hub.label,
      tabs: tabs.map((tab) => ({
        href: tab.href,
        label: tab.label,
        badge:
          tab.badge && counts[tab.badge] > 0 ? counts[tab.badge] : undefined,
        badgeNoun: tab.badgeNoun,
        urgentBadge:
          tab.urgentBadge && counts[tab.urgentBadge] > 0
            ? counts[tab.urgentBadge]
            : undefined,
      })),
    };
  }
  return null;
}

/**
 * What the top bar says for a page: its own name on a tab's page, or the way
 * back to that tab one level down (a patient's record, a lab report). Pages
 * outside every hub (Settings) name themselves, so there is nothing to add.
 */
export function pageHeadFor(pathname: string): {
  title?: string;
  back?: { href: string; label: string };
} {
  for (const hub of HUBS) {
    const own = hub.tabs.find((tab) => tab.href === pathname);
    if (own) return { title: own.label };
  }
  for (const hub of HUBS) {
    const parent = hub.tabs.find((tab) => ownsPath(tab, pathname));
    if (parent) return { back: { href: parent.href, label: parent.label } };
  }
  return {};
}

/** Which hub a page belongs to (any depth), or null for pages outside every
 *  hub (Settings). Only used to test the grouping is complete. */
export function hubKeyFor(pathname: string): string | null {
  for (const hub of HUBS) {
    if (hub.tabs.some((tab) => ownsPath(tab, pathname))) return hub.key;
  }
  return null;
}
