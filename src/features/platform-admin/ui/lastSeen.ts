import type { AxisBar } from "@/shared/ui/charts";

const DAY = 86_400_000;

const STEPS = [
  { key: "day", label: "Today", title: "In the last 24 hours", under: DAY },
  { key: "week", label: "This week", title: "1 to 7 days ago", under: 7 * DAY },
  {
    key: "month",
    label: "This month",
    title: "7 to 30 days ago",
    under: 30 * DAY,
  },
  {
    key: "older",
    label: "Earlier",
    title: "More than 30 days ago",
    under: Infinity,
  },
];

/** How long ago each account signed in, counted at the moment the list was read. */
export function lastSeenBars(
  rows: { last_login: string | null; is_active: boolean }[],
  now: number
): AxisBar[] {
  const step = (iso: string | null) =>
    iso === null
      ? "never"
      : STEPS.find((x) => now - new Date(iso).getTime() < x.under)!.key;
  return [
    ...STEPS,
    { key: "never", label: "Never", title: "Never signed in" },
  ].map(({ key, label, title }) => {
    const here = rows.filter((row) => step(row.last_login) === key);
    const open = here.filter((row) => row.is_active).length;
    return {
      key,
      label,
      title,
      parts: [
        { key: "open", value: open },
        { key: "off", value: here.length - open },
      ],
    };
  });
}
