import type { Instrument, InstrumentItem, Screening } from "../types";

/** The hospital's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const LOCATION = {
  id: "loc1",
  name: "Main Branch",
  timezone: ZONE,
  is_active: true,
};

const options = (texts: string[], reverse = false) =>
  texts.map((text, index) => ({
    index,
    text,
    score: reverse ? texts.length - 1 - index : index,
  }));

const item = (
  number: number,
  text: string,
  opts: ReturnType<typeof options>,
  more: Partial<InstrumentItem> = {}
): InstrumentItem => ({
  number,
  text,
  scored: true,
  required: true,
  options: opts,
  ...more,
});

/**
 * Short versions of the two questionnaires (the real ones have 10 and 9+1 questions): the screen is
 * driven by what the server sends, so three questions exercise the same code as ten.
 */
export const EPDS: Instrument = {
  code: "epds",
  name: "Edinburgh Postnatal Depression Scale",
  short_name: "EPDS",
  languages: ["en"],
  language: "en",
  instructions:
    "Choose the answer that comes closest to how you have felt IN THE PAST 7 DAYS, not just today.",
  items: [
    item(
      1,
      "I have been able to laugh and see the funny side of things",
      options([
        "As much as I always could",
        "Not quite so much now",
        "Definitely not so much now",
        "Not at all",
      ])
    ),
    item(
      2,
      "I have blamed myself unnecessarily when things went wrong",
      options(
        [
          "Yes, most of the time",
          "Yes, some of the time",
          "Not very often",
          "No, never",
        ],
        true
      )
    ),
    item(
      3,
      "The thought of harming myself has occurred to me",
      options(["Yes, quite often", "Sometimes", "Hardly ever", "Never"], true),
      {
        required: true,
      }
    ),
  ],
  max_score: 9,
  threshold: 13,
  threshold_note:
    "13 or more: Cox, Holden & Sagovsky 1987, the 12/13 cut-off for probable major depression.",
  citation: "Cox JL, Holden JM, Sagovsky R. Br J Psychiatry 1987;150:782-786.",
  notice:
    "Edinburgh Postnatal Depression Scale (EPDS). © The Royal College of Psychiatrists 1987.",
  licence:
    "May be reproduced without further permission provided the authors, title and source are quoted.",
  language_note: "English only in this phase.",
};

const PHQ_OPTIONS = [
  "Not at all",
  "Several days",
  "More than half the days",
  "Nearly every day",
];

export const PHQ9: Instrument = {
  code: "phq9",
  name: "Patient Health Questionnaire-9",
  short_name: "PHQ-9",
  languages: ["en"],
  language: "en",
  instructions:
    "Over the last 2 weeks, how often have you been bothered by any of the following problems?",
  items: [
    item(
      1,
      "Little interest or pleasure in doing things",
      options(PHQ_OPTIONS)
    ),
    item(2, "Feeling down, depressed, or hopeless", options(PHQ_OPTIONS)),
    item(
      3,
      "Thoughts that you would be better off dead or of hurting yourself in some way",
      options(PHQ_OPTIONS)
    ),
    item(
      4,
      "How difficult have these problems made it for you to do your work?",
      options([
        "Not difficult at all",
        "Somewhat difficult",
        "Very difficult",
        "Extremely difficult",
      ]),
      {
        scored: false,
        required: false,
      }
    ),
  ],
  max_score: 9,
  threshold: 10,
  threshold_note:
    "10 or more: Kroenke, Spitzer & Williams 2001 (moderate depression and above).",
  citation:
    "Kroenke K, Spitzer RL, Williams JB. J Gen Intern Med 2001;16(9):606-613.",
  notice:
    "Patient Health Questionnaire (PHQ-9). Developed by Drs. Spitzer, Williams, Kroenke and colleagues.",
  licence:
    "No permission required to reproduce, translate, display or distribute.",
  language_note: "English only in this phase.",
};

export const INSTRUMENTS = {
  instruments: [
    { code: "epds", name: EPDS.name, short_name: "EPDS", languages: ["en"] },
    { code: "phq9", name: PHQ9.name, short_name: "PHQ-9", languages: ["en"] },
  ],
  language_note: "English only in this phase.",
};

const INTERPRETATION = {
  threshold: 13,
  above_threshold: true,
  severity_band: null,
  self_harm_answered: false,
  threshold_source:
    "13 or more: Cox, Holden & Sagovsky 1987, the 12/13 cut-off for probable major depression.",
  note: "A screening result, not a diagnosis. Not reviewed by an obstetrician or a psychiatrist.",
} as const;

/** Above the line, nobody has followed it up yet. 06:00 UTC = 11:00 on the hospital's clock. */
export const EPDS_POSITIVE: Screening = {
  id: "s1",
  patient_id: "p1",
  pregnancy_id: "pg1",
  instrument: "epds",
  instrument_name: "EPDS",
  mode: "interview",
  language: "en",
  phase: "postnatal",
  completed_at: "2026-12-07T06:00:00Z",
  answers: [
    {
      number: 1,
      question: EPDS.items[0].text,
      answer: "Not at all",
      option_index: 3,
      score: 3,
    },
    {
      number: 2,
      question: EPDS.items[1].text,
      answer: "Yes, most of the time",
      option_index: 0,
      score: 3,
    },
    {
      number: 3,
      question: EPDS.items[2].text,
      answer: "Never",
      option_index: 3,
      score: 0,
    },
  ],
  total_score: 14,
  max_score: 30,
  self_harm_item_score: 0,
  interpretation: { ...INTERPRETATION },
  alert_id: null,
  needs_follow_up: true,
  follow_up_pending: true,
  follow_ups: [],
  submitted_by: { id: "u1", name: "Dr Sana Malik" },
  citation: EPDS.citation,
  notice: EPDS.notice,
  clinical_review: "Not reviewed by an obstetrician or a psychiatrist.",
};

/** A self-harm answer: a High alert was raised. */
export const EPDS_SELF_HARM: Screening = {
  ...EPDS_POSITIVE,
  id: "s2",
  completed_at: "2026-12-06T06:00:00Z",
  answers: [
    {
      number: 10,
      question: "The thought of harming myself has occurred to me",
      answer: "Sometimes",
      option_index: 1,
      score: 2,
    },
  ],
  total_score: 9,
  self_harm_item_score: 2,
  interpretation: {
    ...INTERPRETATION,
    above_threshold: false,
    self_harm_answered: true,
  },
  alert_id: "al1",
};

/** A PHQ-9 total in the moderate band, already followed up. */
export const PHQ_FOLLOWED: Screening = {
  ...EPDS_POSITIVE,
  id: "s3",
  instrument: "phq9",
  instrument_name: "PHQ-9",
  mode: "self",
  phase: "antenatal",
  completed_at: "2026-12-01T06:00:00Z",
  answers: [
    {
      number: 1,
      question: PHQ9.items[0].text,
      answer: "Several days",
      option_index: 1,
      score: 1,
    },
    {
      number: 10,
      question: PHQ9.items[3].text,
      answer: "Somewhat difficult",
      option_index: 1,
      score: null,
    },
  ],
  total_score: 12,
  max_score: 27,
  interpretation: {
    threshold: 10,
    above_threshold: true,
    severity_band: "moderate",
    self_harm_answered: false,
    threshold_source: PHQ9.threshold_note,
    note: "A screening result, not a diagnosis.",
  },
  follow_up_pending: false,
  follow_ups: [
    {
      id: "f1",
      outcome: "referred",
      outcome_display: "Referred",
      note: "Referred to the hospital psychologist.",
      recorded_by: { id: "u1", name: "Dr Sana Malik" },
      created_at: "2026-12-02T06:00:00Z",
    },
  ],
  citation: PHQ9.citation,
  notice: PHQ9.notice,
};

/** Below the line: nothing to follow up. */
export const EPDS_CALM: Screening = {
  ...EPDS_POSITIVE,
  id: "s4",
  completed_at: "2026-11-20T06:00:00Z",
  total_score: 4,
  interpretation: { ...INTERPRETATION, above_threshold: false },
  needs_follow_up: false,
  follow_up_pending: false,
};
