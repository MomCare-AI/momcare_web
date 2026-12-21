"use client";

import Image from "next/image";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, BellRing, Check, HeartPulse } from "lucide-react";
import { Heading, Reveal } from "./motion";
import { scrollToSection } from "../nav/SiteNav";
import ui from "./site.module.css";
import s from "./About.module.css";

/** A small card that springs onto a photo once the photo is on screen. */
function Chip({
  children,
  className,
  delay = 0.25,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={`${s.chip} ${className ?? ""}`}
      initial={{ opacity: 0, scale: 0.6, y: 18 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ type: "spring", stiffness: 240, damping: 18, delay }}
    >
      {children}
    </motion.div>
  );
}

const BEATS = [84, 86, 85, 83, 84, 87];

/** The band's heart rate, ticking while it is on screen. An example value. */
function HeartChip() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { margin: "0px 0px -15% 0px" });
  const still = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!seen || still) return;
    const t = window.setInterval(
      () => setI((n) => (n + 1) % BEATS.length),
      1400
    );
    return () => window.clearInterval(t);
  }, [seen, still]);
  return (
    <div ref={ref}>
      <Chip className={s.chipTop}>
        <span className={s.beat} aria-hidden>
          <HeartPulse size={18} />
        </span>
        <span className={s.chipText}>
          <small>Heart rate · live</small>
          <strong>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={i}
                className={s.tick}
                initial={{ y: "70%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: "-70%", opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                {BEATS[i]}
              </motion.span>
            </AnimatePresence>{" "}
            bpm
          </strong>
        </span>
      </Chip>
    </div>
  );
}

/** An alert that is answered a moment after it appears. An example. */
function AnswerChip() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -20% 0px" });
  const still = useReducedMotion();
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    if (!seen) return;
    const t = window.setTimeout(() => setAnswered(true), still ? 0 : 2200);
    return () => window.clearTimeout(t);
  }, [seen, still]);
  return (
    <div ref={ref}>
      <Chip className={`${s.chipTop} ${s.chipWide}`}>
        <AnimatePresence mode="wait" initial={false}>
          {answered ? (
            <motion.span
              key="answered"
              className={s.chipRow}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <span className={`${s.beat} ${s.ok}`} aria-hidden>
                <Check size={18} />
              </span>
              <span className={s.chipText}>
                <small>Escalation stopped</small>
                <strong>Answered in 3:41</strong>
              </span>
            </motion.span>
          ) : (
            <motion.span
              key="ringing"
              className={s.chipRow}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <span className={`${s.beat} ${s.alarm}`} aria-hidden>
                <BellRing size={18} />
              </span>
              <span className={s.chipText}>
                <small>High · blood pressure</small>
                <strong>Sent to her clinician</strong>
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </Chip>
    </div>
  );
}

/** What MomCare does, told three ways, each over a photograph. */
const PILLARS = [
  {
    image: "/images/site/photo-wearable.webp",
    alt: "A woman checking the reading on the band at her wrist",
    position: "50% 50%",
    tone: s.blue,
    label: "Continuous",
    title: "Vitals from wearables",
    body: "Blood pressure, heart rate and temperature reach the record between visits, not only at the next scheduled appointment.",
    chips: (
      <>
        <HeartChip />
        <Chip className={s.chipBottom} delay={0.45}>
          <span className={s.bars} aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className={s.chipText}>
            <small>Band synced</small>
            <strong>Next window in 5 min</strong>
          </span>
        </Chip>
      </>
    ),
  },
  {
    image: "/images/site/photo-tablet.webp",
    alt: "Two clinicians reading a patient's results together on a tablet",
    position: "60% 40%",
    tone: s.lime,
    label: "Graded",
    title: "Risk on every reading",
    body: "A risk model and a safety net of published obstetric limits score each reading Low, Medium or High, and say why, so a clinician knows how worried to be, not just that something crossed a line.",
    chips: (
      <Chip className={`${s.chipTop} ${s.chipWide}`}>
        <span className={s.chipText}>
          <small>Blood pressure 142/91 mmHg</small>
          <strong className={s.level}>
            <em className={s.medium}>Medium</em> Systolic over 140
          </strong>
        </span>
      </Chip>
    ),
  },
  {
    image: "/images/site/photo-phone.webp",
    alt: "A doctor at her desk taking a phone call",
    position: "30% 40%",
    tone: s.ink,
    label: "Escalating",
    title: "Until someone answers",
    body: "An unanswered alert climbs on a timed ladder, from her clinician to the care team to the hospital admin, so a high-risk reading is never one missed notification from going unseen.",
    chips: <AnswerChip />,
  },
];

function Pillar({ p, i }: { p: (typeof PILLARS)[number]; i: number }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  // The photo drifts a little slower than the page, like a window.
  const y = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);
  return (
    <Reveal as="article" className={s.card} delay={i * 0.04}>
      <figure ref={ref} className={s.media}>
        <motion.div className={s.mediaIn} style={{ y }}>
          <Image
            src={p.image}
            alt={p.alt}
            fill
            sizes="(max-width: 900px) 100vw, 50vw"
            className={s.img}
            style={{ objectPosition: p.position }}
          />
        </motion.div>
        <span className={`${s.tag} ${p.tone}`}>{p.label}</span>
        {p.chips}
        <span className={s.example}>Example reading</span>
      </figure>
      <div className={s.copy}>
        <span className={s.num}>0{i + 1}</span>
        <div>
          <h4 className={ui.h3}>{p.title}</h4>
          <p className={s.body}>{p.body}</p>
        </div>
      </div>
    </Reveal>
  );
}

/**
 * About MomCare (the menu's "About"): the problem and the answer on the left,
 * held in place while the three things MomCare does pass on the right.
 */
export function About() {
  return (
    <section
      id="about"
      className={`${ui.section} ${ui.white}`}
      aria-labelledby="about-title"
    >
      <div className={s.grid}>
        <div className={s.side}>
          <div className={s.sticky}>
            <Reveal>
              <p className={ui.eyebrow}>About MomCare</p>
            </Reveal>
            <Heading
              id="about-title"
              text="Risk monitoring [[between visits.]]"
            />
            <Reveal delay={0.1}>
              <p className={ui.lead}>
                Between scheduled visits, a warning sign has no way to reach
                anyone. MomCare closes that gap: a wearable or a staff-entered
                reading is scored the moment it arrives, by a risk model and a
                safety net of published obstetric limits, and an alert keeps
                climbing, from her clinician to the hospital admin, until
                someone actually answers.
              </p>
            </Reveal>
            <Reveal delay={0.18} className={s.stat}>
              <strong>5 min</strong>
              <span>
                A reading from the band
                <br />
                every five minutes worn
              </span>
            </Reveal>
            <Reveal delay={0.24}>
              <a
                href="#engine"
                className={ui.link}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("engine");
                }}
              >
                See how a reading is scored
                <ArrowUpRight size={18} aria-hidden />
              </a>
            </Reveal>
          </div>
        </div>

        <div className={s.list}>
          <Reveal>
            <p className={s.listHead}>
              <span>How MomCare watches</span>
              <span className={s.listTitle}>One pipeline, three jobs.</span>
            </p>
          </Reveal>
          {PILLARS.map((p, i) => (
            <Pillar key={p.label} p={p} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
