/**
 * How the admin console's pages are grouped.
 *
 * The menu used to list all nineteen pages, which does not fit the closed icon
 * menu every portal now has. It lists eight groups instead; a group's pages are
 * a row of tabs above the page, exactly as in the hospital portal
 * (`(portal)/dashboard/hubs.ts`). Every page keeps its own address.
 *
 * This file is the only place the grouping lives: the menu entry, the tab row
 * and the way back from a detail page are all derived from it.
 */

import {
  Building2,
  CreditCard,
  LayoutDashboard,
  LifeBuoy,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";

import { pathIsUnder } from "@/app/(portal)/dashboard/components/pathIsUnder";
import type { NavItem } from "@/app/(portal)/dashboard/components/SidebarNavItem";
import type { HubTabRow } from "@/app/(portal)/dashboard/hubs";

/** Which live count a page shows beside its name. */
export type BadgeKey = "applications" | "deactivations" | "support";

export type ConsoleCounts = Record<BadgeKey, number>;

export interface ConsolePage {
  href: string;
  label: string;
  badge?: BadgeKey;
  /** Detail pages that live at another address but belong to this page. */
  owns?: string[];
}

export interface ConsoleHub {
  key: string;
  label: string;
  Icon: NavItem["Icon"];
  pages: ConsolePage[];
}

const NOUN: Record<BadgeKey, string> = {
  applications: "pending",
  deactivations: "pending",
  support: "unread",
};

export const CONSOLE_HUBS: ConsoleHub[] = [
  {
    key: "overview",
    label: "Overview",
    Icon: LayoutDashboard,
    pages: [{ href: "/platform", label: "Overview" }],
  },
  {
    key: "organizations",
    label: "Organizations",
    Icon: Building2,
    pages: [
      {
        href: "/platform/applications",
        label: "Applications",
        badge: "applications",
      },
      { href: "/platform/organizations", label: "Organizations" },
      {
        href: "/platform/deactivation-requests",
        label: "Deactivation requests",
        badge: "deactivations",
      },
      { href: "/platform/account-closures", label: "Account closures" },
    ],
  },
  {
    key: "support",
    label: "Support",
    Icon: LifeBuoy,
    pages: [
      { href: "/platform/support", label: "Support", badge: "support" },
      { href: "/platform/announcements", label: "Announcements" },
    ],
  },
  {
    key: "people",
    label: "People",
    Icon: Users,
    pages: [
      { href: "/platform/users", label: "Accounts" },
      { href: "/platform/activity", label: "Activity" },
    ],
  },
  {
    key: "security",
    label: "Security",
    Icon: ShieldCheck,
    pages: [
      { href: "/platform/security", label: "Security" },
      { href: "/platform/security/events", label: "Sign-in events" },
      { href: "/platform/security/ip-rules", label: "Network allow-list" },
      { href: "/platform/compliance", label: "Compliance" },
      { href: "/platform/compliance/retention", label: "Data retention" },
      { href: "/platform/account", label: "My security" },
    ],
  },
  {
    key: "billing",
    label: "Billing",
    Icon: CreditCard,
    pages: [
      {
        href: "/platform/billing",
        label: "Invoices",
        owns: ["/platform/billing/invoices", "/platform/billing/hospitals"],
      },
      { href: "/platform/billing/plans", label: "Plans" },
      { href: "/platform/billing/usage", label: "Usage" },
    ],
  },
  {
    key: "ai",
    label: "AI",
    Icon: Sparkles,
    pages: [
      { href: "/platform/ai-usage", label: "AI usage" },
      { href: "/platform/ai-templates", label: "AI templates" },
    ],
  },
  {
    key: "platform",
    label: "Platform",
    Icon: SlidersHorizontal,
    pages: [
      { href: "/platform/features", label: "Features" },
      { href: "/platform/content", label: "Content" },
      { href: "/platform/device-models", label: "Band models" },
      { href: "/platform/system", label: "System" },
    ],
  },
];

/** `/platform` is every page's prefix, so the overview only matches exactly. */
const covers = (base: string, pathname: string) =>
  base === "/platform" ? pathname === base : pathIsUnder(pathname, base);

const ownsPath = (page: ConsolePage, pathname: string) =>
  [page.href, ...(page.owns ?? [])].some((base) => covers(base, pathname));

/** The most precise page for an address: `/platform/security/events` is its own
 *  page, not a detail of `/platform/security`. */
function pageFor(pathname: string): ConsolePage | undefined {
  const pages = CONSOLE_HUBS.flatMap((hub) => hub.pages);
  return (
    pages.find((page) => page.href === pathname) ??
    pages.find((page) => ownsPath(page, pathname))
  );
}

/** The menu: one entry per group. Its count adds up the group's own. */
export function consoleNavItems(counts: ConsoleCounts): NavItem[] {
  return CONSOLE_HUBS.map((hub) => {
    const counted = hub.pages.filter((page) => page.badge);
    const badge = counted.reduce(
      (sum, page) => sum + counts[page.badge as BadgeKey],
      0
    );
    return {
      href: hub.pages[0].href,
      label: hub.label,
      Icon: hub.Icon,
      exact: hub.pages[0].href === "/platform",
      matches:
        hub.pages[0].href === "/platform"
          ? undefined
          : hub.pages.flatMap((page) => [page.href, ...(page.owns ?? [])]),
      badge: badge > 0 ? badge : undefined,
      badgeNoun: counted[0]?.badge ? NOUN[counted[0].badge] : undefined,
    };
  });
}

/** The tabs above a page, or null one level down and in a group of one. */
export function consoleTabRowFor(
  pathname: string,
  counts: ConsoleCounts
): HubTabRow | null {
  const hub = CONSOLE_HUBS.find((h) =>
    h.pages.some((page) => page.href === pathname)
  );
  if (!hub || hub.pages.length < 2) return null;
  return {
    label: hub.label,
    tabs: hub.pages.map((page) => ({
      href: page.href,
      label: page.label,
      badge: page.badge ? counts[page.badge] || undefined : undefined,
      badgeNoun: page.badge ? NOUN[page.badge] : undefined,
    })),
  };
}

/** The way back up from a detail page (an application, a ticket, an invoice). */
export function consoleBackFor(
  pathname: string
): { href: string; label: string } | undefined {
  const page = pageFor(pathname);
  if (!page || page.href === pathname) return undefined;
  return { href: page.href, label: page.label };
}
