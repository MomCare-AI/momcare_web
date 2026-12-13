import Link from "next/link";
import {
  CalendarCheck,
  HeartPulse,
  Brain,
  Languages,
  ShieldCheck,
  ScrollText,
} from "lucide-react";

/**
 * What MomCare is built on, each with where it comes from. Replaces the two
 * scrolling badge marquees: a medical buyer reads a calm list of sources, not
 * motion. Every line is something the backend actually does; nothing here is
 * a certification or a client.
 */
export const STANDARDS = [
  {
    icon: CalendarCheck,
    title: "WHO 8-contact antenatal schedule",
    source: "WHO ANC recommendations, 2016",
    href: "/who-8-contact-anc-schedule",
  },
  {
    icon: HeartPulse,
    title: "Blood pressure limits for preeclampsia",
    source: "ACOG Practice Bulletin 222",
    href: "/preeclampsia-remote-bp-monitoring",
  },
  {
    icon: Brain,
    title: "EPDS and PHQ-9 mood screening",
    source: "Validated screening instruments",
    href: "/epds-screening-software",
  },
  {
    icon: Languages,
    title: "Danger signs in Urdu and English",
    source: "WHO pregnancy and childbirth care guide",
    href: "/maternal-health-software-pakistan",
  },
  {
    icon: ShieldCheck,
    title: "Every hospital walled off",
    source: "Checked in the code and again by the database",
    href: "/faq/how-is-patient-data-kept-separate-between-hospitals",
  },
  {
    icon: ScrollText,
    title: "Every escalation step written down",
    source: "An audit trail that is only ever added to",
    href: "/pregnancy-alert-escalation",
  },
];

export function StandardsStrip() {
  return (
    <section className="lp-standards" aria-labelledby="lp-standards-title">
      <div className="lp-standards-inner">
        <div className="lp-standards-head">
          <p className="lp-eyebrow">Built on published guidance</p>
          <h2 id="lp-standards-title" className="lp-standards-title">
            Sources you can check, not claims you have to trust
          </h2>
          <p className="lp-standards-note">
            Every clinical rule names its source. None of it has been reviewed
            by an obstetrician yet, and we say so.
          </p>
        </div>
        <ul className="lp-standards-grid">
          {STANDARDS.map(({ icon: Icon, title, source, href }) => (
            <li key={title}>
              <Link href={href} className="lp-standard">
                <span className="lp-standard-icon" aria-hidden>
                  <Icon size={20} strokeWidth={1.9} />
                </span>
                <span>
                  <span className="lp-standard-title">{title}</span>
                  <span className="lp-standard-source">{source}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
