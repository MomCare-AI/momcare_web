"use client";

import { Fragment } from "react";
import Link from "next/link";
import { LayoutGroup } from "motion/react";
import { ChevronLeft, LogOut, Settings } from "lucide-react";

import { LogoIcon, LogoWordmark } from "@/core/brand/Logo";
import { LocationSwitcher } from "@/features/locations/components/LocationSwitcher";
import { pathIsUnder } from "./pathIsUnder";
import { SidebarNavItem, type NavItem } from "./SidebarNavItem";

export interface SidebarIdentity {
  /** The hospital's own name — org.name, never hardcoded. */
  orgName: string;
  /** Already formatted by the caller, e.g. "Dr. Ahmed Nawaz" — the "Dr."
   *  prefix is presentational, derived from role_code, not a stored field. */
  userDisplayName: string;
  /** e.g. "Doctor", "Hospital Administrator" — derived from role_code. */
  roleLabel: string;
  initials: string;
}

/**
 * What differs between the portals that share this sidebar. Every field has
 * the hospital's own value as its default, so the hospital passes nothing.
 */
export interface SidebarOptions {
  /** The hospital branch picker. An NGO has no branches, so it turns it off. */
  showLocationSwitcher?: boolean;
  /** Where the Settings link goes; null leaves the link out. */
  settingsHref?: string | null;
  /** The menu's accessible name. */
  navLabel?: string;
  /** Keeps the menu scrollable (wheel, keys, touch) but draws no scrollbar. */
  hideScrollbar?: boolean;
  /** The menu sits on black (the admin console), so the logo's letters are white. */
  onDark?: boolean;
  /** Name and role at the bottom. Off where the top bar already shows them. */
  showIdentity?: boolean;
  /** The logo, the hospital and its branch picker at the top. Off where the
   *  top bar already shows them, leaving only the menu itself. */
  showBrand?: boolean;
}

interface Props extends SidebarIdentity, SidebarOptions {
  /** Desktop: a permanent column, width driven by `collapsed` (only honoured
   *  at the desktop breakpoint in CSS; the tablet tier forces its own width
   *  regardless). Drawer: the mobile off-canvas panel, always fully expanded
   *  — there is no "collapsed drawer" concept, it is either open or closed. */
  variant: "desktop" | "drawer";
  collapsed: boolean;
  navItems: NavItem[];
  pathname: string;
  onNavigate?: () => void;
  onSignOut: () => void;
  /** Desktop only — the tablet tier and the drawer have no manual toggle,
   *  since at those widths there is nothing for it to change. */
  onToggleCollapse?: () => void;
}

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.matches) return item.matches.some((m) => pathIsUnder(pathname, m));
  // Sub-pages keep their section highlighted — /dashboard/patients/123 should
  // still show Patients as current. Overview matches exactly, or it would
  // light up on every page. Same rule the old top nav used.
  return item.exact || item.href === "/dashboard"
    ? pathname === item.href
    : pathname.startsWith(item.href);
}

/**
 * The sidebar's actual content — identity, navigation, and the
 * settings/sign-out footer. Rendered twice: once as the permanent desktop
 * column, once inside the mobile drawer's sliding panel. Keeping one
 * implementation means the two can never quietly drift apart.
 */
export function Sidebar({
  variant,
  collapsed,
  orgName,
  userDisplayName,
  roleLabel,
  initials,
  navItems,
  pathname,
  onNavigate,
  onSignOut,
  onToggleCollapse,
  showLocationSwitcher = true,
  settingsHref = "/dashboard/settings",
  navLabel = "Main",
  hideScrollbar = false,
  onDark = false,
  showIdentity = true,
  showBrand = true,
}: Props) {
  // The drawer is always full width, so "collapsed" only ever applies to the
  // desktop column — collapsing it here would just hide labels on mobile
  // for no reason.
  const iconOnly = variant === "desktop" && collapsed;

  return (
    <aside
      className="mc-sidebar"
      data-variant={variant}
      data-collapsed={iconOnly}
      data-plain={showBrand ? undefined : "true"}
      data-scrollbar={hideScrollbar ? "hidden" : undefined}
    >
      {showBrand && (
        <>
          <div className="mc-sidebar-brand">
            {/* The full name when there is room, the app icon on the rail. Both
            stay mounted so one fades into the other. */}
            <LogoWordmark
              className="mc-sidebar-wordmark mc-sidebar-fade"
              tone={onDark ? "onBlue" : "color"}
            />
            <span className="mc-sidebar-mark">
              <LogoIcon labelled={iconOnly} />
              {iconOnly && (
                <span className="mc-sidebar-tooltip" role="tooltip">
                  {orgName}
                </span>
              )}
            </span>
            {/* One button in both states: it glides from the brand row's far
            edge to its own spot under the mark, rather than one unmounting
            while another mounts. */}
            {variant === "desktop" && onToggleCollapse && (
              <button
                type="button"
                className="mc-sidebar-collapse-btn"
                onClick={onToggleCollapse}
                aria-label={iconOnly ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!iconOnly}
              >
                <ChevronLeft size={14} strokeWidth={2.2} aria-hidden />
              </button>
            )}
          </div>

          {/* Whose portal this is; where there are branches, the same block
          chooses one. A long name is cut, with the whole of it on hover. */}
          {showLocationSwitcher ? (
            <LocationSwitcher collapsed={iconOnly} orgName={orgName} />
          ) : (
            !iconOnly && (
              <p className="mc-sidebar-org" title={orgName}>
                {orgName}
              </p>
            )
          )}
        </>
      )}

      {/* Without the brand block (the portal frame), the open/close button
          sits at the top of the bar itself, where people look for it. */}
      {!showBrand && variant === "desktop" && onToggleCollapse && (
        <button
          type="button"
          className="mc-sidebar-bartoggle"
          onClick={onToggleCollapse}
          aria-label={iconOnly ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!iconOnly}
        >
          <ChevronLeft size={16} strokeWidth={2.2} aria-hidden />
        </button>
      )}

      <LayoutGroup id={`mc-sidebar-${variant}`}>
        <nav className="mc-sidebar-nav" aria-label={navLabel}>
          {navItems.map((item, i) => {
            // A heading where a new group starts (collapsed: a thin rule).
            const startsGroup =
              item.section !== undefined &&
              item.section !== navItems[i - 1]?.section;
            return (
              <Fragment key={item.href}>
                {startsGroup &&
                  (iconOnly ? (
                    <div className="mc-sidebar-section-rule" aria-hidden />
                  ) : (
                    <p className="mc-sidebar-section">{item.section}</p>
                  ))}
                <SidebarNavItem
                  item={item}
                  active={isItemActive(item, pathname)}
                  collapsed={iconOnly}
                  onNavigate={onNavigate}
                />
              </Fragment>
            );
          })}
        </nav>
      </LayoutGroup>

      <div className="mc-sidebar-footer">
        {showIdentity && (
          <div
            className="mc-sidebar-identity"
            title={iconOnly ? `${userDisplayName} · ${roleLabel}` : undefined}
          >
            <span className="mc-avatar" aria-hidden>
              {initials}
            </span>
            <span className="mc-sidebar-identity-text mc-sidebar-fade">
              <span className="mc-sidebar-identity-name">
                {userDisplayName}
              </span>
              <span className="mc-sidebar-identity-role">{roleLabel}</span>
            </span>
          </div>
        )}

        {settingsHref !== null && (
          <Link
            href={settingsHref}
            className="mc-sidebar-navitem"
            aria-label={iconOnly ? "Settings" : undefined}
            onClick={onNavigate}
          >
            <span className="mc-sidebar-navitem-icon">
              <Settings size={17} strokeWidth={1.9} aria-hidden />
            </span>
            <span className="mc-sidebar-navitem-label mc-sidebar-fade">
              Settings
            </span>
            {iconOnly && (
              <span className="mc-sidebar-tooltip" role="tooltip">
                Settings
              </span>
            )}
          </Link>
        )}

        <button
          type="button"
          className="mc-sidebar-navitem mc-sidebar-navitem-danger"
          aria-label={iconOnly ? "Sign out" : undefined}
          onClick={onSignOut}
        >
          <span className="mc-sidebar-navitem-icon">
            <LogOut size={17} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="mc-sidebar-navitem-label mc-sidebar-fade">
            Logout
          </span>
          {iconOnly && (
            <span className="mc-sidebar-tooltip" role="tooltip">
              Logout
            </span>
          )}
        </button>
      </div>
    </aside>
  );
}
