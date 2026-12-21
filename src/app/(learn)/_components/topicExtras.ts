/**
 * What each topic page adds to its text: a band of key numbers, a line set
 * over a photo half-way down, and which photo. Every number and every line is
 * taken from that page's own copy in `_content/topics.ts` (the line word for
 * word), so the picture never says more than the page does.
 */
export type Fact = { value: string; label: string };
export type TopicExtra = {
  facts: Fact[];
  photo: string;
  line: string;
  /** Words of the summary to run a lime highlighter under (word for word). */
  mark: string;
  /** The two small photos set inside the summary's sentence. */
  pills: [string, string];
  /** The photo in the page's hero picture, if it has one. */
  heroPhoto?: string;
};

const WATCH = "/images/site/pill-watch.webp";
const DOCTOR = "/images/site/pill-doctor.webp";
const MOTHER = "/images/site/pill-mother.webp";

/** For pages that are not topics (a question, a term): the same pills. */
export const DEFAULT_PILLS: [string, string] = [DOCTOR, MOTHER];

const PHOTOS = [
  "consult",
  "nurse",
  "smile",
  "tablet",
  "phone",
  "wearable",
  "garden",
].map((name) => `/images/site/photo-${name}.webp`);

/**
 * The photos a page sets beside its statement and its sections: never one it
 * already shows, each once, starting at a place set by the page so two pages
 * do not open with the same picture.
 */
export function photosFor(seed: string, avoid: string[]): string[] {
  const start =
    [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) %
    PHOTOS.length;
  // The band's own picture comes last, for the pages with the most sections.
  return [
    ...PHOTOS.map((_, i) => PHOTOS[(start + i) % PHOTOS.length]),
    "/images/pulsara-h1-poster.webp",
  ].filter((p) => !avoid.includes(p));
}

export const TOPIC_EXTRAS: Record<string, TopicExtra> = {
  "pregnancy-alert-escalation": {
    facts: [
      {
        value: "5 min",
        label: "until a High alert reaches the whole care team",
      },
      { value: "15 min", label: "until it reaches the hospital administrator" },
      {
        value: "60 · 180",
        label: "minutes, the same two steps for a Medium alert",
      },
      { value: "48 h", label: "of watch after a clinician resolves an alert" },
    ],
    photo: "/images/site/photo-nurse.webp",
    line: "Only a clinician can acknowledge or resolve an alert.",
    mark: "a High alert reaches the whole clinical team after 5 minutes",
    pills: [DOCTOR, MOTHER],
  },
  "wearable-pregnancy-vitals-band": {
    facts: [
      { value: "300 → 1", label: "seconds in a window become one reading" },
      { value: "150 s", label: "usable seconds needed, or no reading at all" },
      { value: "20%", label: "battery, below which a notice opens for her" },
      { value: "4 h", label: "without data before her care team is told" },
    ],
    photo: "/images/site/photo-phone.webp",
    heroPhoto: "/images/site/photo-wearable.webp",
    line: "A loose strap cannot produce a reassuring number.",
    mark: "becomes one reading",
    pills: [WATCH, MOTHER],
  },
  "preeclampsia-remote-bp-monitoring": {
    facts: [
      {
        value: "140/90",
        label: "mmHg or above is Medium (ACOG Practice Bulletin 222)",
      },
      { value: "160/110", label: "mmHg or above is High" },
      { value: "88.4%", label: "model accuracy on held-out test data" },
      { value: "2", label: "opinions on every reading; the higher one wins" },
    ],
    photo: "/images/site/photo-consult.webp",
    line: "MomCare flags blood pressure; it does not diagnose preeclampsia.",
    mark: "The final level is the higher of the two",
    pills: [DOCTOR, WATCH],
  },
  "who-8-contact-anc-schedule": {
    facts: [
      { value: "8", label: "contacts in the WHO 2016 antenatal care model" },
      { value: "12 wk", label: "the first contact, by 12 weeks" },
      { value: "40 wk", label: "the last of the eight contacts" },
      { value: "4", label: "clinical reminders that never prescribe" },
    ],
    photo: "/images/site/photo-tablet.webp",
    heroPhoto: "/images/site/photo-garden.webp",
    line: "A reminder never orders a test or creates a medicine.",
    mark: "recommends eight contacts",
    pills: [MOTHER, DOCTOR],
  },
  "epds-screening-software": {
    facts: [
      { value: "13+", label: "EPDS total that puts her on the follow-up list" },
      { value: "10+", label: "PHQ-9 total that does the same" },
      { value: "> 0", label: "on the self-harm question raises a High alert" },
      { value: "< 5", label: "how reports show counts of 1 to 4" },
    ],
    photo: "/images/site/photo-smile.webp",
    line: "The alert's reason never says what she answered.",
    mark: "raises a High alert to her care team straight away",
    pills: [MOTHER, DOCTOR],
  },
  "maternal-health-software-pakistan": {
    facts: [
      { value: "≈100", label: "cooked South Asian dishes in the food log" },
      { value: "2", label: "languages for danger signs: English and Urdu" },
      { value: "1st", label: "verified NGO to accept an SOS takes it" },
      { value: "1", label: "platform for hospitals and NGOs together" },
    ],
    photo: "/images/site/photo-garden.webp",
    line: "Many hospitals share one platform, and every request is scoped to the caller's hospital in code.",
    mark: "for hospitals and NGOs in Pakistan and South Asia",
    pills: [DOCTOR, MOTHER],
  },
  "remote-pregnancy-monitoring": {
    facts: [
      { value: "3", label: "sources of readings: band, visit, lab report" },
      { value: "3", label: "rungs an alert climbs until someone answers" },
      { value: "8", label: "WHO antenatal contacts tracked" },
      { value: "1", label: "episode per pregnancy, enrolment to discharge" },
    ],
    photo: "/images/site/photo-consult.webp",
    heroPhoto: "/images/site/photo-tablet.webp",
    line: "Each pregnancy is one episode, from enrolment to discharge after the birth.",
    mark: "until someone answers",
    pills: [WATCH, DOCTOR],
  },
};
