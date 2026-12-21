"use client";

import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { Hero } from "./hero/Hero";
import { SiteNav } from "./nav/SiteNav";
import { Statement } from "./site/Statement";
import { About } from "./site/About";
import { BandFilm } from "./site/BandFilm";
import { Engine } from "./site/Engine";
import { Ladder } from "./site/Ladder";
import { Compare } from "./site/Compare";
import { Platform } from "./site/Platform";
import { Voices } from "./site/Voices";
import { Sources } from "./site/Sources";
import { Faq } from "./site/Faq";
import { Team } from "./site/Team";
import { Closing } from "./site/Closing";
import ui from "./site/site.module.css";
import "../landing.css";

/**
 * The marketing page, top to bottom. The menu's highlight follows these
 * sections by id (SiteNav's SPY list), so a section that is added, renamed
 * or moved must be updated there too.
 */
export function LandingPageClient() {
  usePauseOffscreen();
  useTextIn();
  useTopOnReload();
  return (
    <MotionConfig reducedMotion="user">
      <div className="landing">
        <SiteNav />
        <main>
          <Hero />
          <Statement />
          <About />
          <BandFilm />
          <Engine />
          <Ladder />
          <Compare />
          <Platform />
          <Voices />
          <Sources />
          <Faq />
          <Team />
        </main>
        <Closing />
      </div>
    </MotionConfig>
  );
}

/**
 * Marks each part of the page that is out of view, so its looping animations
 * pause (landing.css). Running unseen, they still made the browser redo work
 * on every frame, which is time a scrolling page does not have.
 */
function usePauseOffscreen() {
  useEffect(() => {
    const parts = document.querySelectorAll(
      ".landing main > *, .landing > section, .landing > footer"
    );
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          e.target.toggleAttribute("data-idle", !e.isIntersecting);
        }
      },
      { rootMargin: "200px 0px" }
    );
    parts.forEach((p) => io.observe(p));
    return () => io.disconnect();
  }, []);
}

/**
 * Marks each eyebrow, lead paragraph and text link once it is on screen, so
 * site.module.css can bring it in. The page is flagged first, so text is
 * only ever hidden when this script is there to show it again.
 */
function useTextIn() {
  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".landing");
    if (!page) return;
    const texts = page.querySelectorAll(
      `.${ui.eyebrow}, .${ui.lead}, .${ui.link}`
    );
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    texts.forEach((t) => io.observe(t));
    page.setAttribute("data-motion", "");
    return () => io.disconnect();
  }, []);
}

/**
 * A reload always starts at the top of the page. The browser would otherwise
 * put the visitor back where they were, part-way down, with the sections
 * above already played.
 */
function useTopOnReload() {
  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (nav?.type !== "reload") return;
    if (location.hash) {
      history.replaceState(null, "", location.pathname + location.search);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
}
