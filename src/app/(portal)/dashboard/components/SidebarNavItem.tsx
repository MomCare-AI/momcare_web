"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  clinicalOnly?: boolean;
  adminOnly?: boolean;
  /** Also shown to a staff member who manages a branch (the reports read only their branches). */
  locationManagerToo?: boolean;
  /** An unread count shown beside the label; nothing when 0 or absent. */
  badge?: number;
  /** What the badge counts, said to screen readers: "unread" unless told otherwise. */
  badgeNoun?: string;
  /** The urgent part of that count, shown in red beside it (care messages); nothing when 0 or absent. */
  urgentBadge?: number;
  /** Only the exact path counts as active (a section's own root page). */
  exact?: boolean;
  /** Addresses that all count as this entry (a hub: its pages and their
   *  sub-pages). When set, `href` is only where the link goes. */
  matches?: string[];
  /** A heading shown above this item when it starts a new group in the menu. */
  section?: string;
}

interface Props {
  item: NavItem;
  active: boolean;
  /** Icon only, label replaced by a hover/focus tooltip — the desktop rail
   *  and the tablet tier both use this, never the mobile drawer. */
  collapsed: boolean;
  onNavigate?: () => void;
}

/**
 * One sidebar link.
 *
 * The tooltip in collapsed mode is a plain CSS-driven span, not a portal or
 * a library — the label is a handful of words, and a real tooltip system
 * would be a lot of new surface for something this small to get wrong on a
 * healthcare screen. `aria-label` carries the same text for anyone who
 * can't see the tooltip at all.
 */
export function SidebarNavItem({ item, active, collapsed, onNavigate }: Props) {
  const { Icon } = item;
  const noun = item.badgeNoun ?? "unread";

  return (
    <Link
      href={item.href}
      className="mc-sidebar-navitem"
      data-active={active}
      aria-current={active ? "page" : undefined}
      // Collapsed, the badge is hidden, so the count moves into the name.
      aria-label={
        collapsed
          ? item.badge
            ? `${item.label}, ${item.badge} ${noun}${item.urgentBadge ? `, ${item.urgentBadge} urgent` : ""}`
            : item.label
          : undefined
      }
      onClick={onNavigate}
    >
      {/* The highlight is one shared element: on navigation it glides from
          the old item to the new one instead of jumping. */}
      {active && (
        <motion.span
          layoutId="sidebar-active-pill"
          className="mc-sidebar-navitem-pill"
          aria-hidden
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      )}
      <span className="mc-sidebar-navitem-icon">
        <Icon size={18} strokeWidth={1.9} aria-hidden />
      </span>
      <span className="mc-sidebar-navitem-label mc-sidebar-fade">
        {item.label}
      </span>
      {item.badge ? (
        <span
          // Beside a red urgent count, the total steps back so red means one thing.
          className={`mc-sidebar-badge mc-sidebar-fade${item.urgentBadge ? " mc-sidebar-badge-quiet" : ""}`}
          aria-label={`${item.badge} ${noun}`}
        >
          {item.badge > 99 ? "99+" : item.badge}
        </span>
      ) : null}
      {item.urgentBadge ? (
        <span
          className="mc-sidebar-badge mc-sidebar-badge-urgent mc-sidebar-fade"
          aria-label={`${item.urgentBadge} urgent`}
        >
          {item.urgentBadge > 99 ? "99+" : item.urgentBadge}
        </span>
      ) : null}
      {/* Closed, the count sits on the icon so it is still seen; the
          link name above already says it to screen readers. */}
      {collapsed && item.badge ? (
        <span className="mc-sidebar-iconcount" aria-hidden>
          {item.badge > 99 ? "99+" : item.badge}
        </span>
      ) : null}
      {collapsed && (
        <span className="mc-sidebar-tooltip" role="tooltip">
          {item.label}
        </span>
      )}
    </Link>
  );
}
