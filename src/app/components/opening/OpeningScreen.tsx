"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  BRAND,
  GLYPHS,
  WORDMARK,
  WORDMARK_O,
  WORDMARK_VIEWBOX,
} from "@/core/brand/Logo";
import { InlineScript } from "@/shared/ui/InlineScript";
import { OPENING_ID, OPENING_SCRIPT } from "./openingScript";
import styles from "./OpeningScreen.module.css";

/** One pass of green water through the name. The stylesheet matches. */
const WAVE = { from: 1150, every: 1500 };
/** The part of a pass when the water has left the mother, the child and the o. */
const CLEAR = { from: 900, until: 1100 };
/** On a slow connection, open anyway rather than keep people waiting. */
const MAX_MS = 4500;
/** The child sends the o to the middle of the screen. The stylesheet matches. */
const ACT_MS = 1000;
/** The flight through the o. The page's own arrival in the stylesheet matches. */
const FLIGHT_MS = 1200;
/** Someone tapped to skip: the same steps, hurried. The stylesheet matches. */
const QUICK = { act: 0.4, flight: 0.75 };
/** The o grows a little on its way to the middle. */
const O_LANDS = 1.3;

/** When each shape surfaces. The mother first, then her child, then the name. */
const ENTER: Record<string, { at: number; kind: "rise" | "drip" }> = {
  mother: { at: 120, kind: "rise" },
  child: { at: 300, kind: "rise" },
  motherHead: { at: 440, kind: "drip" },
  childHead: { at: 620, kind: "drip" },
  o: { at: 400, kind: "rise" },
  m: { at: 460, kind: "rise" },
  c: { at: 520, kind: "rise" },
  a: { at: 580, kind: "rise" },
  r: { at: 640, kind: "rise" },
  e: { at: 700, kind: "rise" },
};

/** Who moves together once the name has been read, and when each sinks away. */
const CAST: { role: string; ids: string[]; sinks?: number }[] = [
  { role: "child", ids: ["child", "childHead"], sinks: 680 },
  { role: "mother", ids: ["mother", "motherHead"], sinks: 640 },
  { role: "m", ids: ["m"], sinks: 360 },
  { role: "c", ids: ["c"], sinks: 405 },
  { role: "a", ids: ["a"], sinks: 450 },
  { role: "r", ids: ["r"], sinks: 495 },
  { role: "e", ids: ["e"], sinks: 540 },
  { role: "o", ids: ["o"] },
];

/** Beads the green wave flicks up as it passes, along the name. */
const BEADS = [
  { x: 214, y: -18, r: 9, at: 0.3 },
  { x: 322, y: -36, r: 6, at: 0.4 },
  { x: 462, y: -22, r: 11, at: 0.53 },
  { x: 566, y: -40, r: 7, at: 0.62 },
  { x: 728, y: -20, r: 9, at: 0.76 },
];

/** A swell of water: it climbs to the top of the letters, breaks, and trails off. */
const SWELL =
  "M0 112C60 108 100 88 150 82S240 98 300 64S400 -62 462 -76S560 4 604 30S690 34 734 70S800 110 840 112Z";

const vars = (values: Record<string, string | number>) =>
  values as CSSProperties;

/** From the o's place in the name to the middle of the name. */
const O_PATH = vars({
  "--dx": `${WORDMARK.x + WORDMARK.width / 2 - WORDMARK_O.cx}px`,
  "--dy": `${WORDMARK.y + WORDMARK.height / 2 - WORDMARK_O.cy}px`,
  "--lands": O_LANDS,
});

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const pageLoaded = () =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise<void>((r) =>
        window.addEventListener("load", () => r(), { once: true })
      );

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** How long until the water is clear of the letters that move first. */
const untilClear = (sinceStart: number) => {
  const pass = sinceStart - WAVE.from;
  if (pass < 0) return CLEAR.from - pass;
  const at = pass % WAVE.every;
  if (at < CLEAR.from) return CLEAR.from - at;
  return at <= CLEAR.until ? 0 : WAVE.every - at + CLEAR.from;
};

/**
 * The first thing a visitor sees. The name arrives on blue and green water
 * runs through its letters while the page loads. Then the child hops and sends
 * the o to the middle of the screen, the rest of the name sinks away, and the
 * view flies through the o into the page.
 *
 * Everything up to the flight is plain CSS, so it starts with the first paint
 * and does not wait for the page's code.
 */
export function OpeningScreen() {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    const word = wordRef.current;
    if (!root || !panel || !word) return;

    let cancelled = false;
    let timer = 0;
    let frame = 0;
    const finish = () => {
      if (!cancelled) setGone(true);
    };

    // Not a fresh page load (someone came here from another page of the site),
    // or the script chose to skip: the screen was never visible.
    if (root.dataset.state !== "play") {
      timer = window.setTimeout(finish);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    const fly = (pace: number) => {
      if (cancelled) return;
      root.dataset.state = "open";

      // The name is centred, so its middle, where the o now is, is the screen's.
      const box = word.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const hole = (WORDMARK_O.inner * O_LANDS * box.width) / WORDMARK.width;
      // Far enough that the o has passed every corner of the screen.
      const reach = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const zoom = (reach * 1.05) / hole;
      const length = FLIGHT_MS * pace;

      panel.style.setProperty("--x", `${x}px`);
      panel.style.setProperty("--y", `${y}px`);

      const start = performance.now();
      const step = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, Math.max(0, (now - start) / length));
        const scale = Math.pow(zoom, easeInOut(t));
        // The page first shows as a point inside the o, then fills it.
        const fill = Math.min(1, t / 0.4);
        const radius = hole * scale * (1 - Math.pow(1 - fill, 3));
        word.style.transform = `scale(${scale})`;
        panel.style.setProperty("--r", `${radius}px`);
        if (t < 1) frame = requestAnimationFrame(step);
        else finish();
      };
      frame = requestAnimationFrame(step);
      // A tab left in the background draws no frames; do not wait for it.
      timer = window.setTimeout(finish, length + 1500);
    };

    const leave = (quick: boolean) => {
      if (cancelled || root.dataset.state !== "play") return;
      if (quick) root.dataset.pace = "quick";
      root.dataset.state = "act";
      timer = window.setTimeout(
        () => fly(quick ? QUICK.flight : 1),
        ACT_MS * (quick ? QUICK.act : 1)
      );
    };
    const skip = () => leave(true);

    const started = Number(root.dataset.started) || performance.now();
    const sinceStart = () => performance.now() - started;

    const ready = Promise.all([pageLoaded(), document.fonts?.ready]);
    void Promise.race([ready, wait(Math.max(0, MAX_MS - sinceStart()))])
      .then(() => wait(untilClear(sinceStart())))
      .then(() => leave(false));

    const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    events.forEach((name) =>
      window.addEventListener(name, skip, { passive: true })
    );

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      events.forEach((name) => window.removeEventListener(name, skip));
    };
  }, []);

  if (gone) return null;

  return (
    <>
      <div
        id={OPENING_ID}
        ref={rootRef}
        className={styles.root}
        aria-hidden
        suppressHydrationWarning
      >
        <div ref={panelRef} className={styles.panel} />
        <div ref={wordRef} className={styles.word} style={O_PATH}>
          <svg viewBox={WORDMARK_VIEWBOX} className={styles.letters}>
            {/* One kind of movement per layer. Chrome does not draw two that
                run together on the same shape. */}
            {CAST.map(({ role, ids, sinks }) => (
              <g
                key={role}
                className={sinks ? styles.sinks : styles.across}
                style={sinks ? vars({ "--sinks": sinks }) : undefined}
              >
                <g className={styles[role]}>
                  {GLYPHS.filter(({ id }) => ids.includes(id)).map(
                    ({ id, part, shape }) => (
                      <g
                        key={id}
                        className={id === role ? undefined : styles[id]}
                      >
                        <g
                          color={part === "child" ? BRAND.green : BRAND.white}
                          className={styles[ENTER[id].kind]}
                          style={vars({ "--at": `${ENTER[id].at}ms` })}
                        >
                          {shape}
                        </g>
                      </g>
                    )
                  )}
                </g>
              </g>
            ))}
          </svg>
          <svg viewBox={WORDMARK_VIEWBOX} className={styles.flow}>
            <defs>
              <mask
                id="opening-letters"
                maskUnits="userSpaceOnUse"
                x={0}
                y={-75}
                width={782}
                height={175}
              >
                <g color="#fff">
                  {GLYPHS.map(({ id, shape }) => (
                    <g key={id}>{shape}</g>
                  ))}
                </g>
              </mask>
            </defs>
            <g mask="url(#opening-letters)">
              <path className={styles.swellBack} d={SWELL} fill="#bcf74f" />
              <path className={styles.swell} d={SWELL} fill={BRAND.green} />
            </g>
            {BEADS.map(({ x, y, r, at }) => (
              <circle
                key={x}
                className={styles.bead}
                cx={x}
                cy={y}
                r={r}
                fill={BRAND.green}
                style={vars({ "--bead": at })}
              />
            ))}
          </svg>
        </div>
      </div>
      <InlineScript html={OPENING_SCRIPT} />
    </>
  );
}
