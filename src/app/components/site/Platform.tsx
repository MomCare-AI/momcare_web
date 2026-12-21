"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowUpRight,
  Check,
  Hospital,
  Smartphone,
  HeartHandshake,
} from "lucide-react";
import { Heading, Reveal } from "./motion";
import { useMedia } from "./useWide";
import { AppScreens, HospitalScreen, NgoScreen } from "./Screens";
import ui from "./site.module.css";
import s from "./Platform.module.css";

type Panel = {
  key: string;
  tone: string;
  icon: typeof Hospital;
  kicker: string;
  title: string;
  body: string;
  points: string[];
  note?: string;
  action: ReactNode;
  visual: ReactNode;
};

const PANELS: Panel[] = [
  {
    key: "hospital",
    tone: s.blue,
    icon: Hospital,
    kicker: "For hospitals",
    title: "Every patient, every reading, every alert.",
    body: "One portal for the whole care team, grouped into eight places so the next piece of work is always one click away.",
    points: [
      "Patients and a quick lookup that finds anyone at once",
      "Alerts, tasks and handovers, symptom and lab reports, appointments",
      "Transfers, referrals and emergency transport",
      "Bands, and calibration checks against a cuff",
      "Reports, insights and governance for the administrator",
    ],
    action: (
      <div className={ui.actions}>
        <Link href="/register" className={`${ui.btn} ${ui.light}`}>
          Register your hospital
        </Link>
        <Link href="/login" className={`${ui.btn} ${ui.outlineLight}`}>
          Log in
        </Link>
      </div>
    ),
    visual: <HospitalScreen />,
  },
  {
    key: "ngo",
    tone: s.lime,
    icon: HeartHandshake,
    kicker: "For NGOs",
    title: "Bands, ambulances and cases, not patient records.",
    body: "NGOs lend bands to mothers and run ambulances for the serious cases. Their portal is built around that work.",
    points: [
      "Band programmes: stock, lending and applications",
      "Emergencies: accept, dispatch, hand over at the hospital",
      "Fleet, crew and the duty rota",
      "Camps, community visits, supplies and reports",
    ],
    note: "An NGO never sees vitals, risk scores or notes. Her location is shared only while an emergency case is open.",
    action: (
      <div className={ui.actions}>
        <Link href="/register/ngo" className={`${ui.btn} ${s.inkBtn}`}>
          Apply as an NGO
        </Link>
      </div>
    ),
    visual: <NgoScreen />,
  },
  {
    key: "app",
    tone: s.ink,
    icon: Smartphone,
    kicker: "For mothers",
    title: "Her vitals, in her own pocket.",
    body: "A companion app for the mother herself, tied to the care team that watches her.",
    points: [
      "Her own readings, synced from the band",
      "Nutrition and exercise guidance for her trimester",
      "Danger signs in Urdu and English, and an SOS button",
      "Her care team is alerted the moment she reports one",
    ],
    action: (
      <div className={s.soon} aria-label="Coming soon to Google Play">
        <Smartphone size={22} aria-hidden />
        <span>
          <small>Coming soon to</small>
          Google Play
        </span>
      </div>
    ),
    visual: <AppScreens />,
  },
];

function Card({
  panel,
  i,
  progress,
  pinned,
}: {
  panel: Panel;
  i: number;
  progress: MotionValue<number>;
  pinned: boolean;
}) {
  const n = PANELS.length;
  // Each panel shrinks a little as the ones after it slide over it.
  const scale = useTransform(
    progress,
    [i / n, 1],
    [1, 1 - (n - 1 - i) * 0.045]
  );
  const dim = useTransform(
    progress,
    [i / n, (i + 1) / n],
    [0, (n - 1 - i) * 0.18]
  );
  const Icon = panel.icon;
  const ref = useRef<HTMLElement>(null);
  // A panel taller than the window pins with its bottom in view, not its
  // top, so its button is never stuck below the screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !pinned) return;
    const observer = new ResizeObserver(() =>
      el.style.setProperty("--h", `${el.offsetHeight}px`)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pinned]);
  return (
    <motion.article
      ref={ref}
      className={`${s.panel} ${panel.tone}`}
      style={
        pinned
          ? {
              scale,
              top: `min(calc(var(--stick) + ${i * 18}px), calc(100svh - var(--h, 0px) - 20px))`,
            }
          : undefined
      }
      aria-labelledby={`panel-${panel.key}`}
    >
      {pinned ? (
        <motion.span className={s.shade} style={{ opacity: dim }} aria-hidden />
      ) : null}
      <div className={s.copy}>
        <p className={s.kicker}>
          <Icon size={18} aria-hidden />
          {panel.kicker}
        </p>
        <h3 id={`panel-${panel.key}`} className={s.title}>
          {panel.title}
        </h3>
        <p className={s.body}>{panel.body}</p>
        <ul className={s.points}>
          {panel.points.map((p) => (
            <li key={p}>
              <Check size={16} aria-hidden />
              {p}
            </li>
          ))}
        </ul>
        {panel.note ? <p className={s.note}>{panel.note}</p> : null}
        {panel.action}
      </div>
      <div className={s.visual}>{panel.visual}</div>
    </motion.article>
  );
}

/**
 * The platform (`#platform`): the hospital portal, the NGO portal and the
 * mother's app, each with a drawn example screen. On wide screens the panels
 * stack on top of each other as the page scrolls.
 */
export function Platform() {
  const stackRef = useRef<HTMLDivElement>(null);
  // Must match the CSS that makes the panels sticky (Platform.module.css).
  const pinned = useMedia("(min-width: 1024px) and (min-height: 700px)");
  const { scrollYProgress } = useScroll({
    target: stackRef,
    offset: ["start start", "end end"],
  });

  return (
    <section
      id="platform"
      className={`${ui.section} ${ui.grey}`}
      aria-labelledby="platform-title"
    >
      <div className={s.head}>
        <div>
          <Reveal>
            <p className={ui.eyebrow}>The platform</p>
          </Reveal>
          <Heading
            id="platform-title"
            text="Three doors, [[one line of care.]]"
          />
        </div>
        <Reveal delay={0.1}>
          <p className={ui.lead}>
            Hospitals watch and answer. NGOs bring bands and ambulances. The
            mother sees her own readings. Each sees only what its work needs.
          </p>
          <Link
            href="/remote-pregnancy-monitoring"
            className={`${ui.link} ${s.headLink}`}
          >
            The whole platform in one page
            <ArrowUpRight size={18} aria-hidden />
          </Link>
        </Reveal>
      </div>

      <div ref={stackRef} className={s.stack}>
        {PANELS.map((panel, i) => (
          <Card
            key={panel.key}
            panel={panel}
            i={i}
            progress={scrollYProgress}
            pinned={pinned}
          />
        ))}
      </div>
    </section>
  );
}
