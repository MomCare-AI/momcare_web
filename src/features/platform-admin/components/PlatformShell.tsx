"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Activity,
  Building2,
  ChartColumn,
  ClipboardCheck,
  CreditCard,
  FileText,
  History,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Power,
  ShieldCheck,
  Sparkles,
  ToggleRight,
  UserMinus,
  Users,
  Watch,
} from "lucide-react";

import { AppHeader } from "@/app/(portal)/dashboard/components/AppHeader";
import { MobileSidebarDrawer } from "@/app/(portal)/dashboard/components/MobileSidebarDrawer";
import { Sidebar } from "@/app/(portal)/dashboard/components/Sidebar";
import type { NavItem } from "@/app/(portal)/dashboard/components/SidebarNavItem";
import { useIsDesktopTier } from "@/shared/hooks/useIsDesktopTier";
import { initialsOf } from "@/shared/lib/initials";

import { useSupportUnread } from "../desk/hooks";
import {
  usePendingCount,
  usePendingDeactivations,
} from "../hooks/usePlatformAdmin";
import { usePlatformSidebarCollapsed } from "../hooks/useSidebarCollapsed";
import { CountUpNumbers } from "@/shared/ui/CountUpNumbers";

/** Which live count a menu entry shows as its badge. */
type BadgeKind = "pending" | "deactivation" | "support";

interface PlatformNavItem extends NavItem {
  badgeKind?: BadgeKind;
}

/**
 * The console's pages, in groups. `section` is the heading shown above the
 * first page of a group; the first group (Overview) has none.
 */
const NAV: PlatformNavItem[] = [
  {
    href: "/platform",
    label: "Overview",
    Icon: LayoutDashboard,
    exact: true,
  },
  {
    href: "/platform/applications",
    label: "Applications",
    Icon: Inbox,
    section: "Review",
    badgeKind: "pending",
  },
  { href: "/platform/organizations", label: "Organizations", Icon: Building2 },
  {
    href: "/platform/account-closures",
    label: "Account closures",
    Icon: UserMinus,
  },
  {
    href: "/platform/deactivation-requests",
    label: "Deactivation requests",
    Icon: Power,
    badgeKind: "deactivation",
  },
  {
    href: "/platform/support",
    label: "Support",
    Icon: LifeBuoy,
    badgeKind: "support",
  },
  {
    href: "/platform/users",
    label: "Accounts",
    Icon: Users,
    section: "People and audit",
  },
  { href: "/platform/activity", label: "Activity", Icon: History },
  { href: "/platform/security", label: "Security", Icon: ShieldCheck },
  {
    href: "/platform/compliance",
    label: "Compliance",
    Icon: ClipboardCheck,
  },
  {
    href: "/platform/features",
    label: "Features",
    Icon: ToggleRight,
    section: "Platform",
  },
  { href: "/platform/billing", label: "Billing", Icon: CreditCard },
  { href: "/platform/ai-usage", label: "AI usage", Icon: ChartColumn },
  {
    href: "/platform/announcements",
    label: "Announcements",
    Icon: Megaphone,
  },
  { href: "/platform/content", label: "Content", Icon: FileText },
  { href: "/platform/device-models", label: "Band models", Icon: Watch },
  { href: "/platform/ai-templates", label: "AI templates", Icon: Sparkles },
  { href: "/platform/system", label: "System", Icon: Activity },
  {
    href: "/platform/account",
    label: "My security",
    Icon: KeyRound,
    section: "You",
  },
];

/**
 * The Platform Admin chrome: the same sidebar, drawer and header as the
 * hospital and NGO portals (one implementation), with the console's own
 * pages. Collapsible on desktop, a drawer on small screens.
 */
export function PlatformShell({
  userLabel,
  onSignOut,
  children,
}: {
  /** "Name · email" (or just one of them), from the signed-in account. */
  userLabel: string;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [manualCollapsed, setManualCollapsed] = usePlatformSidebarCollapsed();
  const isDesktopTier = useIsDesktopTier();
  const pending = usePendingCount().data ?? 0;
  const deactivation = usePendingDeactivations().data ?? 0;
  const support = useSupportUnread().data ?? 0;

  // Only the desktop tier reads the saved choice; the tablet tier is always
  // the icon rail, and the drawer is always full width.
  const collapsed = isDesktopTier ? manualCollapsed : true;

  // Close the mobile menu when the route changes (adjusted while rendering,
  // React's pattern for "reset on prop change").
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  // Ctrl/Cmd+B toggles the sidebar, as in most editors and admin tools.
  useEffect(() => {
    if (!isDesktopTier) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setManualCollapsed(!manualCollapsed);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDesktopTier, manualCollapsed, setManualCollapsed]);

  const counts: Record<BadgeKind, number> = {
    pending,
    deactivation,
    support,
  };
  const navItems: NavItem[] = NAV.map(({ badgeKind, ...item }) =>
    badgeKind
      ? {
          ...item,
          badge: counts[badgeKind],
          badgeNoun: badgeKind === "support" ? "unread" : "pending",
        }
      : item
  );

  // "Name · email": the name is the identity, the email sits where a role
  // would; with only one part, the role line says what the account is.
  const [name, email] = userLabel.split(" · ");
  const identity = {
    orgName: "Platform Admin",
    userDisplayName: name,
    roleLabel: email ?? "Platform administrator",
    initials: initialsOf(name),
  };
  // No branches, "My security" is in the menu, a long menu scrolls unseen.
  const options = {
    showLocationSwitcher: false,
    settingsHref: null,
    navLabel: "Platform admin",
    hideScrollbar: true,
  };

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar
        variant="desktop"
        collapsed={collapsed}
        navItems={navItems}
        pathname={pathname}
        onSignOut={onSignOut}
        onToggleCollapse={
          isDesktopTier ? () => setManualCollapsed(!manualCollapsed) : undefined
        }
        {...identity}
        {...options}
      />

      <MobileSidebarDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        navItems={navItems}
        pathname={pathname}
        onSignOut={onSignOut}
        {...identity}
        {...options}
      />

      <div className="mc-shell">
        <AppHeader
          showMenuTrigger
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((v) => !v)}
        />
        <main className="pa-main">
          <CountUpNumbers key={pathname}>{children}</CountUpNumbers>
        </main>
      </div>
    </div>
  );
}
