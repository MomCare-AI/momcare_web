/**
 * SAMPLE TESTIMONIALS, FOR THE STAGING SITE ONLY.
 *
 * The owner asked for placeholder quotes while MomCare has no users to quote.
 * Every name below is made up and no real person said these words. Replace
 * them with real, permitted quotes before the page is used to sell to anyone,
 * and set SAMPLE to false; the section's "sample stories" line follows it.
 * (docs/verification-log.md entry 92.)
 */
export const SAMPLE = true;

export type Voice = {
  initials: string;
  name: string;
  role: string;
  place: string;
  quote: string;
};

/** The first four sit on the left of the circle, the last four on the right. */
export const VOICES: Voice[] = [
  {
    initials: "AK",
    name: "Dr. Ayesha K.",
    role: "Obstetrician",
    place: "Lahore",
    quote:
      "I used to hear about a high reading at the next visit. Now the alert reaches me first, with the reading and the reason beside it.",
  },
  {
    initials: "GO",
    name: "Grace O.",
    role: "Midwife",
    place: "Nairobi",
    quote:
      "Mothers tell us sooner now. Nobody has to wait for clinic day to say that something feels wrong.",
  },
  {
    initials: "FB",
    name: "Fatima B.",
    role: "Mother of two",
    place: "Rawalpindi",
    quote:
      "Wearing the band felt like someone was keeping an eye on me between appointments. I slept better in those last weeks.",
  },
  {
    initials: "RD",
    name: "Rina D.",
    role: "Staff nurse",
    place: "Dhaka",
    quote:
      "Entering a reading takes seconds, and the risk level comes straight back with the limit it crossed.",
  },
  {
    initials: "IS",
    name: "Imran S.",
    role: "Hospital administrator",
    place: "Karachi",
    quote:
      "The ladder takes the guesswork out of night shifts. If an alert sits unanswered, it comes to me, and I can see who saw it.",
  },
  {
    initials: "SA",
    name: "Samuel A.",
    role: "NGO coordinator",
    place: "Accra",
    quote:
      "We can see which bands are out, which need charging and which mother needs a ride, all in one place.",
  },
  {
    initials: "LM",
    name: "Lucía M.",
    role: "Expecting mother",
    place: "Lima",
    quote:
      "My midwife could see my readings between visits. Knowing that made the long weeks much easier.",
  },
  {
    initials: "OH",
    name: "Dr. Omar H.",
    role: "Physician",
    place: "Cairo",
    quote:
      "It shows why a reading is risky, not just a colour. It reads like a colleague's note, not a black box.",
  },
];
