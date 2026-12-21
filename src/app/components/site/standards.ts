import {
  Brain,
  CalendarCheck,
  HeartPulse,
  Languages,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

/**
 * What MomCare is built on, each with where it comes from. Every line is
 * something the backend actually does; nothing here is a certification or a
 * client. `learnLinks.test.ts` fails for a link that leads nowhere.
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
