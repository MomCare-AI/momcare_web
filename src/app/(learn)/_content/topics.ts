import type { TopicPage } from "./types";

const UNREVIEWED =
  "The clinical thresholds, escalation timings and recovery rules in MomCare were built from published guidelines but have not yet been reviewed by an obstetrician. That review is required before MomCare is used in real clinical care.";

/**
 * The ladder, easiest search first. Each page links to the next, broader one;
 * the last links to the homepage. Order here is the ladder order.
 */
export const TOPICS: TopicPage[] = [
  {
    slug: "pregnancy-alert-escalation",
    title: "Pregnancy Alert Escalation Ladder for Hospitals",
    h1: "Pregnancy alert escalation: a ladder that climbs until someone answers",
    description:
      "How MomCare escalates an abnormal pregnancy reading: assigned clinician first, then the clinical team after 5 minutes, then the hospital administrator after 15 minutes for a High alert.",
    summary:
      "When a pregnant patient's reading is scored Medium or High, MomCare raises an alert to her assigned clinician. If nobody acknowledges it, a High alert reaches the whole clinical team after 5 minutes and the hospital administrator after 15 minutes. A Medium alert climbs after 60 and 180 minutes. A Low reading never raises an alert.",
    sections: [
      {
        heading: "The three rungs",
        paragraphs: [
          "Every alert starts with the clinician assigned to the pregnancy. The care team lives on the pregnancy, not the patient, so accountability for an alert is never rewritten after the fact.",
        ],
        bullets: [
          "Rung 1: the assigned clinician.",
          "Rung 2: every active clinician at the hospital (High: after 5 minutes; Medium: after 60 minutes).",
          "Rung 3: the hospital administrator, the end of the ladder (High: after 15 minutes; Medium: after 180 minutes).",
        ],
      },
      {
        heading: "Computed from the clock, not counted by a scheduler",
        paragraphs: [
          "A scheduled job checks open alerts every minute. The rung an alert should be on is worked out from how long it has waited, so a job that missed three runs still lands on the right rung instead of climbing one step per late run. The platform's health check reports when that job last ran.",
          "Only a clinician can acknowledge or resolve an alert, and every step (raised, escalated, acknowledged, resolved) is written to an append-only history.",
        ],
      },
      {
        heading: "Alerts that do not flicker",
        paragraphs: [
          "A vitals alert does not close itself on one good number. It closes as recovered only after 30 minutes and at least six Low readings taken after its newest abnormal reading; an older reading never closes it.",
          "When a clinician resolves an alert, a 48-hour watch begins. During the watch, any measured breach of a severe guideline line raises a High alert straight away and tells the first two rungs.",
        ],
      },
      {
        heading: "One alert per source",
        paragraphs: [
          "A pregnancy has at most one live alert per source: vital signs, a danger sign she reported, a lab report, an SOS, or a mental-health screening answer. New evidence sharpens the live alert instead of stacking duplicates on the clinician's screen.",
          "Read how readings are scored in [remote blood pressure monitoring for preeclampsia risk](/preeclampsia-remote-bp-monitoring), and what a [maternal early warning score](/glossary/maternal-early-warning-score) is.",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          UNREVIEWED,
          "Alerts are always shown in the portal. Alert emails are switched off by default in production; a hospital decides whether to turn them on.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can a High alert be muted?",
        answer:
          "No. A High alert is treated as critical and cannot be muted. Only the escalation of a Medium alert counts as non-critical.",
      },
      {
        question: "Does an old lab report raise an alert?",
        answer:
          "A verified lab report older than a newer reading of hers is scored and kept, but it raises or sharpens no alert, so an old result is never shown as today's emergency.",
      },
    ],
    terms: ["maternal-early-warning-score", "preeclampsia"],
    next: {
      path: "/wearable-pregnancy-vitals-band",
      anchor: "how wearable band readings reach this ladder",
    },
  },
  {
    slug: "wearable-pregnancy-vitals-band",
    title: "Wearable Vitals Band for Pregnancy Monitoring",
    h1: "Wearable vitals band monitoring in pregnancy",
    description:
      "How MomCare turns a wearable band's per-second vitals into five-minute readings: plausibility filtering, a median over usable seconds, and a flag on every reading from an unvalidated device.",
    summary:
      "A pregnant patient's band sends per-second vitals to her phone, and her phone forwards them to MomCare in five-minute windows. Each window becomes one reading only if at least 150 of its 300 seconds are usable; the reading is the median of those seconds and is scored at once. A reading from a band model or firmware that has not been validated is always flagged as unverified.",
    sections: [
      {
        heading: "From seconds to a reading",
        paragraphs: [
          "Every per-second value is first checked against plausibility limits (the same limits staff entry uses). A window with fewer than 150 usable seconds is stored as empty and never scored, so a loose strap cannot produce a reassuring number.",
        ],
        bullets: [
          "Up to 12 five-minute windows per upload; a window already received is never stored twice.",
          "Temperature arrives in °C and is stored in °F; blood pressure is the last valid pair in the window.",
          "Windows from before the band was assigned to her, or from the future, are refused.",
        ],
      },
      {
        heading: "Pairing is tied to her hospital",
        paragraphs: [
          "She can pair only a band her hospital registered (or one lent to her through an NGO band programme), only once she is enrolled, and only one band per pregnancy. Her app can forward band windows, but she can never type or edit a reading herself; manual entry is hospital-side.",
        ],
      },
      {
        heading: "Battery and silence are notices, not guesses",
        paragraphs: [
          "When the battery drops below 20% or no data arrives for more than 4 hours, a notice opens for her, and for silence her care team is told too. A missing value is never treated as a normal one.",
        ],
      },
      {
        heading: "Checking a band against a cuff",
        paragraphs: [
          "Clinicians can record a cuff measurement beside the band reading taken at the same time. MomCare reports the difference as bias, spread and Bland-Altman limits. It judges the ISO 81060-2:2018 criterion only when there are at least 255 pairs from at least 85 women, and even then calls it screening, not validation.",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          "No band has yet been measured on real hardware through MomCare, and no band model is clinically validated. Every band reading carries that flag until a model and its firmware are approved with evidence.",
          UNREVIEWED,
        ],
      },
    ],
    terms: ["preeclampsia", "maternal-early-warning-score"],
    next: {
      path: "/preeclampsia-remote-bp-monitoring",
      anchor: "how each blood pressure reading is scored for preeclampsia risk",
    },
  },
  {
    slug: "preeclampsia-remote-bp-monitoring",
    title: "Remote Blood Pressure Monitoring for Preeclampsia Risk",
    h1: "Remote blood pressure monitoring for preeclampsia risk",
    description:
      "MomCare scores every pregnancy reading with a risk model and a cited guideline safety net: 140/90 and above is Medium, 160/110 and above is High (ACOG Practice Bulletin 222).",
    summary:
      "Every blood pressure reading a pregnant patient produces is scored the moment it arrives. A machine-learning model gives Low, Medium or High, and a guideline safety net checks the same reading against cited lines: 140/90 mmHg or above is Medium and 160/110 mmHg or above is High, following ACOG Practice Bulletin 222. The final level is the higher of the two.",
    sections: [
      {
        heading: "Two opinions on every reading",
        paragraphs: [
          "The model is an XGBoost classifier trained on nine maternal health measurements; it scored 88.4% accuracy on held-out test data. Beside it, the safety net checks each vital sign against lines taken from named sources: ACOG Practice Bulletin 222 for blood pressure, the maternal early warning criteria (MERC) and early obstetric warning systems (MEOWS) for other vitals, and the WHO 2024 haemoglobin guideline for anaemia.",
          "The final risk level is the higher of the model's answer and the safety net's, and the record says which one decided. If the model is unsure, the reading is flagged for a clinician's review; that flag never lowers the level.",
        ],
      },
      {
        heading: "A missing value never reads as Low",
        paragraphs: [
          "Haemoglobin is carried forward until her next test, and blood glucose for 7 days (a value under 70 mg/dL for 24 hours only). Every assessment records which values were missing, so an incomplete picture is shown as incomplete.",
        ],
      },
      {
        heading: "Hospitals can tighten the lines, never loosen them",
        paragraphs: [
          "A hospital, a branch or a single patient's clinician can set a narrower normal range, for example for a patient with chronic hypertension. A custom range must stay inside the platform's severe lines, and every change is kept in an append-only history.",
        ],
      },
      {
        heading: "What MomCare does not do",
        paragraphs: [
          "MomCare flags blood pressure; it does not diagnose [preeclampsia](/glossary/preeclampsia). Diagnosis needs a clinician, a urine or blood test and an examination. At an antenatal visit, protein in the urine together with a blood pressure of 140/90 or above is shown as a flag for the clinician, not acted on by the software.",
          UNREVIEWED,
        ],
      },
    ],
    faqs: [
      {
        question: "Does a reading scored High always raise an alert?",
        answer:
          "Yes, unless it is an older lab report superseded by a newer reading. A Medium or High final level raises or sharpens the pregnancy's one live vitals alert, which then follows the escalation ladder.",
      },
    ],
    terms: ["preeclampsia", "anaemia-in-pregnancy", "gestational-diabetes"],
    sources: [
      "ACOG Practice Bulletin No. 222, Gestational Hypertension and Preeclampsia. Obstet Gynecol 2020;135(6):e237-e260.",
      "Mhyre JM et al. The maternal early warning criteria. Obstet Gynecol 2014;124(4):782-786.",
      "Friedman AM et al. Implementing obstetric early warning systems. AJP Rep 2018;8(2):e79-e84.",
      "WHO. Guideline on haemoglobin cutoffs to define anaemia in individuals and populations. Geneva, 2024.",
    ],
    next: {
      path: "/who-8-contact-anc-schedule",
      anchor: "how the WHO 8-contact antenatal schedule is tracked",
    },
  },
  {
    slug: "who-8-contact-anc-schedule",
    title: "WHO 8-Contact Antenatal Care Schedule Tracker",
    h1: "Tracking the WHO 8-contact antenatal care schedule",
    description:
      "MomCare derives each WHO antenatal care contact's status (due, overdue, missed) from the due date and recorded visits, and lists the women whose contact is overdue.",
    summary:
      "The WHO's 2016 antenatal care model recommends eight contacts: the first by 12 weeks, then at 20, 26, 30, 34, 36, 38 and 40 weeks. MomCare works out each contact's status from her estimated due date and the visits her clinicians record, and gives the care team a list of women whose next contact is overdue.",
    sections: [
      {
        heading: "Due, overdue, missed",
        paragraphs: [
          "Each contact has a window around its target week. The window rule is MomCare's own and is labelled as such; WHO sets the target weeks, not the windows. A contact becomes missed at the next target, or once a later contact is done.",
          "The same rule runs in the patient's record, in the overdue list and in her app (which shows her next contact), and a test checks that they agree on every boundary.",
        ],
      },
      {
        heading: "A visit checklist tied to WHO recommendations",
        paragraphs: [
          "An antenatal visit records weight, blood pressure and a checklist whose items each name the WHO 2016 recommendation behind them, answered done, not done, declined or not applicable. A blood pressure taken at the visit becomes one reading and is scored like any other.",
          "Weight gain is shown against the IOM 2009 ranges for her pre-pregnancy BMI; see [pregnancy weight gain](/glossary/pregnancy-weight-gain).",
        ],
      },
      {
        heading: "Reminders that never prescribe",
        paragraphs: [
          "Four clinical reminders follow the schedule: gestational diabetes screening, aspirin review, tetanus-diphtheria vaccination and iron-folic acid counselling. A reminder never orders a test or creates a medicine; only a clinician's recorded action changes its state.",
        ],
      },
      {
        heading: "Indicators a hospital can trust",
        paragraphs: [
          "The ANC indicator report computes only what the data honestly supports: first contact by 12 weeks, blood pressure measured in the third trimester, haemoglobin measured, and anaemia at the first haemoglobin test. Indicators that cannot be computed are listed with the reason, never estimated.",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          "The antenatal schedule is a feature each hospital can switch on or off. " +
            UNREVIEWED,
        ],
      },
    ],
    terms: [
      "antenatal-care-contact",
      "estimated-due-date",
      "gestational-age",
      "gestational-diabetes",
    ],
    sources: [
      "WHO recommendations on antenatal care for a positive pregnancy experience. Geneva, 2016.",
      "Institute of Medicine. Weight Gain During Pregnancy: Reexamining the Guidelines. 2009.",
    ],
    next: {
      path: "/epds-screening-software",
      anchor: "how perinatal depression screening works with EPDS and PHQ-9",
    },
  },
  {
    slug: "epds-screening-software",
    title: "EPDS and PHQ-9 Perinatal Depression Screening Software",
    h1: "Perinatal depression screening with EPDS and PHQ-9",
    description:
      "MomCare runs EPDS and PHQ-9 screenings, opens a follow-up when a total crosses its threshold, and raises a High alert on any self-harm answer, never emailed to family.",
    summary:
      "Clinicians can screen a patient with the Edinburgh Postnatal Depression Scale (EPDS) or the PHQ-9. A total of 13 or more on the EPDS, or 10 or more on the PHQ-9, puts her on a follow-up list until a clinician records the follow-up. Any answer above zero on the self-harm question raises a High alert to her care team straight away.",
    sections: [
      {
        heading: "A self-harm answer is never left in a list",
        paragraphs: [
          "An answer above zero on EPDS question 10 or PHQ-9 question 9 raises a High alert that follows the normal escalation ladder. It is never emailed to family, and her app tells her only that her care team will contact her. The alert's reason never says what she answered.",
        ],
      },
      {
        heading: "Who sees what",
        bullets: [
          "Only clinicians run and read screenings; hospital administrators do not.",
          "She sees her own answers and the date, never a score or a label.",
          "Answers cannot be edited or deleted, and they are never printed on any document.",
          'Hospital reports show counts of 1 to 4 as "<5" so a small group cannot be identified.',
        ],
        paragraphs: [],
      },
      {
        heading: "When screening is offered",
        paragraphs: [
          "A reminder asks for one EPDS screening during pregnancy (from booking) and one after the birth (from day 14). Where the platform has published a crisis helpline for her country it is shown with her screening support; no number is invented where none has been published.",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          "Screening is not diagnosis. The EPDS is offered in English only: MomCare does not use a home-made translation, and the official Urdu PHQ-9 is not transcribed yet. Each instrument is shown with its licence notice. " +
            UNREVIEWED,
        ],
      },
    ],
    terms: ["epds", "phq-9"],
    sources: [
      "Cox JL, Holden JM, Sagovsky R. Detection of postnatal depression: development of the 10-item Edinburgh Postnatal Depression Scale. Br J Psychiatry 1987;150:782-786.",
      "Kroenke K, Spitzer RL, Williams JB. The PHQ-9: validity of a brief depression severity measure. J Gen Intern Med 2001;16(9):606-613.",
    ],
    next: {
      path: "/maternal-health-software-pakistan",
      anchor: "maternal health software built for hospitals in Pakistan",
    },
  },
  {
    slug: "maternal-health-software-pakistan",
    title: "Maternal Health Software for Hospitals in Pakistan",
    h1: "Maternal health software for hospitals in Pakistan",
    description:
      "MomCare is a maternal health platform designed for hospitals and NGOs in Pakistan and South Asia: Urdu danger signs, a South Asian food table, national ID handling and NGO ambulance routing.",
    summary:
      "MomCare is a maternal health monitoring platform designed for hospitals and NGOs in Pakistan and South Asia. Each hospital registers, is reviewed by the platform, and then onboards its own staff and patients; mothers use the MomCare app, staff use the web portal.",
    sections: [
      {
        heading: "Built for local practice",
        bullets: [
          "Pregnancy danger signs from WHO's PCPNC guide, in English and Urdu.",
          "A food log that knows about 100 cooked South Asian dishes, generated from the Indian Nutrient Databank 2024, and understands Urdu and roman-Urdu food words.",
          "A national identity number that is unique within each hospital, and a medical record number unique per hospital, not platform-wide.",
          "Region and time zone derived from the hospital's country, never typed by hand.",
        ],
        paragraphs: [],
      },
      {
        heading: "Hospitals and NGOs on one platform",
        paragraphs: [
          "Verified NGOs can run band lending programmes, health camps and ambulances. When a mother presses SOS, the request is offered to every verified NGO covering her district and the first to accept takes it. The NGO sees her location only while the emergency is open, and never her clinical record. Read [what happens when a mother presses SOS](/faq/what-happens-when-a-mother-presses-sos).",
        ],
      },
      {
        heading: "Each hospital's data stays its own",
        paragraphs: [
          "Many hospitals share one platform, and every request is scoped to the caller's hospital in code. Postgres row-level security enforces the same rule in the database in production, so a missed check still returns no other hospital's rows. Read [how patient data is kept separate between hospitals](/faq/how-is-patient-data-kept-separate-between-hospitals).",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          "MomCare is live at momcare.solutions. It makes no claim of hospital deployments, and it is not HIPAA or ISO 27001 certified; neither has been audited. Printed documents are in English only, because Urdu text does not yet render correctly in PDFs. " +
            UNREVIEWED,
        ],
      },
    ],
    terms: ["antenatal-care-contact", "anaemia-in-pregnancy"],
    next: {
      path: "/remote-pregnancy-monitoring",
      anchor: "the complete remote pregnancy monitoring platform",
    },
  },
  {
    slug: "remote-pregnancy-monitoring",
    title: "Remote Pregnancy Monitoring Platform for Hospitals and NGOs",
    h1: "Remote pregnancy monitoring for hospitals and NGOs",
    description:
      "MomCare monitors pregnant patients between visits: wearable and clinic readings scored at once, alerts that escalate until answered, antenatal and postnatal schedules, and NGO emergency support.",
    summary:
      "MomCare monitors pregnant patients between hospital visits. Readings from a wearable band, a clinic visit or a verified lab report are scored the moment they arrive; an abnormal result raises an alert that climbs from her clinician to the hospital administrator until someone answers. The episode runs from enrolment to postnatal discharge.",
    sections: [
      {
        heading: "Enrolment",
        paragraphs: [
          "A mother can ask to join her hospital from the MomCare app. Staff open her request in the normal onboarding form, and saving it is the approval. Each pregnancy is one episode, from enrolment to discharge after the birth.",
        ],
      },
      {
        heading: "Readings and risk",
        paragraphs: [
          "Readings come from [a wearable vitals band](/wearable-pregnancy-vitals-band), from staff entry at a visit, or from a lab report photo she uploads. A lab report is read by OCR, but nothing from it is stored until a clinician verifies it. Every reading is scored by a model and a guideline safety net, as described in [remote blood pressure monitoring for preeclampsia risk](/preeclampsia-remote-bp-monitoring).",
        ],
      },
      {
        heading: "Alerts and danger signs",
        paragraphs: [
          "An abnormal reading, a WHO danger sign she reports in her app, or reduced baby movements raises an alert that follows [the pregnancy alert escalation ladder](/pregnancy-alert-escalation).",
        ],
      },
      {
        heading: "Antenatal and postnatal care",
        paragraphs: [
          "Clinicians track [the WHO 8-contact antenatal schedule](/who-8-contact-anc-schedule), record the birth and the WHO 2022 postnatal contacts, and screen for depression with [EPDS and PHQ-9](/epds-screening-software).",
        ],
      },
      {
        heading: "Her app",
        paragraphs: [
          "The mother sees her readings and risk in plain words, her appointments, her antenatal schedule, weekly guidance, a baby-movement log (not a kick counter) and an SOS button. With her consent, family members can follow a few fixed views of her pregnancy, never her readings or records.",
        ],
      },
      {
        heading: "Limits",
        paragraphs: [
          UNREVIEWED,
          "MomCare is not connected to any hospital EMR. See [all questions](/faq) and [the glossary](/glossary).",
        ],
      },
    ],
    terms: [
      "gestational-age",
      "fetal-movements",
      "postpartum-haemorrhage",
      "maternal-early-warning-score",
    ],
    next: {
      path: "/",
      anchor: "MomCare, the maternal health monitoring platform",
    },
  },
];

export function topicBySlug(slug: string): TopicPage {
  const topic = TOPICS.find((t) => t.slug === slug);
  if (!topic) throw new Error(`Unknown topic page: ${slug}`);
  return topic;
}
