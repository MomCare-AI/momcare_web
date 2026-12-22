"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import {
  Ambulance,
  Gauge,
  HandHeart,
  HeartPulse,
  Hospital,
  Siren,
  Stethoscope,
  Watch,
} from "lucide-react";

import { LogoWordmark } from "@/core/brand/Logo";
import { SLIM, TALL, WIDE, type Lifeline } from "./lifeline";
import {
  ARRIVE,
  INTRO,
  LifelineScene,
  LOOP,
  type SceneStation,
} from "./LifelineScene";
import { watchForm } from "./watchForm";
import styles from "./authStage.module.css";

const STATIONS: Record<"hospital" | "ngo", SceneStation[]> = {
  hospital: [
    { label: "Reading", Icon: HeartPulse, tone: "white" },
    { label: "Risk graded", Icon: Gauge, tone: "lime" },
    { label: "Nurse", Icon: HandHeart, tone: "white" },
    { label: "Doctor", Icon: Stethoscope, tone: "ink" },
  ],
  ngo: [
    { label: "Band", Icon: Watch, tone: "white" },
    { label: "Emergency", Icon: Siren, tone: "lime" },
    { label: "Ambulance", Icon: Ambulance, tone: "white" },
    { label: "Hospital", Icon: Hospital, tone: "ink" },
  ],
};

const DRAWINGS: ["wide" | "tall" | "slim", Lifeline][] = [
  ["wide", WIDE],
  ["tall", TALL],
  ["slim", SLIM],
];

interface Props {
  theme?: "hospital" | "ngo";
  /** Two lines of about 22 letters fill the space above the drawing. */
  headline: [string, string];
  /** Sign-up: its steps take the place of the stations. */
  steps?: SceneStation[];
  /** 0-based; past the last one, the line is complete. */
  step?: number;
  /** Everything on the white card: the form, its portal switch, its footer. */
  children: React.ReactNode;
}

/**
 * The page behind sign-in, sign-up and account recovery. The mother and child
 * from the logo stand on a line that runs through the people who look after
 * them and into the form; they watch whichever box is being filled in.
 */
export function AuthStage({
  theme = "hospital",
  headline,
  steps,
  step,
  children,
}: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLElement>(null);
  const still = !!useReducedMotion();
  const signUp = !!steps;

  useEffect(() => {
    if (!stage.current || !card.current) return;
    return watchForm(stage.current, card.current, still);
  }, [still]);

  // The "o" arrives at the button, unless someone is busy typing.
  useEffect(() => {
    if (signUp || still) return;
    const beat = () => {
      const box = card.current;
      if (!box || document.hidden || box.querySelector("input:focus")) return;
      box
        .querySelector("form:not([inert] *) button[type=submit]:enabled")
        ?.animate?.(
          [1, 1.03, 1.008, 1.02, 1].map((k) => ({ transform: `scale(${k})` })),
          { duration: 800, easing: "ease-out" }
        );
    };
    let every: ReturnType<typeof setInterval>;
    const first = setTimeout(() => {
      beat();
      every = setInterval(beat, LOOP);
    }, INTRO + ARRIVE);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [signUp, still, theme]);

  const stations = steps ?? STATIONS[theme];

  return (
    <div
      ref={stage}
      className={styles.stage}
      data-theme={theme}
      data-tall={signUp ? "" : undefined}
    >
      <div className={styles.art}>
        <Link href="/" className={styles.logo} aria-label="MomCare home">
          <LogoWordmark tone="onBlue" labelled={false} />
        </Link>
        <p key={theme} className={styles.headline}>
          {headline.map((line, l) => (
            <span key={line} className={styles.headlineLine}>
              {line.split(" ").map((word, w) => (
                <Fragment key={w}>
                  <span className={styles.mask}>
                    <span
                      className={styles.word}
                      style={
                        {
                          "--i": w + (l ? headline[0].split(" ").length : 0),
                        } as CSSProperties
                      }
                    >
                      {word}
                    </span>
                  </span>{" "}
                </Fragment>
              ))}
            </span>
          ))}
        </p>
        {steps && (
          <ol className="sr-only" aria-label="Application steps">
            {steps.map(({ label }, i) => (
              <li key={label} aria-current={i === step ? "step" : undefined}>
                {label}
              </li>
            ))}
          </ol>
        )}
        {/* One of the three shows, whichever fits the window's shape. */}
        {DRAWINGS.map(([shape, line]) => (
          <div key={shape} className={styles[shape]}>
            <LifelineScene
              line={line}
              stations={stations}
              step={signUp ? step : undefined}
            />
          </div>
        ))}
      </div>

      <section ref={card} className={styles.card}>
        {children}
      </section>
    </div>
  );
}
