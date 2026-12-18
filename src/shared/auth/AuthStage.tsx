"use client";

import Image from "next/image";
import Link from "next/link";
import { Activity, HeartPulse, ShieldCheck } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";

import styles from "./authStage.module.css";

export interface AuthPillar {
  k: string;
  v: string;
}

interface Props {
  /** Blue for hospitals, teal for NGOs. Changing it recolours the panel in place. */
  theme?: "hospital" | "ngo";
  /** The small word above the headline. */
  eyebrow?: string;
  headline: React.ReactNode;
  /** One calm sentence under the headline. */
  body?: React.ReactNode;
  pillars?: AuthPillar[];
  /** Extra content under the copy on the brand panel (the sign-up step list). */
  aside?: React.ReactNode;
  /** A fixed-height card whose form side manages its own scrolling (sign-up). */
  tall?: boolean;
  /** Everything on the white side: the form, its portal switch, its footer. */
  children: React.ReactNode;
}

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * The sign-in and account-recovery stage: a floating card whose left side is
 * a living brand panel (gradient that drifts, glass orbs that float and lean
 * toward the pointer, a heartbeat line that draws itself) and whose right
 * side is the form. All of the motion is decoration: it is hidden from
 * assistive technology and stops for anyone who asked their device for
 * less motion.
 */
export function AuthStage({
  theme = "hospital",
  eyebrow = "Welcome",
  headline,
  body,
  pillars,
  aside,
  tall = false,
  children,
}: Props) {
  const reduce = useReducedMotion();

  // Pointer position across the whole stage, -1 … 1, eased by a spring so the
  // orbs drift toward it instead of snapping.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 60, damping: 18, mass: 0.6 });
  const bigX = useTransform(sx, (v) => v * -26);
  const bigY = useTransform(sy, (v) => v * -20);
  const midX = useTransform(sx, (v) => v * 38);
  const midY = useTransform(sy, (v) => v * 30);
  const smallX = useTransform(sx, (v) => v * -54);
  const smallY = useTransform(sy, (v) => v * -42);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set(((e.clientX - box.left) / box.width - 0.5) * 2);
    py.set(((e.clientY - box.top) / box.height - 0.5) * 2);
  };

  return (
    <div
      className={styles.stage}
      data-theme={theme}
      data-tall={tall ? "" : undefined}
      onPointerMove={onPointerMove}
    >
      {/* The page behind the card: soft colour that slowly breathes. */}
      <div className={styles.aurora} aria-hidden>
        <span className={styles.blobA} />
        <span className={styles.blobB} />
        <span className={styles.blobC} />
      </div>

      <motion.div
        className={styles.card}
        initial={reduce ? false : { opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        {/* ── Left: the brand panel ── */}
        <aside className={styles.brand}>
          <div className={styles.brandLayers} aria-hidden>
            <span className={`${styles.layer} ${styles.layerHospital}`} />
            <span className={`${styles.layer} ${styles.layerNgo}`} />
            <span className={styles.grain} />
          </div>

          {/* Orbs: the outer element is moved by the pointer, the inner one
              floats on its own CSS loop, so the two never fight over the
              same transform. */}
          <div className={styles.orbs} aria-hidden>
            <motion.div
              className={styles.orbBig}
              style={reduce ? undefined : { x: bigX, y: bigY }}
            >
              <span />
            </motion.div>
            <motion.div
              className={styles.orbMid}
              style={reduce ? undefined : { x: midX, y: midY }}
            >
              <span />
            </motion.div>
            <motion.div
              className={styles.orbSmall}
              style={reduce ? undefined : { x: smallX, y: smallY }}
            >
              <span />
            </motion.div>

            <span className={`${styles.chip} ${styles.chipA}`}>
              <HeartPulse size={18} strokeWidth={2} />
            </span>
            <span className={`${styles.chip} ${styles.chipB}`}>
              <Activity size={18} strokeWidth={2} />
            </span>
            <span className={`${styles.chip} ${styles.chipC}`}>
              <ShieldCheck size={18} strokeWidth={2} />
            </span>
          </div>

          {/* A heartbeat that draws itself, forever. */}
          <svg
            className={styles.ecg}
            viewBox="0 0 400 60"
            preserveAspectRatio="none"
            aria-hidden
          >
            <path
              className={styles.ecgGhost}
              d="M0 30 H110 L128 30 L142 8 L160 52 L176 14 L190 30 H400"
            />
            <path
              className={styles.ecgLine}
              d="M0 30 H110 L128 30 L142 8 L160 52 L176 14 L190 30 H400"
              pathLength={1}
            />
          </svg>

          <div className={styles.brandContent}>
            <Link href="/" className={styles.logo} aria-label="MomCare home">
              <Image
                src="/avatars/logo.png"
                alt="MomCare"
                width={256}
                height={171}
                priority
              />
            </Link>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={theme}
                className={styles.copy}
                initial={
                  reduce ? false : { opacity: 0, y: 18, filter: "blur(6px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduce
                    ? undefined
                    : { opacity: 0, y: -12, filter: "blur(4px)" }
                }
                transition={{ duration: 0.45, ease: EASE }}
              >
                <span className={styles.eyebrow}>{eyebrow}</span>
                <h2 className={styles.headline}>{headline}</h2>
                {body && <p className={styles.body}>{body}</p>}
                {aside}
                {pillars && pillars.length > 0 && (
                  <div className={styles.pillars}>
                    {pillars.map((item, i) => (
                      <motion.div
                        key={item.k}
                        className={styles.pillar}
                        initial={reduce ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.25 + i * 0.09,
                          duration: 0.5,
                          ease: EASE,
                        }}
                      >
                        <span className={styles.pillarKey}>{item.k}</span>
                        <span className={styles.pillarValue}>{item.v}</span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>

        {/* One more sphere poking out of the card's bottom-right corner. */}
        <motion.div
          className={styles.cornerOrb}
          style={reduce ? undefined : { x: bigX, y: bigY }}
          aria-hidden
        >
          <span />
        </motion.div>

        {/* ── Right: the form ── */}
        <section className={styles.formSide}>{children}</section>
      </motion.div>
    </div>
  );
}
