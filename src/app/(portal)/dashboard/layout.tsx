"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useStickyColumns } from "@/shared/ui/useStickyColumns";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import {
  clearAccessToken,
  logout,
  SessionExpiredError,
} from "@/core/api/authFetch";
import { clearQueryCache } from "@/core/query/queryClient";
import { useUnreadNotifications } from "@/features/notifications/hooks";
import { useDashboardKpis } from "@/features/patients/hooks/usePatients";
import { LocationScopeProvider } from "@/features/locations/LocationScopeContext";
import { LocationSwitcher } from "@/features/locations/components/LocationSwitcher";
import { useLocations } from "@/features/locations/hooks/useLocations";
import {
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
import { PageHead } from "./components/PageHead";
import { Sidebar } from "./components/Sidebar";
import { HubTabs } from "./components/HubTabs";
import { OverviewPrefetch } from "./components/OverviewPrefetch";
import { HubAsideContext } from "@/shared/ui/HubAside";
import { PageTitleContext } from "@/shared/ui/PageTitle";
import { StaffFace } from "@/features/staff/components/StaffFace";
import { TableLabels } from "@/shared/ui/TableLabels";
import { AlertBell } from "@/features/alerts/components/AlertBell";
import { BackLabelContext } from "@/shared/ui/BackButton";
import { nextRecordOrigin, recordUrlFor } from "./recordOrigin";
import {
  hubNavItems,
  hubTabRowFor,
  pageHeadFor,
  type HubContext,
} from "./hubs";
import "../../portal.css";
import {
  PortalContext,
  displayNameFor,
  roleLabelFor,
  type PortalValue,
} from "./portal";
import { CountUpNumbers } from "@/shared/ui/CountUpNumbers";

/** Inactivity before the hospital portal signs itself out, and how long
 *  before that the "still there?" warning appears. */
const IDLE_SIGN_OUT_MS = 30 * 60 * 1000;
const IDLE_WARNING_MS = 60 * 1000;

const CLINICAL_ROLES = new Set(["provider", "nurse", "care_manager"]);

/** The menu starts closed (icons only). A new name, so a choice remembered for
 *  the old open menu does not carry over. */
const COLLAPSE_STORAGE_KEY = "momcare-menu-closed";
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
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(COLLAPSE_STORAGE_KEY) !== "0";
  } catch {
    // Private browsing, storage disabled - default (closed) stands.
    return true;
  }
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
  const kpis = useDashboardKpis(null).data;
  const pendingReferrals = kpis?.community_referrals_pending ?? 0;
  // Her messages waiting for an answer; null = the care_messages switch is off (the tab is hidden).
  const waitingMessages = kpis?.care_messages_open ?? 0;
  const careMessagesOff = kpis?.care_messages_open === null;
  const urgentMessages = kpis?.care_messages_urgent ?? 0;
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

  // In two-column pages the shorter column stays in view.
  useStickyColumns();

  useEffect(() => {
    if (queryError instanceof SessionExpiredError)
      router.replace("/login?expired=1");
  }, [queryError, router]);

  // Close the mobile menu when the route changes. State is adjusted while
  // rendering (React's pattern for "reset on prop change"), not in an effect.
  const [menuPath, setMenuPath] = useState(pathname);
  // The patient record the open page was opened from (a lab report, a
  // conversation), and whether it was the page just before this one.
  const [recordTrail, setRecordTrail] = useState<{
    origin: string | null;
    direct: boolean;
  }>({ origin: null, direct: false });
  // The spot beside the hub's tabs where a page may put a few things of its
  // own (the Overview's patient counts and bell): see shared/ui/HubAside.
  const [hubAsideNode, setHubAsideNode] = useState<HTMLDivElement | null>(null);
  // The spot in the top bar where a page's own title lands.
  const [titleNode, setTitleNode] = useState<HTMLElement | null>(null);
  if (menuPath !== pathname) {
    const origin = nextRecordOrigin(menuPath, recordTrail.origin, pathname);
    setRecordTrail({ origin, direct: origin !== null && origin === menuPath });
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

  // Who may open what is decided in hubs.ts (the old flat menu's rules, kept).
  const managesBranch = (locations.data?.results ?? []).some(
    (l) => l.is_active && l.location_manager === user.id
  );
  const hubContext: HubContext = {
    isAdmin: value.isHospitalAdmin,
    managesBranch,
    featuresOff: careMessagesOff ? ["care_messages"] : [],
  };
  const hubCounts = {
    unread,
    referrals: pendingReferrals,
    messages: waitingMessages,
    messagesUrgent: urgentMessages,
  };
  const visibleNav = hubNavItems(hubContext, hubCounts);
  const tabRow = hubTabRowFor(pathname, hubContext, hubCounts);
  // A page opened from a patient's record belongs to her: Patients stays lit
  // in the sidebar, and the way back names her record, not the section.
  const navPath = recordTrail.origin ?? pathname;
  const head = pageHeadFor(pathname);
  const headProps =
    recordTrail.origin && head.back
      ? {
          ...head,
          back: { href: recordUrlFor(recordTrail.origin), label: "Her record" },
        }
      : head;

  const identity = {
    orgName: org.name,
    userDisplayName: displayNameFor(user),
    roleLabel: roleLabelFor(user.role_code),
    initials,
  };

  return (
    <PortalContext.Provider value={value}>
      <LocationScopeProvider>
        <div className="mc-portal mc-frame">
          <AppHeader
            menuOpen={menuOpen}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            homeHref="/dashboard"
            place={<LocationSwitcher collapsed={false} orgName={org.name} />}
            person={{
              name: identity.userDisplayName,
              role: identity.roleLabel,
              picture: <StaffFace userId={user.id} />,
              href: "/dashboard/settings",
            }}
          >
            <AlertBell />
          </AppHeader>

          <Sidebar
            variant="desktop"
            collapsed={effectiveCollapsed}
            navItems={visibleNav}
            pathname={navPath}
            onSignOut={signOut}
            onToggleCollapse={isDesktopTier ? toggleCollapse : undefined}
            onDark
            showBrand={false}
            showIdentity={false}
            {...identity}
          />

          <MobileSidebarDrawer
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            navItems={visibleNav}
            pathname={navPath}
            onSignOut={signOut}
            onDark
            {...identity}
          />

          <div className="mc-shell">
            <div className="mc-page">
              <PageHead titleSpot={setTitleNode} {...headProps}>
                {tabRow && <HubTabs row={tabRow} pathname={pathname} />}
                <div className="mc-hubrow-aside" ref={setHubAsideNode} />
              </PageHead>
              <AnnouncementsBanner zone={org.timezone || null} />
              <PageTitleContext.Provider
                value={{ present: true, node: titleNode }}
              >
                <HubAsideContext.Provider
                  value={{ present: true, node: hubAsideNode }}
                >
                  {/* Keyed by the address, so each page you open eases in. */}
                  <TableLabels />
                  <BackLabelContext.Provider
                    value={recordTrail.direct ? "Her record" : null}
                  >
                    <CountUpNumbers key={pathname}>{children}</CountUpNumbers>
                  </BackLabelContext.Provider>
                </HubAsideContext.Provider>
              </PageTitleContext.Provider>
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
