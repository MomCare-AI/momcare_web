"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  ArrowUpRight,
  BellRing,
  Building2,
  RotateCcw,
  Stethoscope,
  Users,
} from "lucide-react";
import { Heading, Reveal } from "./motion";
import ui from "./site.module.css";
import s from "./Ladder.module.css";

const RUNGS = [
  {
    at: 0,
    icon: Stethoscope,
    who: "Her assigned clinician",
    say: "Sent to her clinician",
  },
  { at: 5, icon: Users, who: "The care team", say: "Sent to the care team" },
  {
    at: 15,
    icon: Building2,
    who: "The hospital administrator",
    say: "Sent to the administrator",
  },
] as const;

const clock = (minutes: number) => {
  const whole = Math.floor(minutes);
  const sec = Math.floor((minutes - whole) * 60);
  return `${String(whole).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

/**
 * The ladder itself. Its fifteen minutes run in eight seconds once the board
 * is on screen; the page never holds still for it.
 */
function Climb() {
  const boardRef = useRef<HTMLDivElement>(null);
  const seen = useInView(boardRef, { once: true, amount: 0.45 });
  const still = useReducedMotion();
  const minutes = useMotionValue(0);
  const fill = useTransform(minutes, [0, 15], [0, 1]);
  const time = useTransform(minutes, clock);
  const [reached, setReached] = useState(0);
  const [done, setDone] = useState(false);
  useMotionValueEvent(minutes, "change", (m) => {
    const n = m >= 15 ? 2 : m >= 5 ? 1 : 0;
    if (n !== reached) setReached(n);
  });

  const run = useCallback(() => {
    minutes.set(0);
    return animate(minutes, 15, {
      duration: still ? 0 : 8,
      ease: "linear",
      onComplete: () => setDone(true),
    });
  }, [minutes, still]);

  useEffect(() => {
    if (!seen) return;
    const playing = run();
    return () => playing.stop();
  }, [seen, run]);

  const again = () => {
    setDone(false);
    run();
  };

  return (
    <div className={s.tall}>
      <div className={s.pin}>
        <div className={s.words}>
          <Reveal>
            <p className={ui.eyebrow}>Escalation</p>
          </Reveal>
          <Heading
            id="ladder-title"
            text="An alert climbs [[until someone answers.]]"
          />
          <Reveal delay={0.1}>
            <p className={ui.lead}>
              An abnormal reading reaches her clinician first. If nobody answers
              in time, it climbs on a clock, not on someone remembering.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <table className={s.times}>
              <caption>Who is told, and when</caption>
              <thead>
                <tr>
                  <th scope="col">Risk</th>
                  <th scope="col">Care team</th>
                  <th scope="col">Administrator</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    <span className={s.high}>High</span>
                  </th>
                  <td>5 min</td>
                  <td>15 min</td>
                </tr>
                <tr>
                  <th scope="row">
                    <span className={s.medium}>Medium</span>
                  </th>
                  <td>60 min</td>
                  <td>180 min</td>
                </tr>
              </tbody>
            </table>
          </Reveal>
          <Reveal delay={0.2}>
            <Link href="/pregnancy-alert-escalation" className={ui.link}>
              How escalation works
              <ArrowUpRight size={18} aria-hidden />
            </Link>
          </Reveal>
        </div>

        <div ref={boardRef} className={s.board}>
          <div className={s.alert}>
            <span className={s.alertIcon}>
              <BellRing size={20} aria-hidden />
            </span>
            <div>
              <p className={s.alertTop}>
                <span className={s.high}>High</span> Blood pressure 164/112 mmHg
              </p>
              <p className={s.alertSay} aria-live="polite">
                Unanswered · {RUNGS[reached].say}
              </p>
            </div>
            <motion.span className={s.clock}>{time}</motion.span>
          </div>

          <ol className={s.rungs}>
            <span className={s.rail} aria-hidden>
              <motion.span style={{ scaleY: fill }} />
            </span>
            {RUNGS.map(({ at, icon: Icon, who }, i) => (
              <li
                key={who}
                className={s.rung}
                data-on={i <= reached ? "" : undefined}
              >
                <span className={s.rungDot}>
                  <Icon size={20} aria-hidden />
                </span>
                <span className={s.rungAt}>
                  {at === 0 ? "At once" : `After ${at} min`}
                </span>
                <span className={s.rungWho}>{who}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            className={s.replay}
            onClick={again}
            disabled={!done}
          >
            <RotateCcw size={16} aria-hidden />
            Run the clock again
          </button>

          <p className={s.boardNote}>
            Example alert. A scheduled job checks every minute, and every step
            is written to an audit trail that is only ever added to.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Ladder() {
  return (
    <section
      id="ladder"
      className={`${ui.section} ${ui.grey} ${s.ladder}`}
      aria-labelledby="ladder-title"
    >
      <Climb />
    </section>
  );
}
