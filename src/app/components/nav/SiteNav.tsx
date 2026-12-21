"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { LogoWordmark } from "@/core/brand/Logo";
import { PLATFORM_MENU, REGISTER_MENU, RESOURCES_MENU } from "../navMenus";
import { NavMenu } from "./NavMenu";
import styles from "./SiteNav.module.css";

const SECTIONS = [
  { id: "about", key: "about", label: "About" },
  { id: "built", key: "team", label: "Team" },
  { id: "cta", key: "contact", label: "Contact" },
] as const;

/** The menu item each part of the page belongs to, in page order. The dark
 *  pill sits on that item while the part is under the menu. */
export const SPY: [id: string, item: NavKey][] = [
  ["about", "about"],
  ["band", "platform"],
  ["engine", "platform"],
  ["ladder", "platform"],
  ["compare", "platform"],
  ["platform", "platform"],
  ["voices", "platform"],
  ["sources", "resources"],
  ["faq", "resources"],
  ["built", "team"],
  ["cta", "contact"],
];
export type NavKey =
  "home" | "about" | "platform" | "resources" | "team" | "contact";

/**
 * Scrolls to a section of this page. Some sections load as the visitor gets
 * near them, so right after opening the target may not exist yet: this keeps
 * looking for about a second instead of quietly doing nothing.
 */
export function scrollToSection(id: string) {
  let attempts = 0;
  const tryScroll = () => {
    const el = document.getElementById(id);
    if (el) {
      // The address keeps no #section, so a reload starts at the top.
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (attempts++ < 60) requestAnimationFrame(tryScroll);
  };
  tryScroll();
}

/**
 * Which menu item the part of the page under the menu belongs to.
 *
 * The browser reports when a part's top crosses the line a little over a
 * third of the way down, so nothing is measured while the page scrolls.
 * Everything above that line counts as in view, however far up it is. If only
 * the window counted, a part skipped between two frames (a fast wheel, the
 * Home key, the scrollbar) would go from above the window to below it without
 * a report, and the menu would keep marking it at the top of the page.
 * Measuring every section on each scroll made the browser lay the whole page
 * out again mid-frame, and that is what made scrolling stall and then jump.
 */
function useActiveItem(enabled: boolean) {
  const [active, setActive] = useState<NavKey>("home");
  useEffect(() => {
    if (!enabled) return;
    const passed = new Set<string>();
    let atEnd = false;
    const pick = () => {
      let item: NavKey = "home";
      for (const [id, key] of SPY) if (passed.has(id)) item = key;
      // The last part may be too short to reach the line: the bottom of the
      // page is always Contact.
      setActive(atEnd ? "contact" : item);
    };
    // The root is the top 36% of the window and all of the page above it, so
    // a part is inside it from the moment its top passes the line.
    const line = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) passed.add(e.target.id);
          else passed.delete(e.target.id);
        }
        pick();
      },
      { rootMargin: "100000px 0px -64% 0px" }
    );
    for (const [id] of SPY) {
      const el = document.getElementById(id);
      if (el) line.observe(el);
    }
    // The footer ends the page: once it is fully in view, the page is at
    // its bottom.
    const end = new IntersectionObserver(
      ([e]) => {
        atEnd = e.intersectionRatio >= 0.95;
        pick();
      },
      { threshold: [0, 0.95] }
    );
    const footer = document.querySelector(".landing footer");
    if (footer) end.observe(footer);
    return () => {
      line.disconnect();
      end.disconnect();
    };
  }, [enabled]);
  return active;
}

/** True until the page has been scrolled past its first 24 pixels. */
function useAtTop(marker: RefObject<HTMLSpanElement | null>) {
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const el = marker.current;
    if (!el) return;
    // The marker sits 24px down the page: in view means near the top.
    const io = new IntersectionObserver(([e]) => setAtTop(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [marker]);
  return atTop;
}

/**
 * The site's menu. On the homepage its dark pill follows the section under
 * it; on a learn page it marks Platform or Resources, and the section links
 * lead back to the homepage.
 */
export function SiteNav() {
  const path = usePathname();
  const onHome = path === "/";
  const spied = useActiveItem(onHome);
  const active: NavKey = onHome
    ? spied
    : /^\/(faq|glossary)(\/|$)/.test(path)
      ? "resources"
      : "platform";
  const topMarker = useRef<HTMLSpanElement>(null);
  const atTop = useAtTop(topMarker);
  const sheetRef = useRef<HTMLDialogElement>(null);

  const closeSheet = () => sheetRef.current?.close();
  const goHome = (e: React.MouseEvent) => {
    if (window.location.pathname === "/") {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    closeSheet();
  };
  const goTo = (id: string) => (e: React.MouseEvent) => {
    // Off the homepage the link simply leads there.
    if (!onHome) return closeSheet();
    e.preventDefault();
    closeSheet();
    scrollToSection(id);
  };

  /* One dark pill marks where the visitor is and slides from item to item. */
  const here = (id: NavKey) =>
    active === id && (
      <motion.span
        layoutId="nav-here"
        className={styles.here}
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
      />
    );
  const sectionLink = ({ id, key, label }: (typeof SECTIONS)[number]) => (
    <a
      key={id}
      href={onHome ? `#${id}` : `/#${id}`}
      className={styles.item}
      aria-current={active === key ? "location" : undefined}
      onClick={goTo(id)}
    >
      {here(key)}
      <span className={styles.itemText}>{label}</span>
    </a>
  );
  const [about, team, contact] = SECTIONS;

  return (
    <>
      <span ref={topMarker} className={styles.topMarker} aria-hidden />
      <header className={styles.nav} data-at={atTop ? "top" : "page"}>
        <Link
          href="/"
          className={styles.brand}
          aria-label="MomCare home"
          onClick={goHome}
        >
          <LogoWordmark labelled={false} className={styles.logo} />
        </Link>

        <nav aria-label="Main" className={styles.items}>
          <Link
            href="/"
            className={styles.item}
            aria-current={active === "home" ? "location" : undefined}
            onClick={goHome}
          >
            {here("home")}
            <span className={styles.itemText}>Home</span>
          </Link>
          {sectionLink(about)}
          <NavMenu
            label="Platform"
            items={PLATFORM_MENU}
            className={styles.item}
            here={here("platform")}
          />
          <NavMenu
            label="Resources"
            items={RESOURCES_MENU}
            className={styles.item}
            here={here("resources")}
          />
          {sectionLink(team)}
          {sectionLink(contact)}
        </nav>

        <div className={styles.actions}>
          <Link href="/login" className={styles.item}>
            Log in
          </Link>
          <NavMenu
            label="Register"
            menuLabel="Register as"
            items={REGISTER_MENU}
            align="end"
            className={styles.register}
          />
        </div>

        <button
          type="button"
          className={styles.open}
          aria-haspopup="dialog"
          onClick={() => sheetRef.current?.showModal()}
        >
          <Menu size={20} aria-hidden />
          Menu
        </button>

        {/* The phone and tablet menu: a full blue sheet. A real <dialog>, so the
          browser keeps the keyboard inside it and Escape closes it. */}
        <dialog ref={sheetRef} className={styles.sheet} aria-label="Menu">
          <div className={styles.sheetTop}>
            <LogoWordmark tone="onBlue" className={styles.sheetLogo} />
            <button type="button" className={styles.close} onClick={closeSheet}>
              <X size={20} aria-hidden />
              Close
            </button>
          </div>
          <div className={styles.sheetBody}>
            <div className={styles.sheetMain}>
              {SECTIONS.map(({ id, label }) => (
                <a
                  key={id}
                  href={onHome ? `#${id}` : `/#${id}`}
                  onClick={goTo(id)}
                >
                  {label}
                  <ArrowUpRight size={26} aria-hidden />
                </a>
              ))}
            </div>
            {(
              [
                ["Platform", PLATFORM_MENU],
                ["Resources", RESOURCES_MENU],
              ] as const
            ).map(([label, items]) => (
              <div key={label} className={styles.sheetGroup}>
                <p>{label}</p>
                {items.map(({ href, title, icon: Icon }) => (
                  <Link key={href} href={href} onClick={closeSheet}>
                    <Icon size={19} aria-hidden />
                    {title}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className={styles.sheetActions}>
            <Link
              href="/register"
              className={styles.sheetPrimary}
              onClick={closeSheet}
            >
              Register hospital
            </Link>
            <Link href="/register/ngo" onClick={closeSheet}>
              Register NGO
            </Link>
            <Link href="/login" onClick={closeSheet}>
              Log in
            </Link>
          </div>
        </dialog>
      </header>
    </>
  );
}
