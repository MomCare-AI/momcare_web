"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, Mail } from "lucide-react";
import { Heading, Reveal } from "./motion";
import { SiteFooter } from "./SiteFooter";
import ui from "./site.module.css";
import s from "./Closing.module.css";

const SUPPORT_EMAIL = "support@momcare.solutions";

/** What a hospital does after "Register": the onboarding, in three steps. */
const STEPS = [
  "Register the hospital",
  "Add branches and staff",
  "Enrol a mother and her band",
];

const TEAM = [
  { src: "/team/Zaka.png", name: "Zaka Ullah Waheed" },
  { src: "/team/Ahmed.png", name: "Ahmed Nawaz" },
  { src: "/team/Saleha.png", name: "Saleha Aftab Satti" },
];

/**
 * The page's one closing call to action (`#cta`, the menu's "Contact") and
 * the footer. Every link here leads somewhere real.
 */
export function Closing() {
  return (
    <>
      <section
        id="cta"
        className={`${ui.section} ${ui.white} ${s.wrap}`}
        aria-labelledby="cta-title"
      >
        <div className={s.card}>
          <span className={s.ring} aria-hidden />
          <span className={s.ring} aria-hidden />
          <div className={s.copy}>
            <Reveal>
              <p className={s.kicker}>Get started</p>
            </Reveal>
            <Heading
              id="cta-title"
              className={s.title}
              text="Bring MomCare [[to your hospital.]]"
            />
            <Reveal delay={0.1}>
              <p className={s.body}>
                Register your hospital to set up branches, staff and patients.
                NGOs that run ambulances or community health work can apply too.
                Questions first? Email us and the people building it will reply.
              </p>
            </Reveal>
            <Reveal delay={0.16} className={ui.actions}>
              <Link href="/register" className={`${ui.btn} ${ui.light}`}>
                Register your hospital
              </Link>
              <Link
                href="/register/ngo"
                className={`${ui.btn} ${ui.outlineLight}`}
              >
                Apply as an NGO
              </Link>
            </Reveal>
          </div>
          <div className={s.side}>
            <Reveal className={s.photo} delay={0.1}>
              <Image
                src="/images/site/photo-consult.webp"
                alt="A doctor talking with an expecting mother in a clinic"
                fill
                sizes="(max-width: 1023px) 90vw, 34vw"
                className={s.photoImg}
              />
              <motion.ol
                className={s.steps}
                initial="off"
                whileInView="on"
                viewport={{ once: true, margin: "0px 0px -15% 0px" }}
                variants={{
                  on: {
                    transition: { staggerChildren: 0.55, delayChildren: 0.5 },
                  },
                }}
                aria-label="Getting started"
              >
                {STEPS.map((step) => (
                  <motion.li
                    key={step}
                    variants={{
                      off: { opacity: 0.45 },
                      on: { opacity: 1, transition: { duration: 0.3 } },
                    }}
                  >
                    <motion.span
                      className={s.tick}
                      variants={{
                        off: {
                          scale: 0.4,
                          backgroundColor: "rgba(4,10,10,0.08)",
                        },
                        on: {
                          scale: 1,
                          backgroundColor: "#BCF74F",
                          transition: {
                            type: "spring",
                            stiffness: 380,
                            damping: 16,
                          },
                        },
                      }}
                      aria-hidden
                    >
                      <Check size={14} strokeWidth={3} />
                    </motion.span>
                    {step}
                  </motion.li>
                ))}
              </motion.ol>
            </Reveal>
            <Reveal delay={0.2} className={s.mail}>
              <span className={s.faces} aria-hidden>
                {TEAM.map((p) => (
                  <Image
                    key={p.name}
                    src={p.src}
                    alt=""
                    width={56}
                    height={56}
                    className={s.face}
                  />
                ))}
              </span>
              <span className={s.mailText}>Write to the team</span>
              <a href={`mailto:${SUPPORT_EMAIL}`} className={s.mailLink}>
                <Mail size={18} aria-hidden />
                {SUPPORT_EMAIL}
              </a>
            </Reveal>
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}
