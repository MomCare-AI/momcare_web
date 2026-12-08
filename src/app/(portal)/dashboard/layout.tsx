"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import {
  Ambulance,
  BarChart3,
  Bell,
  CalendarClock,
  CreditCard,
  FlaskConical,
  ArrowRightLeft,
  ListChecks,
  HeartHandshake,
  HeartPulse,
  LayoutDashboard,
  LifeBuoy,
  Search,
  ShieldCheck,
  Upload,
  UserX,
  UserCog,
  Watch,
} from "lucide-react";
import {
  clearAccessToken,
  logout,
  SessionExpiredError,
} from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { useAlerts } from "@/features/alerts/hooks/useAlerts";
import { useUnreadNotifications } from "@/features/notifications/hooks";
import { useDashboardKpis } from "@/features/patients/hooks/usePatients";
import { LocationScopeProvider } from "@/features/locations/LocationScopeContext";
import { useLocations } from "@/features/locations/hooks/useLocations";
import {
  useAuditLog,
  useCurrentUser,
  useOrganization,
  useRefreshPortal,
} from "@/features/portal/hooks/usePortalData";
import { AnnouncementsBanner } from "@/features/hospital-support/components/AnnouncementsBanner";
import { AppHeader } from "./components/AppHeader";
import { useIdleTimeout } from "@/shared/hooks/useIdleTimeout";
import { IdleWarning } from "./components/IdleWarning";
import { DashboardSkeleton } from "./components/DashboardSkeleton";
import { MobileSidebarDrawer } from "./components/MobileSidebarDrawer";
import { Sidebar } from "./components/Sidebar";
import type { NavItem } from "./components/SidebarNavItem";
import "../../portal.css";
import {
  PortalContext,
  displayNameFor,
  roleLabelFor,
  type PortalValue,
} from "./portal";

/** Inactivity before the hospital portal signs itself out, and how long
 *  before that the "still there?" warning appears. */
const IDLE_SIGN_OUT_MS = 30 * 60 * 1000;
const IDLE_WARNING_MS = 60 * 1000;

const CLINICAL_ROLES = new Set(["provider", "nurse", "care_manager"]);

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Clinical Overview", Icon: LayoutDashboard },
  { href: "/dashboard/lookup", label: "Quick Lookup", Icon: Search },
  { href: "/dashboard/devices", label: "Devices", Icon: Watch },
  {
    href: "/dashboard/appointments",
    label: "Appointments",
    Icon: CalendarClock,
  },
  { href: "/dashboard/tasks", label: "Tasks & handovers", Icon: ListChecks },
  { href: "/dashboard/symptoms", label: "Symptom reports", Icon: HeartPulse },
  {
    href: "/dashboard/emergencies",
    label: "Emergency transport",
    Icon: Ambulance,
  },
  { href: "/dashboard/labs", label: "Lab reports", Icon: FlaskConical },
  { href: "/dashboard/transfers", label: "Transfers", Icon: ArrowRightLeft },
  {
    href: "/dashboard/community-referrals",
    label: "Community referrals",
    Icon: HeartHandshake,
  },
  { href: "/dashboard/notifications", label: "Notifications", Icon: Bell },
  { href: "/dashboard/support", label: "Support", Icon: LifeBuoy },
  {
    href: "/dashboard/account-insights",
    label: "Account Insights",
    Icon: UserCog,
  },
  {
    href: "/dashboard/reports",
    label: "Executive Dashboard",
    Icon: BarChart3,
    adminOnly: true,
    locationManagerToo: true,
  },
  {
    href: "/dashboard/governance",
    label: "System Governance",
    Icon: ShieldCheck,
    adminOnly: true,
  },
  {
    href: "/dashboard/billing",
    label: "Plan & billing",
    Icon: CreditCard,
    adminOnly: true,
  },
  {
    href: "/dashboard/bulk-import",
    label: "Bulk onboarding",
    Icon: Upload,
    adminOnly: true,
  },
  {
    href: "/dashboard/account-closures",
    label: "Account closures",
    Icon: UserX,
    adminOnly: true,
  },
];

const COLLAPSE_STORAGE_KEY = "mc-sidebar-collapsed";
const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Which tier applies right now — desktop (>=1024px) or not. A
 * useSyncExternalStore subscription rather than a matchMedia listener
 * wired up in an effect: this is genuinely an external, synchronous store
 * (the browser's own media-query state), which is exactly what the hook
 * exists for, and it sidesteps the "setState synchronously in an effect"
 * problem entirely rather than working around it.
 *
 * Both `change` and `resize` trigger the same re-check. Belt and braces:
 * matchMedia's own event is the correct, precise signal, but a plain
 * `resize` costs nothing extra to also listen for (React's own
 * Object.is comparison on the snapshot throws away any call that didn't
 * actually cross the breakpoint) and closes any environment where the
 * former doesn't fire reliably on a live resize.
 */
function subscribeToDesktopTier(onChange: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  window.addEventListener("resize", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("resize", onChange);
  };
}
function getIsDesktopTier() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}
// The real sidebar never appears in server-rendered HTML — this layout
// gates all of it behind the org/user data load below, which only ever
// resolves client-side. The server snapshot is never actually shown, so
// its exact value doesn't matter beyond being a valid boolean.
function getIsDesktopTierServer() {
  return true;
}

function readStoredCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(COLLAPSE_STORAGE_KEY) === "1";
  } catch {
    // Private browsing, storage disabled - default (expanded) stands.
    return false;
  }
}

/**
 * Starts the Overview page's own data as soon as the shell mounts, instead
 * of waiting for org/user to resolve and page.tsx to mount before either
 * request even begins — the two waterfalls were fully sequential otherwise.
 * React Query dedupes by query key, so Overview's own hooks just subscribe
 * to whatever this already kicked off rather than firing a second request.
 * Mounted only for the Overview route so other dashboard pages don't pay
 * for data they never use.
 */
function OverviewPrefetch() {
  useAlerts("live", false);
  useAuditLog();
  return null;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [menuOpen, setMenuOpen] = useState(false);

  // The tablet tier (860–1023px) always shows the icon rail regardless of
  // this preference — only the desktop tier ever reads it. Resizing within
  // a tier must never change this value; only crossing the 1024px line
  // changes which tier's rule applies.
  const isDesktopTier = useSyncExternalStore(
    subscribeToDesktopTier,
    getIsDesktopTier,
    getIsDesktopTierServer
  );

  // Read once, lazily, rather than defaulted-then-corrected in an effect —
  // safe here because the sidebar this drives is never part of any
  // server-rendered HTML in the first place (see getIsDesktopTierServer).
  const [manualCollapsed, setManualCollapsed] = useState(readStoredCollapsed);

  const toggleCollapse = () => {
    setManualCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Nothing to persist to - the preference just won't survive reload.
      }
      return next;
    });
  };

  const effectiveCollapsed = isDesktopTier ? manualCollapsed : true;

  // authFetch refreshes once on a 401 underneath these, so an hour-old session
  // recovers silently instead of bouncing the user out mid-task.
  const orgQuery = useOrganization();
  const userQuery = useCurrentUser();
  const refresh = useRefreshPortal();
  // Polled once a minute; a failure leaves the badge as it was.
  const unread = useUnreadNotifications().data ?? 0;
  // The hospital's own count of NGO referrals still waiting (null when the switch is off: no badge).
  const pendingReferrals =
    useDashboardKpis(null).data?.community_referrals_pending ?? 0;
  // Who manages a branch decides whether the reports are theirs to open.
  const locations = useLocations();

  const org = orgQuery.data;
  const user = userQuery.data;
  const queryError = orgQuery.error ?? userQuery.error;
  const error =
    queryError && !(queryError instanceof SessionExpiredError)
      ? queryError instanceof Error
        ? queryError.message
        : "Could not reach the server."
      : null;

  useEffect(() => {
    if (queryError instanceof SessionExpiredError)
      router.replace("/login?expired=1");
  }, [queryError, router]);

  // Close the mobile menu when the route changes. State is adjusted while
  // rendering (React's pattern for "reset on prop change"), not in an effect.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  const endSession = (destination: string) => {
    // Fire the server-side blacklist, but never wait on it: the refresh
    // cookie being revoked is the server's problem, and a slow network must
    // not keep someone signed in on a shared machine while it resolves.
    void logout();
    clearAccessToken();
    // The token alone is not the session. Everything fetched for this person is
    // still in the query cache, and it must not outlive them.
    clearQueryCache();
    router.replace(destination);
  };
  const signOut = () => endSession("/login");

  // Patient data stays on screen only while someone is there. Thirty quiet
  // minutes ends the session, with a one-minute warning first.
  const idle = useIdleTimeout({
    enabled: Boolean(org && user),
    idleMs: IDLE_SIGN_OUT_MS,
    warnMs: IDLE_WARNING_MS,
    onTimeout: () => endSession("/login?idle=1"),
  });

  if (error) {
    return (
      <div className="mc-portal">
        <div className="mc-loading">
          <div style={{ textAlign: "center", maxWidth: 380 }}>
            <p className="mc-alert mc-alert-error">{error}</p>
            <button onClick={signOut} className="mc-btn-ghost">
              Back to sign in
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!org || !user) {
    return (
      <>
        {pathname === "/dashboard" && <OverviewPrefetch />}
        <DashboardSkeleton />
      </>
    );
  }

  const initials =
    `${user.first_name?.[0] ?? ""}${user.last_name?.[0] ?? ""}`.toUpperCase() ||
    user.email[0].toUpperCase();

  const value: PortalValue = {
    org,
    user,
    isHospitalAdmin: user.role_code === "hospital_admin",
    isClinician: CLINICAL_ROLES.has(user.role_code),
    refresh: async () => refresh(),
  };

  const visibleNav = NAV.map((item) =>
    item.href === "/dashboard/notifications"
      ? { ...item, badge: unread }
      : item.href === "/dashboard/community-referrals"
        ? { ...item, badge: pendingReferrals }
        : item
  ).filter((item) => {
    // Hidden rather than disabled. A greyed-out link tells somebody only
    // that they are not trusted with it, without saying why.
    if (item.clinicalOnly && !value.isClinician) return false;
    if (item.adminOnly && !value.isHospitalAdmin) {
      const managesBranch = (locations.data?.results ?? []).some(
        (l) => l.is_active && l.location_manager === user.id
      );
      if (!(item.locationManagerToo && managesBranch)) return false;
    }
    return true;
  });

  const identity = {
    orgName: org.name,
    userDisplayName: displayNameFor(user),
    roleLabel: roleLabelFor(user.role_code),
    initials,
  };

  return (
    <PortalContext.Provider value={value}>
      <LocationScopeProvider>
        <div className="mc-portal">
          <Sidebar
            variant="desktop"
            collapsed={effectiveCollapsed}
            navItems={visibleNav}
            pathname={pathname}
            onSignOut={signOut}
            onToggleCollapse={isDesktopTier ? toggleCollapse : undefined}
            {...identity}
          />

          <MobileSidebarDrawer
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            navItems={visibleNav}
            pathname={pathname}
            onSignOut={signOut}
            {...identity}
          />

          <div className="mc-shell">
            <AppHeader
              showMenuTrigger
              menuOpen={menuOpen}
              onToggleMenu={() => setMenuOpen((v) => !v)}
            />
            <div className="mc-page">
              <AnnouncementsBanner zone={org.timezone || null} />
              {children}
            </div>
            <IdleWarning
              secondsLeft={idle.secondsLeft}
              onStay={idle.stay}
              onSignOut={signOut}
            />
          </div>
        </div>
      </LocationScopeProvider>
    </PortalContext.Provider>
  );
}
