"use client";

import Image from "next/image";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Quote } from "lucide-react";
import { Heading, Reveal } from "./motion";
import { useMedia } from "./useWide";
import { SAMPLE, VOICES, type Voice } from "./voicesData";
import ui from "./site.module.css";
import s from "./Voices.module.css";

/** Where each ball sits around the photo, in % of the circle's box. */
const SPOTS = [
  { x: 30, y: 14, size: 1 },
  { x: 11, y: 36, size: 0.82 },
  { x: 13, y: 63, size: 0.92 },
  { x: 30, y: 86, size: 0.8 },
  { x: 70, y: 14, size: 0.86 },
  { x: 89, y: 37, size: 1 },
  { x: 87, y: 64, size: 0.8 },
  { x: 70, y: 86, size: 0.94 },
];
const TONES = [
  s.tBlue,
  s.tLime,
  s.tInk,
  s.tGreen,
  s.tLime,
  s.tBlue,
  s.tGreen,
  s.tInk,
];

function Card({
  v,
  tone,
  side,
}: {
  v: Voice;
  tone: string;
  side: "left" | "right" | "one";
}) {
  return (
    <motion.figure
      className={`${s.box} ${s[side]}`}
      initial={{
        opacity: 0,
        x: side === "left" ? 30 : side === "right" ? -30 : 0,
        y: 12,
        scale: 0.96,
      }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 220, damping: 24 }}
    >
      <Quote className={s.mark} size={30} aria-hidden />
      <blockquote className={s.quote}>{v.quote}</blockquote>
      <figcaption className={s.by}>
        <span className={`${s.mini} ${tone}`}>{v.initials}</span>
        <span>
          <strong>{v.name}</strong>
          <small>
            {v.role} · {v.place}
          </small>
        </span>
      </figcaption>
    </motion.figure>
  );
}

/**
 * Testimonials (`#voices`): balls around a mother's photo pop in on scroll.
 * One ball on each side is open at a time, its words in a box on that side;
 * they move on by themselves, or a click picks one.
 */
export function Voices() {
  const wide = useMedia("(min-width: 900px)");
  const stageRef = useRef<HTMLDivElement>(null);
  const seen = useInView(stageRef, { margin: "0px 0px -20% 0px" });
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(4);
  const [one, setOne] = useState(0);
  // After a click, the next two automatic turns are skipped.
  const skip = useRef(0);

  // Move on every few seconds while it is on screen, unless just clicked.
  useEffect(() => {
    if (!seen) return;
    const t = window.setInterval(() => {
      if (skip.current > 0) {
        skip.current -= 1;
        return;
      }
      setLeft((n) => (n + 1) % 4);
      setRight((n) => 4 + ((n - 3) % 4));
      setOne((n) => (n + 1) % VOICES.length);
    }, 5200);
    return () => window.clearInterval(t);
  }, [seen]);

  const pick = (i: number) => {
    skip.current = 2;
    setOne(i);
    if (i < 4) setLeft(i);
    else setRight(i);
  };
  const isOpen = (i: number) => (wide ? i === left || i === right : i === one);

  return (
    <section
      id="voices"
      className={`${ui.section} ${ui.white} ${s.voices}`}
      aria-labelledby="voices-title"
    >
      <div className={ui.headCenter}>
        <Reveal>
          <p className={ui.eyebrow}>In their words</p>
        </Reveal>
        <Heading id="voices-title" text="Felt on the ward, [[and at home.]]" />
      </div>

      <div ref={stageRef} className={s.stage}>
        {wide && (
          <div className={s.side} aria-live="polite">
            <motion.div
              className={s.slot}
              initial={false}
              animate={{ top: `${Math.min(Math.max(SPOTS[left].y, 30), 70)}%` }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            >
              <AnimatePresence mode="wait">
                <Card
                  key={left}
                  v={VOICES[left]}
                  tone={TONES[left]}
                  side="left"
                />
              </AnimatePresence>
            </motion.div>
          </div>
        )}

        <div className={s.circle}>
          <motion.div
            className={s.center}
            initial={{ scale: 0.7, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, margin: "0px 0px -15% 0px" }}
            transition={{ type: "spring", stiffness: 160, damping: 20 }}
          >
            <span className={s.pulse} aria-hidden />
            <span className={s.pulse} aria-hidden />
            <span className={s.photo}>
              <Image
                src="/images/site/photo-mother-round.webp"
                alt="A smiling expecting mother"
                fill
                sizes="(max-width: 900px) 50vw, 22vw"
              />
            </span>
          </motion.div>

          {VOICES.map((v, i) => (
            <motion.button
              key={v.initials}
              type="button"
              className={`${s.ball} ${TONES[i]}`}
              data-open={isOpen(i) ? "" : undefined}
              style={{
                left: `${SPOTS[i].x}%`,
                top: `${SPOTS[i].y}%`,
                ["--s" as string]: SPOTS[i].size,
                ["--d" as string]: `${-i * 0.9}s`,
              }}
              initial={{ scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, margin: "0px 0px -10% 0px" }}
              transition={{
                type: "spring",
                stiffness: 260,
                damping: 14,
                delay: 0.25 + i * 0.09,
              }}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => pick(i)}
              aria-pressed={isOpen(i)}
              aria-label={`Read what ${v.name}, ${v.role}, says`}
            >
              <span className={s.ballIn}>{v.initials}</span>
            </motion.button>
          ))}
        </div>

        {wide ? (
          <div className={s.side} aria-live="polite">
            <motion.div
              className={s.slot}
              initial={false}
              animate={{
                top: `${Math.min(Math.max(SPOTS[right].y, 30), 70)}%`,
              }}
              transition={{ type: "spring", stiffness: 120, damping: 20 }}
            >
              <AnimatePresence mode="wait">
                <Card
                  key={right}
                  v={VOICES[right]}
                  tone={TONES[right]}
                  side="right"
                />
              </AnimatePresence>
            </motion.div>
          </div>
        ) : (
          <div className={s.under} aria-live="polite">
            <AnimatePresence mode="wait">
              <Card key={one} v={VOICES[one]} tone={TONES[one]} side="one" />
            </AnimatePresence>
          </div>
        )}
      </div>

      <Reveal className={s.foot}>
        {SAMPLE && <span>Sample stories for the staging site.</span>}
        <a href="mailto:support@momcare.solutions" className={ui.link}>
          Running a pilot? Tell us how it went
          <ArrowUpRight size={18} aria-hidden />
        </a>
      </Reveal>
    </section>
  );
}
