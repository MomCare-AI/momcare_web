import type { FaqPage } from "./types";

/** One page per question, so the whole URL is about that one question. */
export const FAQ_PAGES: FaqPage[] = [
  {
    slug: "how-is-patient-data-kept-separate-between-hospitals",
    question: "How is patient data kept separate between hospitals?",
    title: "How Patient Data Is Kept Separate Between Hospitals",
    h1: "How is patient data kept separate between hospitals?",
    description:
      "Many hospitals share MomCare, but each sees only its own patients: every request is scoped in code, and Postgres row-level security enforces the same rule in the database.",
    summary:
      "Every request is scoped to the caller's hospital in application code before it reaches a query. In production, Postgres row-level security enforces the same rule a second time inside the database, so even a missed check in code returns no other hospital's rows.",
    sections: [
      {
        heading: "Two layers",
        paragraphs: [
          "The application connects to the database as a restricted role that cannot bypass row-level security. A session that has not been told which hospital it belongs to sees zero rows, so the failure mode is an empty screen, not someone else's patients.",
          'Asking for another hospital\'s record returns "not found", never "forbidden", so the reply does not even confirm the record exists.',
        ],
      },
      {
        heading: "NGOs see less still",
        paragraphs: [
          "An NGO's session never sets the hospital variable, so it reads no readings, risk scores, notes or patient lists. During an emergency it sees only the location and callback details the case needs, and only while its access grant is live.",
        ],
      },
      {
        heading: "Certification",
        paragraphs: [
          "MomCare does not claim HIPAA or ISO 27001 certification; neither has been audited.",
        ],
      },
    ],
    related: [
      {
        path: "/faq/what-happens-when-a-patient-transfers-hospitals",
        anchor: "what happens when a patient transfers hospitals",
      },
      {
        path: "/maternal-health-software-pakistan",
        anchor: "maternal health software for hospitals in Pakistan",
      },
    ],
  },
  {
    slug: "does-momcare-integrate-with-emr",
    question: "Does MomCare integrate with an EMR?",
    title: "Does MomCare Integrate With an EMR or EHR?",
    h1: "Does MomCare integrate with an EMR?",
    description:
      "Not yet. MomCare is a web portal and REST API that a hospital's staff use directly; staff and patients can be onboarded in bulk from a CSV file.",
    summary:
      "Not yet. MomCare is a web portal and a REST API that a hospital's own staff use directly. No EMR or EHR integration is built.",
    sections: [
      {
        heading: "Getting existing patients in",
        paragraphs: [
          "A hospital administrator can onboard staff and patients from a CSV file (up to 200 rows). Every upload is checked first as a dry run that changes nothing, and each row goes through exactly the same rules as the single onboarding form.",
        ],
      },
    ],
    related: [
      {
        path: "/remote-pregnancy-monitoring",
        anchor: "what the remote pregnancy monitoring platform covers",
      },
    ],
  },
  {
    slug: "does-momcare-cover-postnatal-care",
    question: "Does MomCare cover postnatal care, or only pregnancy?",
    title: "Does MomCare Cover Postnatal Care?",
    h1: "Does MomCare cover postnatal care, or only pregnancy?",
    description:
      "Both. A MomCare episode runs from enrolment to postnatal discharge: birth record, WHO 2022 postnatal contacts, newborn checks and EPDS screening.",
    summary:
      "Both. A MomCare episode runs from enrolment to discharge after the birth. Clinicians record the birth and each baby, follow the WHO 2022 postnatal contacts, and can screen for postnatal depression. Readings keep being scored after the birth by the same risk engine.",
    sections: [
      {
        heading: "After the birth",
        bullets: [
          "A birth record with each baby; the newborn is not a separate patient.",
          "Postnatal visits with findings, checks for each baby and family-planning counselling recorded (never a prescription).",
          "Danger signs for her and for her baby; a baby's danger sign raises an alert on her pregnancy.",
          "An EPDS screening reminder from day 14 after the birth.",
        ],
        paragraphs: [],
      },
      {
        heading: "Ending the episode",
        paragraphs: [
          "An episode cannot be discharged while any alert on it is still live, so nothing is closed silently. The risk engine itself is not a separate postnatal model.",
        ],
      },
    ],
    related: [
      {
        path: "/epds-screening-software",
        anchor: "perinatal depression screening with EPDS and PHQ-9",
      },
      {
        path: "/glossary/postpartum-haemorrhage",
        anchor: "postpartum haemorrhage",
      },
    ],
  },
  {
    slug: "how-are-emergency-escalations-handled",
    question: "How are emergency escalations handled?",
    title: "How MomCare Handles Emergency Escalations",
    h1: "How are emergency escalations handled?",
    description:
      "An abnormal reading reaches the assigned clinician first; an unanswered High alert reaches the clinical team after 5 minutes and the hospital administrator after 15.",
    summary:
      "An abnormal reading is sorted into a risk level the moment it arrives and reaches the assigned clinician first. An unanswered High alert reaches every clinician at the hospital after 5 minutes and the hospital administrator after 15 minutes; every step is kept in an append-only history.",
    sections: [
      {
        heading: "Nothing auto-dispatches",
        paragraphs: [
          "For the most serious unanswered alerts MomCare can suggest an ambulance, but a person always decides to request one. Read [what happens when a mother presses SOS](/faq/what-happens-when-a-mother-presses-sos).",
        ],
      },
    ],
    related: [
      {
        path: "/pregnancy-alert-escalation",
        anchor: "the full pregnancy alert escalation ladder",
      },
    ],
  },
  {
    slug: "does-momcare-require-special-hardware",
    question: "Does MomCare require special hardware?",
    title: "Does MomCare Require Special Hardware?",
    h1: "Does MomCare require special hardware?",
    description:
      "No hardware kit is shipped. Readings come from staff entry, a verified lab report, or a wearable band the hospital registers; band readings are flagged as unverified.",
    summary:
      "No. MomCare ships no hardware. Readings can be entered by staff, read from a lab report a clinician verifies, or forwarded from a wearable band the hospital registers. Each is scored the moment it arrives.",
    sections: [
      {
        heading: "About bands",
        paragraphs: [
          "No band model is clinically validated in MomCare yet, so every band reading is flagged as from an unverified device until a model and its firmware are approved with evidence.",
        ],
      },
    ],
    related: [
      {
        path: "/wearable-pregnancy-vitals-band",
        anchor: "how wearable band readings are processed",
      },
    ],
  },
  {
    slug: "how-does-momcare-score-pregnancy-risk",
    question: "How does MomCare score pregnancy risk?",
    title: "How MomCare Scores Pregnancy Risk",
    h1: "How does MomCare score pregnancy risk?",
    description:
      "Each reading is scored by an XGBoost model and a cited guideline safety net; the final level is the higher of the two, and a missing value never reads as Low.",
    summary:
      "Every reading is scored twice: by an XGBoost model trained on nine maternal health measurements (88.4% accuracy on held-out test data), and by a safety net of guideline lines from cited sources. The final level, Low, Medium or High, is the higher of the two.",
    sections: [
      {
        heading: "Every reading gets its own assessment",
        paragraphs: [
          "One risk assessment is written for every reading, in the same transaction as the alert decision. Age comes from her date of birth; haemoglobin and blood glucose are carried forward for a limited time; missing values are listed, never assumed normal.",
          "Her obstetric history (previous preeclampsia, previous postpartum haemorrhage and so on) is shown to clinicians but deliberately not read by the risk engine.",
        ],
      },
    ],
    related: [
      {
        path: "/preeclampsia-remote-bp-monitoring",
        anchor: "remote blood pressure monitoring for preeclampsia risk",
      },
      {
        path: "/glossary/maternal-early-warning-score",
        anchor: "maternal early warning scores",
      },
    ],
  },
  {
    slug: "what-happens-when-a-mother-presses-sos",
    question: "What happens when a mother presses SOS?",
    title: "What Happens When a Pregnant Mother Presses SOS",
    h1: "What happens when a mother presses SOS?",
    description:
      "An SOS opens an emergency case offered to every verified NGO covering her district; the first to accept takes it, and her hospital takes over if nobody accepts within 10 minutes.",
    summary:
      "Pressing SOS in her app opens an emergency case. It is offered to every verified NGO covering her district, and the first to accept takes the case. If no NGO accepts within 10 minutes, the case is handed to her hospital. If she is enrolled, her care team also gets an SOS alert.",
    sections: [
      {
        heading: "Her location, only for this case",
        paragraphs: [
          "She confirms location sharing for that one case only. The accepting NGO sees her location and callback number only through an access grant that ends when the case closes, and never her name, her record or any clinical data.",
        ],
      },
      {
        heading: "The case, step by step",
        paragraphs: [
          "Requested, accepted, dispatched, en route, arrived, handed to the hospital, closed: each step happens in order and is kept in an append-only history. While the ambulance is on its way, she sees an arrival estimate, labelled as an estimate.",
        ],
      },
    ],
    related: [
      {
        path: "/faq/can-ngos-use-momcare-for-ambulances",
        anchor: "how NGOs use MomCare for ambulances",
      },
      {
        path: "/maternal-health-software-pakistan",
        anchor: "MomCare for hospitals and NGOs in Pakistan",
      },
    ],
  },
  {
    slug: "can-ngos-use-momcare-for-ambulances",
    question: "Can NGOs use MomCare for ambulances?",
    title: "Can NGOs Use MomCare for Ambulance Services?",
    h1: "Can NGOs use MomCare for ambulances?",
    description:
      "Yes. A verified NGO can register ambulances and crews, accept emergency cases in its districts, share the ambulance's position during a case, and run band lending and health camps.",
    summary:
      "Yes. An NGO applies, is verified by the platform, and then registers its ambulances, crews and service districts. It receives emergency requests from its districts, and its crew app shares the ambulance's position only while it is committed to a live case.",
    sections: [
      {
        heading: "What else an NGO can do",
        bullets: [
          "Lend wearable bands to mothers and track them (battery and last sync only, never a reading).",
          "Run health camps and community screenings, and refer women to a hospital.",
          "Keep supply stock, crew rotas and training records.",
          'Publish de-identified impact reports, where groups of 1 to 4 people show as "<5".',
        ],
        paragraphs: [],
      },
    ],
    related: [
      {
        path: "/faq/what-happens-when-a-mother-presses-sos",
        anchor: "what happens when a mother presses SOS",
      },
    ],
  },
  {
    slug: "what-happens-when-a-patient-transfers-hospitals",
    question: "What happens when a patient transfers to another hospital?",
    title: "What Happens When a Pregnant Patient Transfers Hospitals",
    h1: "What happens when a patient transfers to another hospital?",
    description:
      "The sending hospital requests the transfer; the receiving hospital sees only a short summary until it accepts, then her record moves in one step and her live alerts restart there.",
    summary:
      "Her hospital requests the transfer, and the receiving hospital sees only her name, date of birth, a masked national ID, her city and the reason until it accepts. On acceptance her record moves in one step, her live alerts are re-routed to the new hospital starting from the first rung, and the sending hospital keeps a frozen copy of what it held.",
    sections: [
      {
        heading: "What moves and what stays",
        bullets: [
          "Her record, readings and live alerts move to the receiving hospital.",
          "Future appointments at the sending hospital are cancelled and its band is returned.",
          "The sending hospital keeps a read-only snapshot for its own history.",
        ],
        paragraphs: [],
      },
    ],
    related: [
      {
        path: "/faq/how-is-patient-data-kept-separate-between-hospitals",
        anchor: "how patient data is kept separate between hospitals",
      },
    ],
  },
  {
    slug: "can-a-patient-enter-her-own-readings",
    question: "Can a patient enter her own readings?",
    title: "Can a Pregnant Patient Enter Her Own Readings?",
    h1: "Can a patient enter her own readings?",
    description:
      "No. Her app can forward band windows and upload a lab report photo, but nothing from a photo is stored until a clinician verifies it, and she can never type a reading.",
    summary:
      "No. A patient can never type or edit a reading. Her phone can forward readings from a band her hospital registered, and she can upload a lab report photo, but nothing read from the photo is stored until a clinician checks and verifies it.",
    sections: [
      {
        heading: "What she can report",
        paragraphs: [
          "She can report danger signs, log her baby's movements and time contractions. A danger sign or reduced movements raises an alert for her care team; none of these change her risk score.",
        ],
      },
    ],
    related: [
      { path: "/glossary/fetal-movements", anchor: "fetal movements" },
      {
        path: "/remote-pregnancy-monitoring",
        anchor: "remote pregnancy monitoring",
      },
    ],
  },
];

export function faqBySlug(slug: string): FaqPage | undefined {
  return FAQ_PAGES.find((f) => f.slug === slug);
}
