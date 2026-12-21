import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowUpRight,
  BellRing,
  Building2,
  Check,
  HeartPulse,
  Siren,
  Soup,
  Stethoscope,
  Users,
  Watch,
} from "lucide-react";
import { LogoIcon } from "@/core/brand/Logo";
import v from "./visuals.module.css";

/*
 * The hero picture of each learn page. Every figure on these cards is an
 * example, says so, and follows the rule its page states: the ACOG lines, the
 * escalation waits, the WHO weeks, the EPDS and PHQ-9 cut-offs. No patient,
 * no hospital, no result is invented as if it were real.
 */

const d = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;
const n = (i: number) => ({ "--n": i }) as CSSProperties;

function Panel({
  children,
  tone = "grey",
  photo,
  tag,
}: {
  children: ReactNode;
  tone?: "grey" | "blue";
  photo?: string;
  tag?: string;
}) {
  return (
    <div
      className={`${v.panel} ${tone === "blue" ? v.blue : ""} ${photo ? v.shade : ""}`}
    >
      {photo && (
        <Image
          src={photo}
          alt=""
          fill
          sizes="(max-width: 999px) 100vw, 48vw"
          className={v.photo}
          priority
        />
      )}
      {tone === "grey" && !photo && <span className={v.rings} aria-hidden />}
      {tag && <span className={v.tag}>{tag}</span>}
      {children}
    </div>
  );
}

function Level({ of }: { of: "Low" | "Medium" | "High" }) {
  const tone = { Low: v.low, Medium: v.medium, High: v.high }[of];
  return <span className={`${v.level} ${tone}`}>{of}</span>;
}

/** An alert climbing the ladder: the rungs light one after another. */
function Escalation() {
  return (
    <Panel tag="Example alert">
      <div className={v.stack}>
        <div className={`${v.card} ${v.dark} ${v.alert}`} style={d(0.3)}>
          <span className={v.icon}>
            <BellRing size={18} aria-hidden />
          </span>
          <span>
            <p className={v.strong}>
              <Level of="High" /> · Blood pressure 164/112
            </p>
            <p className={v.small}>Unanswered · climbing</p>
          </span>
          <span className={v.clock}>05:00</span>
        </div>
        <ol className={`${v.card} ${v.rungs}`} style={d(0.45)}>
          {[
            [Stethoscope, "At once", "Her assigned clinician"],
            [Users, "After 5 min", "The care team"],
            [Building2, "After 15 min", "The hospital administrator"],
          ].map(([Icon, when, who], i) => {
            const I = Icon as typeof Users;
            return (
              <li key={who as string} style={n(i)}>
                <span className={v.rung}>
                  <I size={18} aria-hidden />
                </span>
                <span>
                  <small>{when as string}</small>
                  <strong>{who as string}</strong>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </Panel>
  );
}

/** The band: per-second values become one five-minute reading. */
function Band() {
  // 30 marks for 300 seconds; 16 usable (160 seconds), enough for a reading.
  const usable = new Set([
    0, 1, 2, 4, 5, 6, 9, 10, 12, 13, 17, 18, 21, 24, 25, 28,
  ]);
  return (
    <Panel photo="/images/site/photo-wearable.webp" tag="Example reading">
      <div className={v.card} style={{ ...d(0.35), left: "6%", top: "7%" }}>
        <div className={v.row}>
          <span className={`${v.icon} ${v.limeIcon}`}>
            <HeartPulse size={18} aria-hidden />
          </span>
          <span>
            <p className={v.small}>Heart rate</p>
            <p className={v.big}>
              84<small>bpm</small>
            </p>
          </span>
          <span className={v.live} aria-hidden />
        </div>
      </div>
      <div
        className={v.card}
        style={{ ...d(0.55), left: "6%", right: "6%", bottom: "6%" }}
      >
        <div className={v.row}>
          <span className={v.icon}>
            <Watch size={18} aria-hidden />
          </span>
          <span>
            <p className={v.strong}>One five-minute window</p>
            <p className={v.small}>Each mark is ten seconds of the band</p>
          </span>
        </div>
        <div className={v.ticks} aria-hidden>
          {Array.from({ length: 30 }, (_, t) => (
            <i
              key={t}
              data-ok={usable.has(t) || undefined}
              style={{ "--t": t } as CSSProperties}
            />
          ))}
        </div>
        <p className={v.small}>
          160 of 300 seconds usable, at least 150 needed. The reading is their
          median.
        </p>
      </div>
    </Panel>
  );
}

/** Two opinions on one reading; the higher one wins. */
function Pressure() {
  return (
    <Panel tag="Example reading">
      <div className={v.stack}>
        <div className={v.card} style={d(0.3)}>
          <p className={v.small}>Blood pressure</p>
          <p className={v.big}>
            164/112<small>mmHg</small>
          </p>
          <div className={v.scale} aria-hidden>
            <span />
            <span />
            <span />
            <b style={{ left: "50%" }}>140</b>
            <b style={{ left: "75%" }}>160</b>
            <i className={v.marker} />
          </div>
        </div>
        <ul className={`${v.card} ${v.opinions}`} style={d(0.45)}>
          <li>
            <span>Machine-learning model</span>
            <Level of="Medium" />
          </li>
          <li>
            <span>Safety net, 160/110 or above</span>
            <Level of="High" />
          </li>
        </ul>
        <div className={`${v.card} ${v.dark}`} style={d(0.6)}>
          <div className={v.row} style={{ justifyContent: "space-between" }}>
            <span>
              <p className={v.small}>Final level</p>
              <p className={v.strong}>The higher of the two</p>
            </span>
            <Level of="High" />
          </div>
        </div>
      </div>
    </Panel>
  );
}

/** The eight WHO contacts, five done and the sixth due. */
function Contacts() {
  const weeks = [12, 20, 26, 30, 34, 36, 38, 40];
  return (
    <Panel photo="/images/site/photo-garden.webp" tag="Example schedule">
      <div
        className={v.card}
        style={{ ...d(0.35), left: "5%", right: "5%", bottom: "6%" }}
      >
        <div className={v.row} style={{ justifyContent: "space-between" }}>
          <span>
            <p className={v.small}>WHO antenatal contacts</p>
            <p className={v.strong}>Week 36 · contact 6 of 8 due</p>
          </span>
          <span className={v.live} aria-hidden />
        </div>
        <ol className={v.timeline}>
          {weeks.map((w, i) => (
            <li
              key={w}
              style={n(i)}
              className={i < 5 ? v.done : i === 5 ? v.due : undefined}
            >
              <span className={v.node}>
                {i < 5 ? <Check size={14} aria-hidden /> : i + 1}
              </span>
              <span>{w}w</span>
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}

/** A screening total against its cut-off, and the self-harm rule. */
function Screening() {
  return (
    <Panel tag="Example screening">
      <div className={v.stack}>
        <div className={v.card} style={d(0.3)}>
          <div className={v.row} style={{ justifyContent: "space-between" }}>
            <span>
              <p className={v.small}>EPDS total</p>
              <p className={v.big}>
                14<small>of 30</small>
              </p>
            </span>
            <span className={v.small}>13 or more: follow-up list</span>
          </div>
          <div className={v.gauge} aria-hidden>
            <i />
            <b />
            <small>13</small>
          </div>
        </div>
        <div className={v.card} style={d(0.45)}>
          <p className={v.small}>PHQ-9</p>
          <p className={v.strong}>10 or more puts her on the same list</p>
        </div>
        <div className={`${v.card} ${v.dark}`} style={d(0.6)}>
          <div className={v.row}>
            <span className={v.icon}>
              <BellRing size={18} aria-hidden />
            </span>
            <span>
              <p className={v.strong}>Self-harm answer above zero</p>
              <p className={v.small}>
                <Level of="High" /> alert to her care team, at once
              </p>
            </span>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/** Danger signs in Urdu, the food log, and SOS to an NGO. */
function Pakistan() {
  return (
    <Panel tone="blue">
      <div className={v.stack}>
        <div className={v.card} style={d(0.3)}>
          <div className={v.row} style={{ justifyContent: "space-between" }}>
            <p className={v.small}>Danger signs, from WHO&rsquo;s PCPNC</p>
            <span className={v.toggle} aria-hidden>
              <span>English</span>
              <span lang="ur">اردو</span>
            </span>
          </div>
          <p className={v.urdu} lang="ur" dir="rtl">
            خطرے کی علامات
          </p>
        </div>
        <div className={v.card} style={d(0.45)}>
          <div className={v.row}>
            <span className={`${v.icon} ${v.limeIcon}`}>
              <Soup size={18} aria-hidden />
            </span>
            <span>
              <p className={v.strong}>Food log: daal, roti, saag</p>
              <p className={v.small}>
                About 100 South Asian dishes, in Urdu and roman-Urdu
              </p>
            </span>
          </div>
        </div>
        <div className={`${v.card} ${v.dark}`} style={d(0.6)}>
          <div className={v.row}>
            <span className={v.icon}>
              <Siren size={18} aria-hidden />
            </span>
            <span>
              <p className={v.strong}>SOS goes to every verified NGO</p>
              <p className={v.small}>
                in her district; the first to accept takes it
              </p>
            </span>
          </div>
        </div>
      </div>
    </Panel>
  );
}

/** The whole platform: a reading, the schedule, an answered alert. */
function Platform() {
  return (
    <Panel photo="/images/site/photo-tablet.webp" tag="Example screens">
      <div className={v.card} style={{ ...d(0.35), left: "5%", top: "8%" }}>
        <p className={v.small}>Blood pressure</p>
        <p className={v.big}>
          118/76<small>mmHg</small>
        </p>
        <Level of="Low" />
      </div>
      <div className={v.card} style={{ ...d(0.5), right: "5%", top: "34%" }}>
        <p className={v.small}>Week 32</p>
        <p className={v.strong}>WHO contact 5 of 8</p>
      </div>
      <div
        className={`${v.card} ${v.dark}`}
        style={{ ...d(0.65), left: "5%", bottom: "7%" }}
      >
        <div className={v.row}>
          <span className={v.icon}>
            <BellRing size={18} aria-hidden />
          </span>
          <span>
            <p className={v.strong}>Medium alert answered</p>
            <p className={v.small}>by her clinician, before it climbed</p>
          </span>
        </div>
      </div>
    </Panel>
  );
}

const TOPIC_VISUALS: Record<string, () => ReactNode> = {
  "pregnancy-alert-escalation": Escalation,
  "wearable-pregnancy-vitals-band": Band,
  "preeclampsia-remote-bp-monitoring": Pressure,
  "who-8-contact-anc-schedule": Contacts,
  "epds-screening-software": Screening,
  "maternal-health-software-pakistan": Pakistan,
  "remote-pregnancy-monitoring": Platform,
};

export function TopicVisual({ slug }: { slug: string }) {
  const Visual = TOPIC_VISUALS[slug] ?? Platform;
  return <Visual />;
}

/**
 * The engine's rings around a centre, with up to three real links floating
 * on them: the hero of a question, a glossary term and the two hubs.
 */
export function OrbitVisual({
  center,
  links,
}: {
  center?: string;
  links: { path: string; anchor: string }[];
}) {
  return (
    <Panel tone="blue">
      <div className={v.orbit} aria-hidden>
        <span className={v.o1} />
        <span className={v.o2} />
      </div>
      <span className={v.core} aria-hidden>
        {center ?? <LogoIcon labelled={false} />}
      </span>
      {links.length > 0 && (
        <ul className={v.links}>
          {links.slice(0, 3).map((l, i) => (
            <li key={l.path} style={n(i)}>
              <Link href={l.path}>
                {l.anchor}
                <ArrowUpRight size={16} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
