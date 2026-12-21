"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef, type ReactNode } from "react";
import {
  Activity,
  Ambulance,
  BellRing,
  Brain,
  CalendarCheck,
  Cpu,
  Languages,
  ScrollText,
  ShieldCheck,
  Users,
  Watch,
} from "lucide-react";
import ui from "./site.module.css";
import s from "./Statement.module.css";

type Token =
  | { w: string; key?: boolean; mark?: boolean }
  | { pill: "watch" | "hands" | "bell" | "mother" };

/** The one-sentence summary that used to sit above the mother film. */
const LINE: Token[] = [
  { w: "MomCare" },
  { w: "connects" },
  { pill: "watch" },
  { w: "wearable", key: true },
  { w: "vitals,", key: true },
  { w: "a" },
  { w: "documented" },
  { w: "clinical" },
  { pill: "hands" },
  { w: "risk", key: true },
  { w: "engine", key: true },
  { w: "and" },
  { w: "a" },
  { w: "timed" },
  { pill: "bell" },
  { w: "escalation", key: true },
  { w: "ladder,", key: true },
  { w: "so" },
  { w: "a" },
  { w: "warning" },
  { w: "sign" },
  { w: "never", mark: true },
  { w: "waits", mark: true },
  { pill: "mother" },
  { w: "for" },
  { w: "the" },
  { w: "next" },
  { w: "scheduled" },
  { w: "visit." },
];

// Cropped 2:1 to the pill's own shape, so each subject fills it.
const PILL_IMAGE = {
  watch: "/images/site/pill-watch.webp",
  hands: "/images/site/pill-doctor.webp",
  mother: "/images/site/pill-mother.webp",
} as const;

function Word({
  w,
  lit,
  mark,
  progress,
  range,
}: {
  w: string;
  lit: string;
  mark?: boolean;
  progress: MotionValue<number>;
  range: [number, number];
}) {
  const color = useTransform(progress, range, ["#c9ced7", lit]);
  // A lime highlighter that sweeps under the word as it is reached.
  const sweep = useTransform(progress, range, [0, 1]);
  if (!mark) return <motion.span style={{ color }}>{w} </motion.span>;
  return (
    <>
      <motion.span className={s.mark} style={{ color }}>
        <motion.span
          className={s.markBar}
          style={{ scaleX: sweep }}
          aria-hidden
        />
        {w}
      </motion.span>{" "}
    </>
  );
}

function Pill({
  kind,
  progress,
  range,
}: {
  kind: "watch" | "hands" | "bell" | "mother";
  progress: MotionValue<number>;
  range: [number, number];
}) {
  // Always in place, so the line never has a hole in it; it wakes as the
  // sentence reaches it.
  const scale = useTransform(progress, range, [0.82, 1]);
  const rotate = useTransform(progress, range, [-10, 0]);
  const filter = useTransform(progress, range, [
    "grayscale(1)",
    "grayscale(0)",
  ]);
  const opacity = useTransform(progress, range, [0.45, 1]);
  return (
    <>
      <motion.span
        className={`${s.pill} ${kind === "bell" ? s.bell : ""}`}
        style={{ scale, rotate, filter, opacity }}
        aria-hidden
      >
        {kind === "bell" ? (
          // The box swings, not the icon: browsers redraw an animated SVG on
          // every frame, and that alone kept a third of the page's time busy.
          <span className={s.ring}>
            <BellRing />
          </span>
        ) : (
          // A decorative thumbnail; the sentence carries the meaning.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={PILL_IMAGE[kind]} alt="" loading="lazy" />
        )}
      </motion.span>{" "}
    </>
  );
}

const BUILT_ON = [
  { icon: CalendarCheck, text: "WHO 8-contact schedule" },
  { icon: Activity, text: "ACOG blood pressure limits" },
  { icon: Cpu, text: "XGBoost risk model" },
  { icon: Brain, text: "EPDS and PHQ-9 screening" },
  { icon: Languages, text: "Danger signs in English and Urdu" },
  { icon: BellRing, text: "Timed escalation ladder" },
  { icon: ShieldCheck, text: "Records walled per hospital" },
  { icon: ScrollText, text: "An audit trail of every step" },
  { icon: Ambulance, text: "NGO emergency transport" },
  { icon: Watch, text: "A vitals band on her wrist" },
];

/** A photo or a card that floats beside the sentence, drifting as it scrolls. */
function Float({
  progress,
  from,
  to,
  className,
  delay,
  children,
}: {
  progress: MotionValue<number>;
  from: number;
  to: number;
  className: string;
  delay: number;
  children: ReactNode;
}) {
  const y = useTransform(progress, [0, 1], [from, to]);
  return (
    <motion.div className={`${s.float} ${className}`} style={{ y }}>
      <motion.div
        className={s.bob}
        initial={{ opacity: 0, scale: 0.7 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ type: "spring", stiffness: 200, damping: 18, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/**
 * Under the first screen: what MomCare is, in one sentence that lights up as
 * it is read, then a moving strip of what it is built on.
 */
export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.9", "end 0.55"],
  });
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: drift } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });
  const n = LINE.length;
  return (
    <section
      className={`${ui.section} ${ui.white} ${s.statement}`}
      aria-label="What MomCare is"
    >
      <div ref={stageRef} className={s.stage}>
        {/* Example readings around the sentence; decoration only. */}
        <div className={s.floats} aria-hidden>
          <Float
            progress={drift}
            from={90}
            to={-90}
            className={s.tl}
            delay={0.1}
          >
            <span className={s.photo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/site/photo-smile.webp" alt="" loading="lazy" />
            </span>
            <span className={`${s.tag} ${s.tagLow}`}>
              <small>118/76 mmHg</small>
              <strong>
                <em>Low</em> risk
              </strong>
            </span>
          </Float>
          <Float
            progress={drift}
            from={170}
            to={-40}
            className={s.bl}
            delay={0.3}
          >
            <span className={s.card}>
              <span className={s.cardIcon}>
                <CalendarCheck size={20} />
              </span>
              <span className={s.cardText}>
                <small>Week 32 · WHO schedule</small>
                <strong>Contact 6 of 8</strong>
              </span>
            </span>
          </Float>
          <Float
            progress={drift}
            from={60}
            to={-120}
            className={s.tr}
            delay={0.2}
          >
            <span className={`${s.photo} ${s.photoWide}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/site/photo-nurse.webp" alt="" loading="lazy" />
            </span>
            <span className={s.tag}>
              <small>Care team</small>
              <strong>
                <i className={s.live} /> On call now
              </strong>
            </span>
          </Float>
          <Float
            progress={drift}
            from={190}
            to={-30}
            className={s.br}
            delay={0.4}
          >
            <span className={`${s.card} ${s.cardBlue}`}>
              <span className={s.cardIcon}>
                <Users size={20} />
              </span>
              <span className={s.cardText}>
                <small>Danger signs</small>
                <strong>English · اردو</strong>
              </span>
            </span>
          </Float>
        </div>

        <p className={`${ui.eyebrow} ${s.eyebrow}`}>
          Remote maternal health monitoring
        </p>
        <p ref={ref} className={s.say}>
          {LINE.map((t, i) => {
            const range: [number, number] = still
              ? [0, 0.0001]
              : [i / n, (i + 1) / n];
            return "pill" in t ? (
              <Pill
                key={i}
                kind={t.pill}
                progress={scrollYProgress}
                range={range}
              />
            ) : (
              <Word
                key={i}
                w={t.w}
                lit={t.key ? "#0358ff" : "#040a0a"}
                mark={t.mark}
                progress={scrollYProgress}
                range={range}
              />
            );
          })}
        </p>
      </div>

      <div className={s.strip} aria-label="What MomCare is built on">
        {[BUILT_ON.slice(0, 5), BUILT_ON.slice(5)].map((line, r) => (
          // Two lines that drift in opposite directions.
          <div key={r} className={`${s.track} ${r ? s.back : ""}`}>
            {[0, 1, 2].map((copy) => (
              <ul key={copy} className={s.row} aria-hidden={copy > 0}>
                {line.map(({ icon: Icon, text }) => (
                  <li key={text}>
                    <span className={s.icon}>
                      <Icon size={18} aria-hidden />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
