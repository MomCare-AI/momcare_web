"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

import { LogoWordmark, type LogoTone } from "@/core/brand/Logo";

interface Props {
  menuOpen: boolean;
  onToggleMenu: () => void;
  /** Where the logo goes. Leaving it out leaves only the phone's menu button
   *  (the admin console, whose sidebar carries the logo itself). */
  homeHref?: string;
  logoTone?: LogoTone;
  /** Whose portal this is: the branch picker, or just the name. */
  place?: ReactNode;
  /** The bell, or anything else that belongs beside the person. */
  children?: ReactNode;
  /** Who is signed in; the whole thing links to their settings. */
  person?: { name: string; role: string; picture: ReactNode; href: string };
}

/**
 * The bar across the top of a portal: our name on the left; the branch, the
 * bell and the person on the right. It stays in view while the page scrolls,
 * so an alert can be seen from anywhere.
 */
export function AppHeader({
  menuOpen,
  onToggleMenu,
  homeHref,
  logoTone,
  place,
  children,
  person,
}: Props) {
  return (
    <header
      className="mc-appheader"
      data-full={homeHref ? "true" : undefined}
      data-stuck-bar
    >
      <button
        id="mc-menu-trigger"
        type="button"
        className="mc-burger"
        onClick={onToggleMenu}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
      >
        {menuOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {homeHref && (
        <Link href={homeHref} className="mc-appheader-logo">
          <LogoWordmark tone={logoTone} />
        </Link>
      )}
      <div className="mc-appheader-end">
        {place}
        {children}
        {person && (
          <Link
            href={person.href}
            className="mc-person"
            aria-label={`${person.name}, ${person.role}. Open settings`}
          >
            {person.picture}
            <span className="mc-person-text">
              <span className="mc-person-name">{person.name}</span>
              <span className="mc-person-role">{person.role}</span>
            </span>
          </Link>
        )}
      </div>
    </header>
  );
}
