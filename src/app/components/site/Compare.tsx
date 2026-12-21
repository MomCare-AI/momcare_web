"use client";

import Image from "next/image";
import { CalendarClock, Check, HeartPulse, Minus } from "lucide-react";
import { motion } from "motion/react";
import { arrive, EASE, Heading, Reveal, VIEW } from "./motion";
import ui from "./site.module.css";
import s from "./Compare.module.css";

/** Each row: how it goes from visit to visit, and what MomCare does instead. */
const ROWS = [
  [
    "Periodic check-ups leave weeks of unmonitored blind spots",
    "Vitals between visits, from a wearable band or a staff-entered reading",
  ],
  [
    "Patient history split across paper charts and separate clinic records",
    "One patient timeline per pregnancy, kept to your hospital",
  ],
  [
    "Risk is judged by memory and instinct, not written-down limits",
    "Low, Medium or High, with the reasons shown, not a bare score",
  ],
  [
    "An abnormal reading has no clock forcing a response",
    "A timed escalation ladder: clinician, care team, then hospital admin",
  ],
  [
    "Escalation often relies on the patient noticing something is wrong",
    "Every reading scored at once by a risk model and a cited safety net",
  ],
  [
    "Nothing written down if a warning sign was missed",
    "An audit trail that is only ever added to: every step written down",
  ],
] as const;

export function Compare() {
  return (
    <section
      id="compare"
      className={`${ui.section} ${ui.white}`}
      aria-labelledby="compare-title"
    >
      <div className={s.layout}>
        <div className={s.head}>
          <Reveal>
            <p className={ui.eyebrow}>What changes</p>
          </Reveal>
          <Heading
            id="compare-title"
            text="From visit to visit, [[to every day.]]"
          />
          <Reveal delay={0.1}>
            <p className={ui.lead}>
              Antenatal care built around scheduled visits, next to care that
              keeps watching between them.
            </p>
          </Reveal>
          <Reveal delay={0.14} className={s.photo}>
            <Image
              src="/images/site/photo-garden.webp"
              alt="An expecting mother outdoors among green plants, smiling with her eyes closed"
              fill
              sizes="(max-width: 899px) 100vw, 36vw"
              className={s.photoImg}
            />
            <motion.span
              className={`${s.pin} ${s.pinOld}`}
              data-rise=""
              initial={{ opacity: 0, transform: "translateY(14px)" }}
              whileInView={{ opacity: 1, ...arrive("translateY(0px)") }}
              viewport={VIEW}
              transition={{ duration: 0.6, ease: EASE, delay: 0.4 }}
            >
              <CalendarClock size={18} aria-hidden />
              <span>
                <small>Next scheduled visit</small>
                <strong>In 26 days</strong>
              </span>
            </motion.span>
            <motion.span
              className={`${s.pin} ${s.pinNew}`}
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={VIEW}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 16,
                delay: 1,
              }}
            >
              <HeartPulse size={18} aria-hidden />
              <span>
                <small>With MomCare · example</small>
                <strong>Watched today, 4 min ago</strong>
              </span>
            </motion.span>
          </Reveal>
        </div>

        <div
          className={s.table}
          role="table"
          aria-label="Care from visit to visit, and with MomCare"
        >
          <div className={s.labels} role="row">
            <span role="columnheader" className={s.before}>
              Visit to visit
            </span>
            <span role="columnheader" className={s.after}>
              With MomCare
            </span>
          </div>
          {ROWS.map(([was, now], i) => (
            <motion.div
              key={was}
              role="row"
              className={s.row}
              initial="hidden"
              whileInView="show"
              viewport={VIEW}
            >
              <motion.span
                role="cell"
                className={s.was}
                data-rise=""
                variants={{
                  hidden: { opacity: 0, transform: "translateX(-24px)" },
                  show: {
                    opacity: 1,
                    ...arrive("translateX(0px)"),
                    transition: { duration: 0.8, ease: EASE, delay: i * 0.03 },
                  },
                }}
              >
                <Minus size={16} aria-hidden className={s.wasIcon} />
                {was}
              </motion.span>
              <motion.span
                role="cell"
                className={s.now}
                data-rise=""
                variants={{
                  hidden: { opacity: 0, transform: "translateX(24px)" },
                  show: {
                    opacity: 1,
                    ...arrive("translateX(0px)"),
                    transition: {
                      duration: 0.8,
                      ease: EASE,
                      delay: 0.12 + i * 0.03,
                    },
                  },
                }}
              >
                <Check size={16} aria-hidden className={s.nowIcon} />
                {now}
              </motion.span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
