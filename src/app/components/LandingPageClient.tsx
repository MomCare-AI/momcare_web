"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { animate } from "animejs";
import { Menu, X } from "lucide-react";
import { AboutFlip } from "./AboutFlip";
import { MobileAppSection } from "./MobileAppSection";
import { ThreePillars } from "./ThreePillars";
import { StandardsStrip } from "./StandardsStrip";
import { LandingFooter } from "./LandingFooter";
import "../landing.css";
import { RegisterMenu } from "./RegisterMenu";
import { NavDropdown } from "./NavDropdown";
import { PLATFORM_MENU, RESOURCES_MENU } from "./navMenus";
import {
  FaqCarouselSkeleton,
  ValuePillarsSkeleton,
  IntegrationHubSkeleton,
  OurTeamSkeleton,
  HowItsBuiltSkeleton,
} from "./LandingSkeletons";

// Below-the-fold sections - still fully server-rendered (so search
// engines and no-JS visitors see the same HTML), but their client JS
// is split into its own chunk and fetched only once the visitor
// actually scrolls near them, rather than blocking the initial load.
// Each gets a `loading` fallback shaped like the real section, so that
// window shows a skeleton instead of blank space while the chunk arrives.
const FaqCarousel = dynamic(
  () => import("./FaqCarousel").then((m) => m.FaqCarousel),
  { loading: () => <FaqCarouselSkeleton /> }
);
const ValuePillars = dynamic(
  () => import("./ValuePillars").then((m) => m.ValuePillars),
  { loading: () => <ValuePillarsSkeleton /> }
);
const IntegrationHub = dynamic(
  () => import("./IntegrationHub").then((m) => m.IntegrationHub),
  { loading: () => <IntegrationHubSkeleton /> }
);
const OurTeam = dynamic(() => import("./OurTeam").then((m) => m.OurTeam), {
  loading: () => <OurTeamSkeleton />,
});
const HowItsBuilt = dynamic(
  () => import("./HowItsBuilt").then((m) => m.HowItsBuilt),
  { loading: () => <HowItsBuiltSkeleton /> }
);
const NAV_SECTION_IDS = ["about", "engine", "built", "faq", "cta"];

export function LandingPageClient() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const navInnerRef = useRef<HTMLDivElement>(null);

  // ── Reserve real layout space for the floating nav pill ─────────────
  // The nav is `position: fixed`, so by default nothing in normal flow
  // knows it's there — the hero content used to guess a top padding large
  // enough to clear it, which drifts out of sync whenever the pill's own
  // rendered height changes (breakpoint, font load, content change).
  // Measuring the pill's actual height and exposing it as a CSS variable
  // lets a genuine spacer element reserve exactly the right space at any
  // viewport, instead of a guessed pixel value baked into the hero. Scoped
  // to `.nav-inner` specifically (not the whole `.nav` wrapper) so opening
  // the mobile dropdown menu — a sibling element that grows `.nav`'s own
  // height — doesn't reflow the page underneath it.
  useEffect(() => {
    const el = navInnerRef.current;
    if (!el) return;

    const setReservedHeight = () => {
      const navTop = parseFloat(getComputedStyle(el.parentElement!).top) || 0;
      document.documentElement.style.setProperty(
        "--nav-reserved-height",
        `${navTop + el.offsetHeight}px`
      );
    };

    setReservedHeight();
    const observer = new ResizeObserver(setReservedHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ── Scroll-spy: highlight whichever nav link's section is on screen,
  // not just the one that was clicked — so it stays correct on scroll too.
  useEffect(() => {
    const sections = NAV_SECTION_IDS.map((id) =>
      document.getElementById(id)
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Among sections currently intersecting the band near the top of
        // the viewport, the one closest to it is "current" — not just
        // whichever fired last, since several can be visible at once.
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        // Counts a section as "current" once it's crossed a band just
        // below the fixed nav, and stops counting it just before the
        // next section would.
        rootMargin: "-110px 0px -70% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // ── Anime.js: hero entrance stagger ─────────────────
  useEffect(() => {
    animate(".hero-video-pill", {
      opacity: [0, 1],
      translateX: [-28, 0],
      duration: 700,
      ease: "outExpo",
    });

    animate(".hero-video-sub", {
      opacity: [0, 1],
      translateY: [22, 0],
      duration: 700,
      ease: "outExpo",
      delay: 420,
    });

    animate(".hero-video-actions", {
      opacity: [0, 1],
      translateY: [18, 0],
      duration: 600,
      ease: "outExpo",
      delay: 580,
    });
  }, []);

  // ── Nav anchor scroll: several sections below the fold (IntegrationHub,
  // FaqCarousel, OurTeam, ...) are next/dynamic-loaded with a skeleton
  // fallback. A plain <a href="#id"> resolves its scroll target once,
  // synchronously, at click time — if that section's chunk hasn't finished
  // mounting yet, the browser can't find the element, silently does
  // nothing, and only the URL hash changes. This retries for up to ~1s
  // (60 animation frames) so a click shortly after page load still lands
  // on the right section once it mounts, instead of going nowhere.
  const handleNavClick = useCallback((id: string) => {
    return (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      let attempts = 0;
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          history.replaceState(null, "", `#${id}`);
          return;
        }
        if (attempts++ < 60) {
          requestAnimationFrame(tryScroll);
        }
      };
      tryScroll();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <main className="landing">
        {/* ── Nav: a floating pill ────────────────────────────────── */}
        <motion.nav
          className="nav"
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.75, ease: [0.23, 1, 0.32, 1] }}
        >
          <div className="nav-inner" ref={navInnerRef}>
            <Link
              href="/"
              className="nav-brand"
              onClick={(e) => {
                if (window.location.pathname === "/") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
                setMobileMenuOpen(false);
              }}
            >
              <Image
                src="/avatars/logo.png"
                alt="MomCare Logo"
                width={180}
                height={44}
                style={{ objectFit: "contain", height: "44px", width: "auto" }}
                priority
              />
            </Link>
            <div className="nav-links">
              <a
                href="#about"
                onClick={handleNavClick("about")}
                className={`nav-link${activeSection === "about" ? " active" : ""}`}
              >
                About
              </a>
              <NavDropdown label="Platform" items={PLATFORM_MENU} />
              <NavDropdown label="Resources" items={RESOURCES_MENU} />
              <a
                href="#built"
                onClick={handleNavClick("built")}
                className={`nav-link${activeSection === "built" ? " active" : ""}`}
              >
                Team
              </a>
              <a
                href="#cta"
                onClick={handleNavClick("cta")}
                className={`nav-link${activeSection === "cta" ? " active" : ""}`}
              >
                Contact
              </a>
            </div>
            {/* Desktop-only auth actions */}
            <div className="nav-right">
              <Link href="/login" className="nav-signin">
                Log in
              </Link>
              <RegisterMenu />
            </div>
            {/* Mobile-only hamburger toggle */}
            <button
              type="button"
              className="nav-hamburger"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((o) => !o)}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                className="nav-mobile-menu"
              >
                <a
                  href="#about"
                  className={`nav-mobile-link${activeSection === "about" ? " active" : ""}`}
                  onClick={(e) => {
                    handleNavClick("about")(e);
                    setMobileMenuOpen(false);
                  }}
                >
                  About
                </a>
                <a
                  href="#built"
                  className={`nav-mobile-link${activeSection === "built" ? " active" : ""}`}
                  onClick={(e) => {
                    handleNavClick("built")(e);
                    setMobileMenuOpen(false);
                  }}
                >
                  Team
                </a>
                <a
                  href="#cta"
                  className={`nav-mobile-link${activeSection === "cta" ? " active" : ""}`}
                  onClick={(e) => {
                    handleNavClick("cta")(e);
                    setMobileMenuOpen(false);
                  }}
                >
                  Contact
                </a>
                <p className="nav-mobile-heading">Platform</p>
                {PLATFORM_MENU.map(({ href, title }) => (
                  <Link
                    key={href}
                    href={href}
                    className="nav-mobile-link nav-mobile-sublink"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {title}
                  </Link>
                ))}
                <p className="nav-mobile-heading">Resources</p>
                {RESOURCES_MENU.map(({ href, title }) => (
                  <Link
                    key={href}
                    href={href}
                    className="nav-mobile-link nav-mobile-sublink"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {title}
                  </Link>
                ))}
                <div className="nav-mobile-divider" />
                <Link
                  href="/login"
                  className="nav-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="nav-cta nav-mobile-cta"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Register Hospital
                </Link>
                <Link
                  href="/register/ngo"
                  className="nav-mobile-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Register NGO
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.nav>

        {/* No flow spacer here on purpose — the hero video is full-bleed to
          the very top of the page, with the fixed nav floating over it
          (z-index 100 vs. the hero's own stacking context). A spacer
          element reserving this height in normal flow would push the
          hero's background down with it, leaving a visible gap between
          the nav and the video starting underneath it. The nav clearance
          this used to provide now lives on `.hero-video-inner`'s own
          padding-top (`var(--nav-reserved-height)`, same variable the
          effect above sets) so only the *content*, not the video
          background, is pushed clear of the nav. */}

        {/* ── Hero: full-viewport video, the nav pill floats over it ─ */}
        <section className="hero-video">
          <div className="hero-video-inner">
            <motion.div
              className="hero-video-left"
              initial={{ opacity: 0, x: -32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
            >
              <p className="hero-video-pill" style={{ opacity: 0 }}>
                Remote Maternal Health Monitoring
              </p>
              <h1 className="hero-video-headline">
                {/* The visible headline is the brand line; search engines read
                  the H1 to learn the page's topic, so it also carries the
                  topic, the same words as the pill shown just above it. */}
                <span className="sr-only">
                  Remote maternal health monitoring:{" "}
                </span>
                Every Heartbeat,
                <br />
                <span className="hero-accent">Watched Over.</span>
              </h1>
              <p className="hero-video-sub" style={{ opacity: 0 }}>
                MomCare connects wearable vitals, a documented clinical risk
                engine, and a timed escalation ladder — so a warning sign never
                waits for the next scheduled visit.
              </p>
              <div className="hero-video-actions" style={{ opacity: 0 }}>
                <motion.div
                  whileHover={{ scale: 1.05, y: -4 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Link href="/register" className="btn-primary">
                    Register your hospital
                  </Link>
                </motion.div>
                <a
                  href="#engine"
                  onClick={handleNavClick("engine")}
                  className="btn-ghost"
                >
                  See how it works →
                </a>
              </div>
              <p className="hero-sources">
                Built on WHO antenatal guidance, ACOG blood pressure limits and
                EPDS screening. For hospitals and NGOs in Pakistan.
              </p>
            </motion.div>

            <motion.div
              className="hero-stage"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.9,
                delay: 0.15,
                ease: [0.23, 1, 0.32, 1],
              }}
            >
              <div className="hero-media">
                <video
                  className="hero-video-bg"
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster="/images/hero-prenatal-checkup.jpg"
                >
                  <source src="/videos/hero-pregnancy.mp4" type="video/mp4" />
                </video>
              </div>
            </motion.div>
          </div>
        </section>

        <ThreePillars />
        <AboutFlip />
        <StandardsStrip />
        <ValuePillars />
        <IntegrationHub />
        <MobileAppSection />
        <HowItsBuilt />
        <OurTeam />
        <FaqCarousel />
        <LandingFooter />
      </main>
    </MotionConfig>
  );
}
