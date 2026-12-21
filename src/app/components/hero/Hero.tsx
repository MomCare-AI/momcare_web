"use client";

import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  Activity,
  Ambulance,
  ArrowUpRight,
  BellRing,
  CalendarCheck,
  HeartPulse,
  Languages,
  MessageCircleHeart,
  ShieldCheck,
  Thermometer,
  Watch,
} from "lucide-react";
import { scrollToSection } from "../nav/SiteNav";
import styles from "./Hero.module.css";

const MOTHER = {
  src: "/images/mother-navy.webp",
  width: 1120,
  height: 1792,
} as const;

/** What MomCare does for her, in the order it happens. Each links to its page. */
const STEPS = [
  {
    icon: Watch,
    title: "Her band takes readings",
    body: "One every five minutes while she wears it.",
    href: "/wearable-pregnancy-vitals-band",
  },
  {
    icon: Activity,
    title: "Every reading is graded",
    body: "Low, Medium or High, with the reason why.",
    href: "/remote-pregnancy-monitoring",
  },
  {
    icon: BellRing,
    title: "Alerts climb until answered",
    body: "High: the whole team after 5 minutes, the administrator after 15.",
    href: "/pregnancy-alert-escalation",
  },
] as const;

/** What the system covers, piled at her feet. */
const COVERS = [
  { icon: HeartPulse, label: "Heart rate" },
  { icon: Thermometer, label: "Temperature" },
  { icon: CalendarCheck, label: "WHO visits" },
  { icon: MessageCircleHeart, label: "EPDS" },
  { icon: Ambulance, label: "NGO ambulances" },
  { icon: Languages, label: "Urdu danger signs" },
] as const;

const BARS = [46, 58, 52, 66, 60, 72, 64, 78, 70, 62, 74, 68, 80, 66];

/**
 * The first screen. On the left the promise and what to do next; on the right
 * a mother as we see her on one half and as her clinician has to think of her
 * on the other, with her child inside.
 *
 * Entrances are plain CSS and wait for the opening screen (see the stylesheet),
 * so nothing has finished moving before it can be seen.
 */
export function Hero() {
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const sink = useTransform(scrollY, [0, 900], [0, still ? 0 : 60]);

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.words}>
        <h1 id="hero-title" className={styles.title}>
          {/* Search engines read the H1 to learn the page's topic, so it
              carries the topic as well as the promise. */}
          <span className="sr-only">Remote maternal health monitoring: </span>
          <span className={styles.line}>
            <span>Every heartbeat,</span>
          </span>{" "}
          <span className={styles.line}>
            <span>watched over.</span>
          </span>
        </h1>
        <p className={styles.lead}>
          A warning sign should never wait for the next visit.
        </p>
        <div className={styles.actions}>
          <Link href="/register" className={styles.primary}>
            Register your hospital
          </Link>
          <a
            href="#engine"
            className={styles.secondary}
            onClick={(e) => {
              e.preventDefault();
              scrollToSection("engine");
            }}
          >
            See how it works
          </a>
        </div>
        <p className={styles.trust}>
          <ShieldCheck size={18} aria-hidden />
          <span>
            <span>
              Built on WHO antenatal guidance, ACOG blood pressure limits and
              EPDS screening.
            </span>{" "}
            <span>For hospitals and NGOs, in any country.</span>
          </span>
        </p>
      </div>

      <div className={styles.stage}>
        <div className={styles.card} aria-hidden>
          <span className={styles.ripple} />
          <span className={styles.ripple} />
          <span className={styles.ripple} />
        </div>
        <div className={styles.figureClip}>
          <motion.div className={styles.figure} style={{ y: sink }}>
            {/* Her outline, until the light has passed over her. */}
            <span className={styles.outline} aria-hidden />
            <Image
              src={MOTHER.src}
              alt="A pregnant mother resting her hands on her belly, a health band on her wrist. One half shows her in a navy shirt and jeans; the other half shows the muscles under her skin and her baby curled head-down in the womb."
              width={MOTHER.width}
              height={MOTHER.height}
              preload
              fetchPriority="high"
              unoptimized
              className={styles.mother}
            />
            <span className={styles.light} aria-hidden />
            <span className={styles.pulse} aria-hidden />
          </motion.div>
        </div>

        <Link
          href="/preeclampsia-remote-bp-monitoring"
          className={styles.reading}
        >
          <span className={styles.readingTop}>
            Blood pressure
            <ArrowUpRight size={17} aria-hidden />
          </span>
          <span className={styles.readingValue}>
            118/76 <small>mmHg</small>
          </span>
          <span className={styles.bars} aria-hidden>
            {BARS.map((h, i) => (
              <i
                key={i}
                style={{ height: `${h}%`, "--i": i } as React.CSSProperties}
              />
            ))}
          </span>
          <span className={styles.readingFoot}>
            <b>Low risk</b> Example reading
          </span>
        </Link>

        <ul className={styles.covers} aria-label="MomCare also covers">
          {COVERS.map(({ icon: Icon, label }, i) => (
            <li key={label} style={{ "--i": i } as React.CSSProperties}>
              <Icon size={17} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>

      <ol className={styles.steps}>
        {STEPS.map(({ icon: Icon, title, body, href }) => (
          <li key={href}>
            <Link href={href}>
              <span className={styles.stepTop}>
                <span className={styles.stepIcon}>
                  <Icon size={21} aria-hidden />
                </span>
                <ArrowUpRight size={20} aria-hidden className={styles.arrow} />
              </span>
              <span className={styles.stepTitle}>{title}</span>
              <span className={styles.stepBody}>{body}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
