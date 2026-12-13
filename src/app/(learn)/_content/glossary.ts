import type { GlossaryTerm } from "./types";

/**
 * One page per term. Definitions are general and name their source; the
 * "In MomCare" section says only what the platform actually does.
 */
export const GLOSSARY: GlossaryTerm[] = [
  {
    slug: "preeclampsia",
    term: "Preeclampsia",
    title: "What Is Preeclampsia? Definition and Blood Pressure Lines",
    h1: "Preeclampsia",
    description:
      "Preeclampsia is new high blood pressure (140/90 mmHg or above) after 20 weeks of pregnancy with protein in the urine or signs of organ involvement.",
    summary:
      "Preeclampsia is a pregnancy disorder in which blood pressure rises to 140/90 mmHg or above after 20 weeks of pregnancy, together with protein in the urine or signs that organs such as the kidneys, liver or brain are affected. A blood pressure of 160/110 mmHg or above is a severe feature (ACOG Practice Bulletin 222, 2020).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "MomCare does not diagnose preeclampsia. Its guideline safety net scores a blood pressure of 140/90 or above as Medium and 160/110 or above as High, and an antenatal visit shows protein in the urine with a blood pressure of 140/90 or above as a flag for the clinician. See [remote blood pressure monitoring for preeclampsia risk](/preeclampsia-remote-bp-monitoring).",
        ],
      },
    ],
    sources: [
      "ACOG Practice Bulletin No. 222, Gestational Hypertension and Preeclampsia. Obstet Gynecol 2020;135(6):e237-e260.",
    ],
    related: [
      {
        path: "/preeclampsia-remote-bp-monitoring",
        anchor: "remote blood pressure monitoring",
      },
      {
        path: "/glossary/maternal-early-warning-score",
        anchor: "maternal early warning score",
      },
    ],
  },
  {
    slug: "gestational-age",
    term: "Gestational age",
    title: "Gestational Age: Definition and How It Is Calculated",
    h1: "Gestational age",
    description:
      "Gestational age is how far a pregnancy has progressed, in weeks and days, counted from the first day of the last menstrual period.",
    summary:
      "Gestational age is how far along a pregnancy is, given in completed weeks and days and counted from the first day of the last menstrual period. A full-term pregnancy is about 40 weeks (280 days).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "Gestational age is worked out from the [estimated due date](/glossary/estimated-due-date) whenever it is shown, never stored, so it can never go stale. It is frozen at the birth.",
        ],
      },
    ],
    related: [
      { path: "/glossary/estimated-due-date", anchor: "estimated due date" },
      {
        path: "/who-8-contact-anc-schedule",
        anchor: "the WHO 8-contact antenatal schedule",
      },
    ],
  },
  {
    slug: "estimated-due-date",
    term: "Estimated due date (EDD)",
    title: "Estimated Due Date (EDD): Definition",
    h1: "Estimated due date (EDD)",
    description:
      "The estimated due date is the expected date of birth, 280 days after the first day of the last menstrual period or set by an ultrasound scan.",
    summary:
      "The estimated due date (EDD) is the expected date of birth: 280 days (40 weeks) after the first day of the last menstrual period, or a date set from an early ultrasound scan. Only a small share of babies are born on their exact due date.",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "The EDD recorded on a pregnancy drives [gestational age](/glossary/gestational-age), the antenatal contact schedule and her app's weekly guidance.",
        ],
      },
    ],
    related: [
      { path: "/glossary/gestational-age", anchor: "gestational age" },
      {
        path: "/who-8-contact-anc-schedule",
        anchor: "antenatal contact schedule",
      },
    ],
  },
  {
    slug: "epds",
    term: "EPDS (Edinburgh Postnatal Depression Scale)",
    title: "EPDS: Edinburgh Postnatal Depression Scale Explained",
    h1: "EPDS (Edinburgh Postnatal Depression Scale)",
    description:
      "The EPDS is a 10-question self-report screening questionnaire for depression during pregnancy and after birth, scored from 0 to 30.",
    summary:
      "The Edinburgh Postnatal Depression Scale (EPDS) is a 10-question questionnaire a woman answers about the past seven days, used to screen for depression in pregnancy and after birth. Each answer scores 0 to 3, for a total of 0 to 30 (Cox, Holden and Sagovsky, 1987). It is a screening tool, not a diagnosis.",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "A total of 13 or more opens a follow-up for clinicians, and any answer above zero on question 10 (self-harm) raises a High alert. See [perinatal depression screening](/epds-screening-software).",
        ],
      },
    ],
    sources: [
      "Cox JL, Holden JM, Sagovsky R. Br J Psychiatry 1987;150:782-786.",
    ],
    related: [
      { path: "/epds-screening-software", anchor: "EPDS and PHQ-9 screening" },
      { path: "/glossary/phq-9", anchor: "PHQ-9" },
    ],
  },
  {
    slug: "phq-9",
    term: "PHQ-9",
    title: "PHQ-9 Depression Questionnaire Explained",
    h1: "PHQ-9",
    description:
      "The PHQ-9 is a nine-question depression questionnaire scored from 0 to 27, covering the past two weeks.",
    summary:
      "The PHQ-9 (Patient Health Questionnaire-9) is a nine-question questionnaire about the past two weeks, used to screen for depression and measure its severity. Each answer scores 0 to 3, for a total of 0 to 27 (Kroenke, Spitzer and Williams, 2001).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "A total of 10 or more opens a follow-up for clinicians, and any answer above zero on question 9 raises a High alert. See [perinatal depression screening](/epds-screening-software).",
        ],
      },
    ],
    sources: [
      "Kroenke K, Spitzer RL, Williams JB. J Gen Intern Med 2001;16(9):606-613.",
    ],
    related: [
      { path: "/epds-screening-software", anchor: "EPDS and PHQ-9 screening" },
      { path: "/glossary/epds", anchor: "EPDS" },
    ],
  },
  {
    slug: "antenatal-care-contact",
    term: "Antenatal care contact",
    title: "Antenatal Care Contact: The WHO 8-Contact Model",
    h1: "Antenatal care contact",
    description:
      "WHO's 2016 antenatal care model recommends eight contacts between a pregnant woman and a health worker, the first by 12 weeks.",
    summary:
      'An antenatal care contact is a meeting between a pregnant woman and a health worker. WHO\'s 2016 guidance uses "contact" instead of "visit" and recommends at least eight: the first by 12 weeks, then at 20, 26, 30, 34, 36, 38 and 40 weeks.',
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "Each contact's status (due, overdue, missed) is worked out from the due date and recorded visits. See [the WHO 8-contact antenatal schedule tracker](/who-8-contact-anc-schedule).",
        ],
      },
    ],
    sources: [
      "WHO recommendations on antenatal care for a positive pregnancy experience. Geneva, 2016.",
    ],
    related: [
      {
        path: "/who-8-contact-anc-schedule",
        anchor: "WHO 8-contact schedule tracker",
      },
      { path: "/glossary/estimated-due-date", anchor: "estimated due date" },
    ],
  },
  {
    slug: "postpartum-haemorrhage",
    term: "Postpartum haemorrhage (PPH)",
    title: "Postpartum Haemorrhage (PPH): Definition",
    h1: "Postpartum haemorrhage (PPH)",
    description:
      "Postpartum haemorrhage is blood loss of 500 ml or more within 24 hours after birth, one of the leading causes of maternal death worldwide.",
    summary:
      "Postpartum haemorrhage (PPH) is heavy bleeding after birth, defined by WHO as blood loss of 500 ml or more within 24 hours. It is one of the leading causes of maternal death worldwide.",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "A previous PPH is recorded in her obstetric history and shown to clinicians. The risk engine does not read obstetric history, by design. After the birth, heavy bleeding is one of the danger signs she can report in her app, which raises an alert. See [postnatal care in MomCare](/faq/does-momcare-cover-postnatal-care).",
        ],
      },
    ],
    sources: [
      "WHO recommendations for the prevention and treatment of postpartum haemorrhage. Geneva, 2012.",
    ],
    related: [
      {
        path: "/faq/does-momcare-cover-postnatal-care",
        anchor: "postnatal care in MomCare",
      },
    ],
  },
  {
    slug: "gestational-diabetes",
    term: "Gestational diabetes",
    title: "Gestational Diabetes: Definition and Screening",
    h1: "Gestational diabetes",
    description:
      "Gestational diabetes is high blood sugar first recognised during pregnancy, usually screened for at 24 to 28 weeks.",
    summary:
      "Gestational diabetes is raised blood sugar first recognised during pregnancy. Women are usually screened at 24 to 28 weeks. Treatment targets in pregnancy are a fasting glucose below 95 mg/dL, below 140 mg/dL one hour after a meal, and below 120 mg/dL two hours after (American Diabetes Association).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "A clinical reminder prompts gestational diabetes screening on the antenatal schedule; it shows a glucose value but never orders a test. The safety net checks glucose readings against the targets above. See [the WHO 8-contact antenatal schedule](/who-8-contact-anc-schedule).",
        ],
      },
    ],
    sources: [
      "American Diabetes Association, Standards of Care in Diabetes, section 15 (Management of Diabetes in Pregnancy).",
    ],
    related: [
      {
        path: "/who-8-contact-anc-schedule",
        anchor: "antenatal schedule and reminders",
      },
      {
        path: "/preeclampsia-remote-bp-monitoring",
        anchor: "how readings are scored",
      },
    ],
  },
  {
    slug: "anaemia-in-pregnancy",
    term: "Anaemia in pregnancy",
    title: "Anaemia in Pregnancy: WHO Haemoglobin Cut-offs",
    h1: "Anaemia in pregnancy",
    description:
      "WHO (2024) defines anaemia in pregnancy as haemoglobin below 11.0 g/dL in the first and third trimesters and below 10.5 g/dL in the second; below 7.0 g/dL is severe.",
    summary:
      "Anaemia in pregnancy means too little haemoglobin in the blood. WHO's 2024 guideline sets the line at 11.0 g/dL in the first and third trimesters and 10.5 g/dL in the second trimester; haemoglobin below 7.0 g/dL is severe anaemia.",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "The safety net uses these WHO lines for every haemoglobin value, which is carried forward until her next test. The ANC indicator report counts anaemia at her first haemoglobin test. See [how readings are scored](/preeclampsia-remote-bp-monitoring).",
        ],
      },
    ],
    sources: [
      "WHO. Guideline on haemoglobin cutoffs to define anaemia in individuals and populations. Geneva, 2024.",
    ],
    related: [
      {
        path: "/preeclampsia-remote-bp-monitoring",
        anchor: "how readings are scored",
      },
      { path: "/who-8-contact-anc-schedule", anchor: "ANC indicators" },
    ],
  },
  {
    slug: "fetal-movements",
    term: "Fetal movements",
    title: "Fetal Movements: Why There Is No Kick-Count Number",
    h1: "Fetal movements",
    description:
      "Fetal movements are the baby's kicks and rolls a mother feels. Guidance asks her to know her baby's own pattern and report reduced movements, not to count to a fixed number.",
    summary:
      "Fetal movements are the kicks, rolls and flutters a mother feels from her baby. Current guidance (WHO 2016, RCOG Green-top Guideline 57) does not set a fixed number of kicks; a mother should know her own baby's pattern and contact her maternity team the same day if movements are reduced.",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "Her app has a baby-movement log from 24 weeks that is deliberately not a kick counter. Marking movements as less than usual, or none, raises a High alert for her care team at once. See [whether a patient can enter her own readings](/faq/can-a-patient-enter-her-own-readings).",
        ],
      },
    ],
    sources: [
      "WHO recommendations on antenatal care for a positive pregnancy experience. Geneva, 2016.",
      "RCOG Green-top Guideline No. 57, Reduced Fetal Movements.",
    ],
    related: [
      {
        path: "/faq/can-a-patient-enter-her-own-readings",
        anchor: "what a patient can report",
      },
      {
        path: "/remote-pregnancy-monitoring",
        anchor: "remote pregnancy monitoring",
      },
    ],
  },
  {
    slug: "pregnancy-weight-gain",
    term: "Pregnancy weight gain",
    title: "Recommended Pregnancy Weight Gain by BMI (IOM 2009)",
    h1: "Pregnancy weight gain",
    description:
      "IOM 2009 recommends a total pregnancy weight gain of 12.5-18 kg when underweight, 11.5-16 kg at a normal BMI, 7-11.5 kg when overweight and 5-9 kg with obesity.",
    summary:
      "The Institute of Medicine (2009) recommends a total weight gain in pregnancy that depends on BMI before pregnancy: 12.5 to 18 kg if underweight, 11.5 to 16 kg at a normal BMI, 7 to 11.5 kg if overweight, and 5 to 9 kg with obesity (single pregnancies).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "Antenatal visits record her weight, and her gain is shown against the IOM range for her pre-pregnancy BMI. The shape of the band between visits is a labelled design choice, not part of the IOM guidance. See [antenatal visits](/who-8-contact-anc-schedule).",
        ],
      },
    ],
    sources: [
      "Institute of Medicine. Weight Gain During Pregnancy: Reexamining the Guidelines. 2009.",
    ],
    related: [
      { path: "/who-8-contact-anc-schedule", anchor: "antenatal visits" },
    ],
  },
  {
    slug: "maternal-early-warning-score",
    term: "Maternal early warning score",
    title: "Maternal Early Warning Score (MEOWS, MERC) Explained",
    h1: "Maternal early warning score",
    description:
      "A maternal early warning score (MEOWS) or criteria (MERC) is a set of vital-sign trigger lines that prompts urgent review of a pregnant or postnatal woman.",
    summary:
      "A maternal early warning system turns vital signs into triggers: when a value crosses a set line, such as a very high blood pressure, a low oxygen level or a fast breathing rate, the woman is reviewed urgently. Common versions are the Modified Early Obstetric Warning Score (MEOWS) and the Maternal Early Warning Criteria (MERC, Mhyre et al., 2014).",
    sections: [
      {
        heading: "In MomCare",
        paragraphs: [
          "MomCare's guideline safety net takes its heart rate, breathing rate, temperature and oxygen lines from MEOWS and MERC, and its blood pressure lines from ACOG Practice Bulletin 222. A crossed line raises the reading's risk level and an alert that follows [the escalation ladder](/pregnancy-alert-escalation).",
        ],
      },
    ],
    sources: [
      "Mhyre JM et al. The maternal early warning criteria. Obstet Gynecol 2014;124(4):782-786.",
      "Friedman AM et al. Implementing obstetric early warning systems. AJP Rep 2018;8(2):e79-e84.",
    ],
    related: [
      {
        path: "/pregnancy-alert-escalation",
        anchor: "pregnancy alert escalation",
      },
      {
        path: "/preeclampsia-remote-bp-monitoring",
        anchor: "how readings are scored",
      },
    ],
  },
];

export function termBySlug(slug: string): GlossaryTerm | undefined {
  return GLOSSARY.find((t) => t.slug === slug);
}
