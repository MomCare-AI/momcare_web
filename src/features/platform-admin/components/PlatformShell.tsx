"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { AppHeader } from "@/app/(portal)/dashboard/components/AppHeader";
import { HubTabs } from "@/app/(portal)/dashboard/components/HubTabs";
import { MobileSidebarDrawer } from "@/app/(portal)/dashboard/components/MobileSidebarDrawer";
import { PageHead } from "@/app/(portal)/dashboard/components/PageHead";
import { Sidebar } from "@/app/(portal)/dashboard/components/Sidebar";
import { Face } from "@/shared/faces/Face";
import { useIsDesktopTier } from "@/shared/hooks/useIsDesktopTier";
import { initialsOf } from "@/shared/lib/initials";
import { CountUpNumbers } from "@/shared/ui/CountUpNumbers";
import { PageTitleContext } from "@/shared/ui/PageTitle";
import { TableLabels } from "@/shared/ui/TableLabels";
import { useStickyColumns } from "@/shared/ui/useStickyColumns";

import { useSupportUnread } from "../desk/hooks";
import { useConsoleMenuOpen } from "../hooks/useConsoleMenuOpen";
import {
  usePendingCount,
  usePendingDeactivations,
} from "../hooks/usePlatformAdmin";
import { consoleBackFor, consoleNavItems, consoleTabRowFor } from "../hubs";
import { ConsoleBell } from "./ConsoleBell";

const ACCOUNT_HREF = "/platform/account";

/**
 * The admin console's frame: the same top bar, icon menu, drawer and title row
 * as the hospital and NGO portals (one implementation, so they cannot drift
 * apart), with the console's own pages grouped in hubs.ts.
 */
export function PlatformShell({
  userId,
  userLabel,
  onSignOut,
  children,
}: {
  /** Whose character stands beside the name. */
  userId: string;
  /** "Name · email" (or just one of them), from the signed-in account. */
  userLabel: string;
  onSignOut: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  useStickyColumns();
  const [menuOpen, setMenuOpen] = useState(false);
  // The spot in the title row where a page's own title lands.
  const [titleNode, setTitleNode] = useState<HTMLElement | null>(null);
  const [heldOpen, setHeldOpen] = useConsoleMenuOpen();
  const isDesktopTier = useIsDesktopTier();
  const counts = {
    applications: usePendingCount().data ?? 0,
    deactivations: usePendingDeactivations().data ?? 0,
    support: useSupportUnread().data ?? 0,
  };

  // Only the desktop tier reads the saved choice; the tablet tier is always
  // the icon rail, and the drawer is always full width.
  const collapsed = isDesktopTier ? !heldOpen : true;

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
        setHeldOpen(!heldOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDesktopTier, heldOpen, setHeldOpen]);

  const navItems = consoleNavItems(counts);
  const tabRow = consoleTabRowFor(pathname, counts);

  // "Name · email": the name is the identity, the email sits where a role
  // would; with only one part, the role line says what the account is.
  const [name, email] = userLabel.split(" · ");
  const identity = {
    orgName: "Platform Admin",
    userDisplayName: name,
    roleLabel: email ?? "Platform administrator",
    initials: initialsOf(name),
  };
  const options = {
    showLocationSwitcher: false,
    // The console's only settings are the signed-in admin's own: "My security".
    settingsHref: ACCOUNT_HREF,
    navLabel: "Platform admin",
    hideScrollbar: true,
    onDark: true,
  };

  return (
    <div className="mc-portal mc-frame">
      <AppHeader
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        homeHref="/platform"
        place={<span className="mc-place">Admin console</span>}
        person={{
          name: identity.userDisplayName,
          role: identity.roleLabel,
          picture: <Face kind="staff" id={userId} />,
          href: ACCOUNT_HREF,
        }}
      >
        <ConsoleBell counts={counts} />
      </AppHeader>

      <Sidebar
        variant="desktop"
        collapsed={collapsed}
        navItems={navItems}
        pathname={pathname}
        onSignOut={onSignOut}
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
        onSignOut={onSignOut}
        {...identity}
        {...options}
      />

      <div className="mc-shell">
        <main className="mc-page">
          <PageHead titleSpot={setTitleNode} back={consoleBackFor(pathname)}>
            {tabRow && <HubTabs row={tabRow} pathname={pathname} />}
          </PageHead>
          <PageTitleContext.Provider value={{ present: true, node: titleNode }}>
            <TableLabels />
            <CountUpNumbers key={pathname}>{children}</CountUpNumbers>
          </PageTitleContext.Provider>
        </main>
      </div>
    </div>
  );
}
