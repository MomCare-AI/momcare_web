"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Boxes,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FolderKanban,
  HeartHandshake,
  LayoutDashboard,
  LifeBuoy,
  Siren,
  Truck,
  Users,
  Watch,
} from "lucide-react";

import { AppHeader } from "@/app/(portal)/dashboard/components/AppHeader";
import { MobileSidebarDrawer } from "@/app/(portal)/dashboard/components/MobileSidebarDrawer";
import { Sidebar } from "@/app/(portal)/dashboard/components/Sidebar";
import type { NavItem } from "@/app/(portal)/dashboard/components/SidebarNavItem";
import { useIsDesktopTier } from "@/shared/hooks/useIsDesktopTier";
import { initialsOf } from "@/shared/lib/initials";

import { useIncomingCount } from "../emergencies/hooks";
import { useNgoSessionState } from "../hooks/useNgoSession";
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed";
import { useUnreadCount } from "../notifications/hooks";
import { signOutNgo } from "../services/ngoAuth";
import type { NgoSession } from "../types";
import { AnnouncementBanner } from "../support/components/AnnouncementBanner";
import { NgoShellSkeleton } from "./NgoSkeletons";

const NAV: NavItem[] = [
  { href: "/ngo/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/ngo/bands", label: "Bands", Icon: Watch },
  { href: "/ngo/applications", label: "Applications", Icon: ClipboardList },
  { href: "/ngo/emergencies", label: "Emergencies", Icon: Siren },
  { href: "/ngo/fleet", label: "Fleet", Icon: Truck },
  { href: "/ngo/tasks", label: "Tasks", Icon: CheckSquare },
  { href: "/ngo/beneficiaries", label: "Beneficiaries", Icon: Users },
  { href: "/ngo/programs", label: "Programs", Icon: FolderKanban },
  { href: "/ngo/camps", label: "Camps", Icon: CalendarDays },
  { href: "/ngo/community", label: "Community", Icon: HeartHandshake },
  { href: "/ngo/supplies", label: "Supplies", Icon: Boxes },
  { href: "/ngo/reports", label: "Reports", Icon: BarChart3 },
  { href: "/ngo/notifications", label: "Notifications", Icon: Bell },
  { href: "/ngo/support", label: "Support", Icon: LifeBuoy },
];

const ROLE_LABEL: Record<string, string> = {
  ngo_admin: "Administrator",
  ngo_coordinator: "Coordinator",
};

/**
 * The signed-in NGO page: the same sidebar, drawer, header and page area as
 * the hospital portal (one implementation, so the two cannot drift apart),
 * with an NGO's own menu. Rendered only once the session is known, so the
 * badge counts are never asked for before there is a token.
 */
function NgoFrame({
  session,
  children,
}: {
  session: NgoSession;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [manualCollapsed, setManualCollapsed] = useSidebarCollapsed();
  const isDesktopTier = useIsDesktopTier();
  const unread = useUnreadCount().data ?? 0;
  const waiting = useIncomingCount().data ?? 0;

  // Only the desktop tier reads the preference; the tablet tier is always the
  // icon rail, and the drawer is always full width.
  const collapsed = isDesktopTier ? manualCollapsed : true;

  // Close the mobile menu when the route changes (adjusted while rendering,
  // React's pattern for "reset on prop change", as the hospital layout does).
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

  const navItems = NAV.map((item) =>
    item.href === "/ngo/notifications"
      ? { ...item, badge: unread }
      : item.href === "/ngo/emergencies"
        ? { ...item, badge: waiting }
        : item
  );

  const signOut = async () => {
    await signOutNgo();
    router.replace("/login");
  };

  const identity = {
    orgName: session.organizationName,
    userDisplayName: session.displayName,
    roleLabel: ROLE_LABEL[session.roleCode] ?? "Team member",
    initials: initialsOf(session.displayName),
  };
  // An NGO has no branches, its settings live under /ngo, and its long menu
  // scrolls inside its box without drawing a scrollbar.
  const options = {
    showLocationSwitcher: false,
    settingsHref: "/ngo/settings",
    hideScrollbar: true,
  };

  return (
    <div className="mc-portal mc-ngo">
      <Sidebar
        variant="desktop"
        collapsed={collapsed}
        navItems={navItems}
        pathname={pathname}
        onSignOut={signOut}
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
        onSignOut={signOut}
        {...identity}
        {...options}
      />

      <div className="mc-shell">
        <AppHeader
          showMenuTrigger
          menuOpen={menuOpen}
          onToggleMenu={() => setMenuOpen((v) => !v)}
        />
        <div className="mc-page">
          <AnnouncementBanner />
          {children}
        </div>
      </div>
    </div>
  );
}

/** NGO shell: the sign-in guard, then the portal frame. */
export function NgoShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, error, retry } = useNgoSessionState();

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!session && error) {
    // The check itself failed (slow server, busy network): the person is not
    // known to be signed out, so say what happened instead of sending them
    // to the sign-in page or leaving a skeleton on screen forever.
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div role="alert" className="max-w-sm text-center text-slate-900">
          <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error.message}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={retry}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <NgoShellSkeleton />;
  }

  return <NgoFrame session={session}>{children}</NgoFrame>;
}
