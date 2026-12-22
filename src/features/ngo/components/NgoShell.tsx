"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, WifiOff } from "lucide-react";

import { AppHeader } from "@/app/(portal)/dashboard/components/AppHeader";
import { MobileSidebarDrawer } from "@/app/(portal)/dashboard/components/MobileSidebarDrawer";
import { Sidebar } from "@/app/(portal)/dashboard/components/Sidebar";
import { HubTabs } from "@/app/(portal)/dashboard/components/HubTabs";
import { PageHead } from "@/app/(portal)/dashboard/components/PageHead";
import { useIsDesktopTier } from "@/shared/hooks/useIsDesktopTier";
import { initialsOf } from "@/shared/lib/initials";

import { useIncomingCount } from "../emergencies/hooks";
import { useNgoSessionState } from "../hooks/useNgoSession";
import { useNgoMenuOpen } from "../hooks/useNgoMenuOpen";
import { ngoNavItems, ngoTabRowFor } from "../ngoHubs";
import { useUnreadCount } from "../notifications/hooks";
import { signOutNgo } from "../services/ngoAuth";
import type { NgoSession } from "../types";
import { AnnouncementBanner } from "../support/components/AnnouncementBanner";
import { NgoShellSkeleton } from "./NgoSkeletons";
import es from "./sessionError.module.css";
import { CountUpNumbers } from "@/shared/ui/CountUpNumbers";
import { Face } from "@/shared/faces/Face";
import { TableLabels } from "@/shared/ui/TableLabels";
import { PageTitleContext } from "@/shared/ui/PageTitle";
import { useStickyColumns } from "@/shared/ui/useStickyColumns";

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
  // The spot in the top bar where a page's own title lands.
  const [titleNode, setTitleNode] = useState<HTMLElement | null>(null);
  const [heldOpen, setHeldOpen] = useNgoMenuOpen();
  const isDesktopTier = useIsDesktopTier();
  const unread = useUnreadCount().data ?? 0;
  const waiting = useIncomingCount().data ?? 0;

  // Only the desktop tier reads the preference; the tablet tier is always the
  // icon rail, and the drawer is always full width.
  const collapsed = isDesktopTier ? !heldOpen : true;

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
        setHeldOpen(!heldOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDesktopTier, heldOpen, setHeldOpen]);

  // Related pages are grouped into sections (ngoHubs.ts): the sidebar lists
  // the sections, and a section's pages are a row of tabs above the page.
  const counts = { unread, waiting };
  const navItems = ngoNavItems(counts);
  const tabRow = ngoTabRowFor(pathname, counts);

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
    onDark: true,
  };

  return (
    <div className="mc-portal mc-ngo mc-frame">
      <AppHeader
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        homeHref="/ngo/dashboard"
        logoTone="green"
        place={
          <span className="mc-place" title={identity.orgName}>
            {identity.orgName}
          </span>
        }
        person={{
          name: identity.userDisplayName,
          role: identity.roleLabel,
          picture: <Face kind="staff" id={session.userId} palette="ngo" />,
          href: "/ngo/settings",
        }}
      >
        <Link
          href="/ngo/notifications"
          className="mc-iconbtn mc-bell-wrap"
          aria-label={
            unread ? `Notifications, ${unread} unread` : "Notifications"
          }
        >
          <Bell size={19} strokeWidth={1.9} aria-hidden />
          {unread > 0 && (
            <span className="mc-bell-count" aria-hidden>
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
      </AppHeader>

      <Sidebar
        variant="desktop"
        collapsed={collapsed}
        navItems={navItems}
        pathname={pathname}
        onSignOut={signOut}
        onToggleCollapse={
          isDesktopTier ? () => setHeldOpen(!heldOpen) : undefined
        }
        showBrand={false}
        showIdentity={false}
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
        <div className="mc-page">
          <PageHead titleSpot={setTitleNode}>
            {tabRow && <HubTabs row={tabRow} pathname={pathname} />}
          </PageHead>
          <AnnouncementBanner />
          <PageTitleContext.Provider value={{ present: true, node: titleNode }}>
            <TableLabels />
            <CountUpNumbers key={pathname}>{children}</CountUpNumbers>
          </PageTitleContext.Provider>
        </div>
      </div>
    </div>
  );
}

/** NGO shell: the sign-in guard, then the portal frame. */
export function NgoShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session, error, retry } = useNgoSessionState();
  useStickyColumns();

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!session && error) {
    // The check itself failed (slow server, busy network): the person is not
    // known to be signed out, so say what happened instead of sending them
    // to the sign-in page or leaving a skeleton on screen forever.
    return (
      <div className={es.page}>
        <div role="alert" className={es.card}>
          <span className={es.icon} aria-hidden>
            <WifiOff size={26} strokeWidth={1.8} />
          </span>
          <h1>We could not check your sign-in</h1>
          <p className={es.message}>{error.message}</p>
          <div className={es.actions}>
            <button type="button" onClick={retry} className={es.primary}>
              Try again
            </button>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className={es.secondary}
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
