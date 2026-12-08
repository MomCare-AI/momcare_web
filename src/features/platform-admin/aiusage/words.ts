/** The usage log's feature codes, in plain words. */
export const FEATURES: { value: string; label: string }[] = [
  { value: "summary", label: "Patient summary" },
  { value: "reading_advice", label: "Reading advice" },
  { value: "note_enhance", label: "Note enhancement" },
  { value: "care_plan", label: "Care plan" },
  { value: "care_plan_research", label: "Care plan research" },
  { value: "population_insight", label: "Population insight" },
  { value: "meal_photo", label: "Meal photo" },
  { value: "template_enhance", label: "Template enhancement" },
  { value: "unattributed", label: "Not attributed" },
];

export const GROUPS = [
  { value: "day", label: "Day" },
  { value: "organization", label: "Hospital" },
  { value: "feature", label: "Feature" },
  { value: "model", label: "Model" },
] as const;

export const num = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("en-US");

/** The provider's own figure; "None reported" is not zero. */
export const usd = (cost: string | null) =>
  cost === null
    ? "None reported"
    : `US$ ${Number(cost).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export const ms = (n: number | null) => (n === null ? "—" : `${num(n)} ms`);
