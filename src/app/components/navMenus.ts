/** The homepage nav's dropdowns: every learn page, one click from the top of
 *  the homepage (the page with the most authority). `learnLinks.test.ts`
 *  fails for an item that does not lead to a real page. */
export type NavItem = { href: string; title: string; hint: string };

export const PLATFORM_MENU: NavItem[] = [
  {
    href: "/remote-pregnancy-monitoring",
    title: "Remote pregnancy monitoring",
    hint: "The whole platform in one page",
  },
  {
    href: "/pregnancy-alert-escalation",
    title: "Alert escalation",
    hint: "Clinician, team, then admin until answered",
  },
  {
    href: "/wearable-pregnancy-vitals-band",
    title: "Wearable vitals band",
    hint: "Five-minute readings from the band",
  },
  {
    href: "/preeclampsia-remote-bp-monitoring",
    title: "Preeclampsia BP monitoring",
    hint: "Model plus a cited safety net",
  },
  {
    href: "/who-8-contact-anc-schedule",
    title: "WHO antenatal schedule",
    hint: "Eight contacts, due and overdue",
  },
  {
    href: "/epds-screening-software",
    title: "EPDS screening",
    hint: "Perinatal depression, EPDS and PHQ-9",
  },
  {
    href: "/maternal-health-software-pakistan",
    title: "For hospitals in Pakistan",
    hint: "Urdu danger signs, NGO ambulances",
  },
];

export const RESOURCES_MENU: NavItem[] = [
  { href: "/faq", title: "Questions & answers", hint: "Ten common questions" },
  {
    href: "/glossary",
    title: "Maternal health glossary",
    hint: "Plain definitions with sources",
  },
];
