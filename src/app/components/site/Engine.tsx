"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  type Transition,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowUpRight,
  Bell,
  BellRing,
  BrainCircuit,
  ClipboardList,
  ClipboardPen,
  HeartPulse,
  ScrollText,
  Watch,
} from "lucide-react";
import { LogoIcon } from "@/core/brand/Logo";
import { arrive, EASE, Heading, Reveal } from "./motion";
import ui from "./site.module.css";
import s from "./Engine.module.css";

const INPUTS = [
  {
    icon: Watch,
    title: "Wearable band",
    body: "Her band sends a reading every 5 minutes.",
  },
  {
    icon: ClipboardPen,
    title: "Staff-entered reading",
    body: "No band? Staff log a reading by hand.",
  },
] as const;
const OUTPUTS = [
  {
    icon: ClipboardList,
    title: "Risk assessment",
    body: "Low, Medium or High, with the reason.",
  },
  {
    icon: BellRing,
    title: "Escalation alert",
    body: "Climbs until someone answers.",
  },
] as const;

type Level = "Low" | "Medium" | "High";
const levelOf = (systolic: number): Level =>
  systolic >= 160 ? "High" : systolic >= 140 ? "Medium" : "Low";
const LEVEL_CLASS: Record<Level, string> = {
  Low: s.low,
  Medium: s.medium,
  High: s.high,
};

/**
 * The readings the orbit takes in turn. They are examples, labelled as such
 * on the page; the levels follow the ACOG lines the scale below shows, and the
 * waits follow the escalation ladder further down.
 */
const EXAMPLES = [
  {
    from: 0,
    reading: "BP 118/76 · pulse 84",
    level: "Low",
    why: "All vitals in range",
    alert: "No alert",
    next: "Saved to her record",
  },
  {
    from: 1,
    reading: "BP 146/94",
    level: "Medium",
    why: "Systolic 140 or over",
    alert: "Her clinician, now",
    next: "Care team after 60 min",
  },
  {
    from: 0,
    reading: "BP 164/112",
    level: "High",
    why: "Systolic 160 or over",
    alert: "Her clinician, now",
    next: "Care team after 5 min",
  },
] as const satisfies readonly {
  from: number;
  reading: string;
  level: Level;
  why: string;
  alert: string;
  next: string;
}[];

/**
 * One turn of the orbit, by stage: 1 the reading flies in, 2 the engine
 * scores it and the level flies out, 3 the alert flies out, 4 the
 * assessment card shows the level, 5 the alert card shows who is told.
 */
const STAGE_AT = [0, 1250, 1700, 2250, 2700];
const TURN = 5600;

type Pt = { x: number; y: number };
type Geo = { w: number; h: number; c: Pt; ins: Pt[]; outs: Pt[] };

/** An element's layout box inside `root`, ignoring any transform on the way. */
function boxIn(el: HTMLElement, root: HTMLElement) {
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** Where a reading leaves a card, or a result reaches one: the card's edge
 *  that faces the engine, beside it on wide screens, above or below on phones. */
function edge(
  card: HTMLElement,
  ring: HTMLElement,
  root: HTMLElement,
  out: boolean
): Pt {
  const b = boxIn(card, root);
  const r = boxIn(ring, root);
  const beside = out ? b.x >= r.x + r.w - 1 : b.x + b.w <= r.x + 1;
  if (beside) return { x: out ? b.x : b.x + b.w, y: b.y + b.h / 2 };
  return { x: b.x + b.w / 2, y: out ? b.y : b.y + b.h };
}

/** A pill that travels in a straight line, appearing and fading at its ends. */
function Flight({
  from,
  to,
  seconds,
  dark = false,
  children,
}: {
  from: Pt;
  to: Pt;
  seconds: number;
  dark?: boolean;
  children: React.ReactNode;
}) {
  const fade: Transition = {
    duration: seconds,
    times: [0, 0.15, 0.85, 1],
    ease: "linear",
  };
  const move: Transition = { duration: seconds, ease: [0.45, 0, 0.25, 1] };
  return (
    <motion.span
      className={s.flight}
      aria-hidden
      initial={{ x: from.x, y: from.y, opacity: 0, scale: 0.6 }}
      animate={{
        x: to.x,
        y: to.y,
        opacity: [0, 1, 1, 0],
        scale: [0.6, 1, 1, 0.6],
      }}
      transition={{ x: move, y: move, opacity: fade, scale: fade }}
    >
      <span className={dark ? `${s.pill} ${s.pillDark}` : s.pill}>
        {children}
      </span>
    </motion.span>
  );
}

/**
 * What goes in, the engine, what comes out. A reading flies from its source
 * into the logo at the centre, the rings around it keep turning, and the
 * level and the alert fly out to the two result cards, which light up as
 * they arrive. Three example readings take turns while the section is in
 * view; with reduced motion, one finished example stands still.
 */
function Orbit() {
  const root = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLLIElement | null)[]>([]);
  const seen = useInView(root, { amount: 0.3 });
  const still = useReducedMotion();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [turn, setTurn] = useState({ run: 0, ex: 1, stage: 0 });

  // Where the cards and the engine sit, measured again whenever they resize.
  useEffect(() => {
    const el = root.current;
    const core = ring.current;
    if (!el || !core) return;
    const measure = () => {
      const r = boxIn(core, el);
      const [i0, i1, o0, o1] = cards.current;
      if (!i0 || !i1 || !o0 || !o1) return;
      setGeo({
        w: el.offsetWidth,
        h: el.offsetHeight,
        c: { x: r.x + r.w / 2, y: r.y + r.h / 2 },
        ins: [edge(i0, core, el, false), edge(i1, core, el, false)],
        outs: [edge(o0, core, el, true), edge(o1, core, el, true)],
      });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    cards.current.forEach((c) => c && ro.observe(c));
    return () => ro.disconnect();
  }, []);

  // The turns run only while the section is on screen.
  useEffect(() => {
    if (!seen || still) return;
    const timers: number[] = [];
    let run = 0;
    const cycle = () => {
      timers.length = 0;
      const r = ++run;
      const ex = (r - 1) % EXAMPLES.length;
      STAGE_AT.forEach((ms, i) =>
        timers.push(
          window.setTimeout(() => setTurn({ run: r, ex, stage: i + 1 }), ms)
        )
      );
      timers.push(window.setTimeout(cycle, TURN));
    };
    timers.push(window.setTimeout(cycle, 900));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [seen, still]);

  const { run, ex, stage } = still ? { run: 0, ex: 1, stage: 5 } : turn;
  const e = EXAMPLES[ex];
  const level = <em className={LEVEL_CLASS[e.level]}>{e.level}</em>;
  const results = [
    stage >= 4 ? (
      <>
        {level} · {e.why}
      </>
    ) : null,
    stage >= 5 ? (
      <>
        <b>{e.alert}</b>
        <br />
        {e.next}
      </>
    ) : null,
  ];
  const lit = [
    stage >= 1 && e.from === 0,
    stage >= 1 && e.from === 1,
    stage >= 4,
    stage >= 5 && e.level !== "Low",
  ];

  const card = (
    {
      icon: Icon,
      title,
      body,
    }: (typeof INPUTS)[number] | (typeof OUTPUTS)[number],
    k: number
  ) => {
    const out = k > 1;
    return (
      <motion.li
        key={title}
        ref={(el) => {
          cards.current[k] = el;
        }}
        className={`${s.node} ${out ? s.out : s.in}`}
        data-on={lit[k] || undefined}
        data-rise=""
        initial={{ opacity: 0, transform: `translateX(${out ? 40 : -40}px)` }}
        whileInView={{ opacity: 1, ...arrive("translateX(0px)") }}
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        transition={{
          duration: 0.8,
          ease: EASE,
          delay: 0.1 + (k % 2) * 0.12 + (out ? 0.2 : 0),
        }}
      >
        <span className={s.nodeIcon}>
          <Icon size={20} aria-hidden />
        </span>
        <span className={s.nodeText}>
          <strong>{title}</strong>
          <span>{(out && results[k - 2]) || body}</span>
        </span>
      </motion.li>
    );
  };

  return (
    <div ref={root} className={s.orbitFlow}>
      {geo && (
        <svg
          className={s.wires}
          width={geo.w}
          height={geo.h}
          viewBox={`0 0 ${geo.w} ${geo.h}`}
          aria-hidden
        >
          {[...geo.ins, ...geo.outs].map((p, i) => (
            <line key={i} x1={p.x} y1={p.y} x2={geo.c.x} y2={geo.c.y} />
          ))}
        </svg>
      )}

      <ul className={s.side}>{INPUTS.map((n, i) => card(n, i))}</ul>

      <motion.div
        className={s.core}
        data-rise=""
        initial={{ opacity: 0, transform: "scale(0.85)" }}
        whileInView={{ opacity: 1, ...arrive("scale(1)") }}
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <div ref={ring} className={s.ring}>
          <span className={s.r1} aria-hidden />
          <span className={s.r2} aria-hidden />
          <span className={s.r3} aria-hidden />
          {stage >= 2 && !still && (
            <motion.span
              key={run}
              className={s.pulse}
              aria-hidden
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 2.4, opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          )}
          <LogoIcon labelled={false} className={s.chip} />
        </div>
        <strong className={s.coreName}>Risk engine</strong>
        <span className={s.readout}>
          {stage === 0 ? "Listening" : stage === 1 ? "Scoring…" : level}
        </span>
        <span className={s.coreNote}>Example readings, not a patient</span>
      </motion.div>

      <ul className={s.side}>{OUTPUTS.map((n, i) => card(n, i + 2))}</ul>

      {geo && !still && (
        <>
          {stage === 1 && (
            <Flight
              key={`in${run}`}
              from={geo.ins[e.from]}
              to={geo.c}
              seconds={1.25}
            >
              <HeartPulse size={15} aria-hidden />
              {e.reading}
            </Flight>
          )}
          {(stage === 2 || stage === 3) && (
            <Flight key={`lv${run}`} from={geo.c} to={geo.outs[0]} seconds={1}>
              {level}
            </Flight>
          )}
          {(stage === 3 || stage === 4) && (
            <Flight
              key={`al${run}`}
              from={geo.c}
              to={geo.outs[1]}
              seconds={1}
              dark
            >
              <Bell size={14} aria-hidden />
              {e.level === "Low" ? "Saved" : "Alert"}
            </Flight>
          )}
        </>
      )}
    </div>
  );
}

/** Systolic pressure on the scale, from 100 to 180 mmHg, as a share of its width. */
const at = (mmHg: number) => `${((mmHg - 100) / 80) * 100}%`;

/**
 * The ACOG lines on a scale. As the scale is scrolled through, a marker walks
 * from a calm reading to a severe one and the level under it changes.
 */
function Scale() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "end 0.3"],
  });
  const systolic = useTransform(scrollYProgress, [0, 1], [112, 174]);
  const left = useTransform(systolic, (v) => at(v));
  const shown = useTransform(systolic, (v) => Math.round(v));
  const [level, setLevel] = useState<Level>("Low");
  useMotionValueEvent(systolic, "change", (v) => {
    const next = levelOf(v);
    if (next !== level) setLevel(next);
  });

  return (
    <div ref={ref} className={s.scale}>
      <div className={s.scaleTop}>
        <div>
          <p className={s.scaleLabel}>Systolic blood pressure</p>
          <p className={s.reading}>
            <motion.span>{shown}</motion.span>
            <span className={s.unit}>mmHg</span>
          </p>
        </div>
        <span className={`${s.level} ${LEVEL_CLASS[level]}`} aria-live="polite">
          {level}
        </span>
      </div>
      <div className={s.track}>
        <span className={s.zoneLow} style={{ width: at(140) }} />
        <span
          className={s.zoneMedium}
          style={{ left: at(140), width: `calc(${at(160)} - ${at(140)})` }}
        />
        <span className={s.zoneHigh} style={{ left: at(160) }} />
        <motion.span className={s.marker} style={{ left }} aria-hidden />
      </div>
      <div className={s.ticks} aria-hidden>
        <span style={{ left: at(140) }}>140</span>
        <span style={{ left: at(160) }}>160</span>
      </div>
      <p className={s.scaleNote}>
        140/90 mmHg and above is Medium, 160/110 and above is High (ACOG
        Practice Bulletin 222). An illustration: the marker is not a patient.
      </p>
    </div>
  );
}

/**
 * The risk model (`#engine`, where "See how it works" leads): what goes in,
 * the two opinions every reading gets, and what comes out.
 */
export function Engine() {
  return (
    <section
      id="engine"
      className={`${ui.section} ${ui.white}`}
      aria-labelledby="engine-title"
    >
      <div className={ui.headCenter}>
        <Reveal>
          <p className={ui.eyebrow}>The risk model</p>
        </Reveal>
        <Heading
          id="engine-title"
          text="One engine behind [[every reading.]]"
        />
        <Reveal delay={0.1}>
          <p className={ui.lead}>
            Vitals come in from wherever a hospital already collects them. The
            same engine scores every one and decides what happens next.
          </p>
        </Reveal>
      </div>

      <Orbit />

      <div className={s.opinions}>
        <Reveal className={`${s.card} ${s.cardBlue}`}>
          <span className={s.cardIcon}>
            <BrainCircuit size={22} aria-hidden />
          </span>
          <p className={s.cardKicker}>Opinion one</p>
          <h3 className={ui.h3}>A machine-learning model</h3>
          <p className={s.cardBody}>
            An XGBoost classifier trained on nine maternal health measurements.
            It scored 88.4% accuracy on held-out test data. When it is unsure,
            the reading is flagged for a clinician, and that flag never lowers
            the level.
          </p>
          <span className={s.badge}>Decision support, not a diagnosis</span>
        </Reveal>

        <Reveal className={`${s.card} ${s.cardGrey}`} delay={0.08}>
          <span className={s.cardIcon}>
            <ScrollText size={22} aria-hidden />
          </span>
          <p className={s.cardKicker}>Opinion two</p>
          <h3 className={ui.h3}>A safety net of cited limits</h3>
          <p className={s.cardBody}>
            Each vital sign is checked against lines from named sources: ACOG
            Practice Bulletin 222 for blood pressure, the maternal early warning
            criteria for other vitals, and the WHO 2024 guideline for
            haemoglobin. A missing value is listed, never assumed normal.
          </p>
          <span className={s.badge}>
            Every assessment records the line it crossed
          </span>
        </Reveal>

        <Reveal className={s.scaleCard} delay={0.12}>
          <Scale />
        </Reveal>
      </div>

      <Reveal className={s.foot}>
        <p className={ui.small}>
          The model and the limits are cited but not yet reviewed by an
          obstetrician. That review is still to come.
        </p>
        <Link href="/preeclampsia-remote-bp-monitoring" className={ui.link}>
          How each reading is scored
          <ArrowUpRight size={18} aria-hidden />
        </Link>
      </Reveal>
    </section>
  );
}
