import {
  Activity,
  BellRing,
  BookOpen,
  CalendarCheck,
  CircleHelp,
  HeartHandshake,
  HeartPulse,
  Hospital,
  MapPin,
  MessageCircleHeart,
  Watch,
  type LucideIcon,
} from "lucide-react";

/** The homepage nav's dropdowns: every learn page, one click from the top of
 *  the homepage (the page with the most authority). `learnLinks.test.ts`
 *  fails for an item that does not lead to a real page. */
export type NavItem = {
  href: string;
  title: string;
  hint: string;
  icon: LucideIcon;
};

export const PLATFORM_MENU: NavItem[] = [
  {
    href: "/remote-pregnancy-monitoring",
    title: "Remote pregnancy monitoring",
    hint: "The whole platform in one page",
    icon: HeartPulse,
  },
  {
    href: "/pregnancy-alert-escalation",
    title: "Alert escalation",
    hint: "Clinician, team, then admin until answered",
    icon: BellRing,
  },
  {
    href: "/wearable-pregnancy-vitals-band",
    title: "Wearable vitals band",
    hint: "Five-minute readings from the band",
    icon: Watch,
  },
  {
    href: "/preeclampsia-remote-bp-monitoring",
    title: "Preeclampsia BP monitoring",
    hint: "Model plus a cited safety net",
    icon: Activity,
  },
  {
    href: "/who-8-contact-anc-schedule",
    title: "WHO antenatal schedule",
    hint: "Eight contacts, due and overdue",
    icon: CalendarCheck,
  },
  {
    href: "/epds-screening-software",
    title: "EPDS screening",
    hint: "Perinatal depression, EPDS and PHQ-9",
    icon: MessageCircleHeart,
  },
  {
    href: "/maternal-health-software-pakistan",
    title: "For hospitals in Pakistan",
    hint: "Urdu danger signs, NGO ambulances",
    icon: MapPin,
  },
];

export const RESOURCES_MENU: NavItem[] = [
  {
    href: "/faq",
    title: "Questions & answers",
    hint: "Ten common questions",
    icon: CircleHelp,
  },
  {
    href: "/glossary",
    title: "Maternal health glossary",
    hint: "Plain definitions with sources",
    icon: BookOpen,
  },
];

export const REGISTER_MENU: NavItem[] = [
  {
    href: "/register",
    title: "Hospital",
    hint: "Register your hospital",
    icon: Hospital,
  },
  {
    href: "/register/ngo",
    title: "NGO",
    hint: "Apply for NGO access",
    icon: HeartHandshake,
  },
];
