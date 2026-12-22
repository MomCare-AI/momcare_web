import type { AxisBar } from "@/shared/ui/charts";
import type { ReportValue } from "./types";

/**
 * Which counts of a report section may share one chart. Only counts of the
 * same thing do: camps and the people who came to them get a chart each. A
 * section or a count that is not listed is still shown as a number.
 */
const CHARTS: Record<string, { unit: string; keys: Record<string, string> }[]> =
  {
    bands: [
      {
        unit: "Number of bands",
        keys: {
          available: "Available",
          deployed: "Lent out",
          offline: "Offline",
          low_battery: "Low battery",
          recall_pending: "To come back",
          faulty_or_retired: "Faulty or retired",
        },
      },
    ],
    applications: [
      {
        unit: "Number of applications",
        keys: {
          received: "Received",
          approved: "Approved",
          rejected: "Rejected",
          pending: "Pending",
        },
      },
    ],
    camps: [
      {
        unit: "Number of camps",
        keys: { scheduled: "Planned", held: "Held", cancelled: "Cancelled" },
      },
      {
        unit: "People at camps",
        keys: {
          expected_attendance_at_held_camps: "Expected",
          actual_attendance: "Came",
        },
      },
    ],
    screening: [
      {
        unit: "Number of people",
        keys: {
          screened: "Screened",
          out_of_range: "Out of range",
          refer_today: "Refer today",
          referred: "Referred",
          enrolled: "Enrolled",
        },
      },
    ],
    emergencies: [
      {
        unit: "Number of requests",
        keys: {
          requests_received: "Received",
          accepted: "Accepted",
          declined: "Declined",
          handed_to_hospital: "At the hospital",
          still_open: "Still open",
          cancelled: "Cancelled",
        },
      },
    ],
    programmes: [
      {
        unit: "Number of women",
        keys: {
          beneficiaries_active: "Active now",
          beneficiaries_enrolled_in_period: "Joined",
          beneficiaries_exited_in_period: "Left",
        },
      },
    ],
    reach: [
      {
        unit: "Number of women",
        keys: {
          women_reached: "Reached",
          newly_registered: "New",
          camp_walk_ins_screened: "Walk-ins",
        },
      },
    ],
    home_visits: [
      {
        unit: "Number of visits",
        keys: {
          visits: "All visits",
          with_a_danger_sign: "Danger sign",
          ended_in_a_referral: "Referred",
        },
      },
    ],
    referrals: [
      {
        unit: "Number of referrals",
        keys: {
          sent: "Sent",
          still_open: "Still open",
          enrolled_at_a_hospital: "Enrolled",
          not_enrolled: "Not enrolled",
          did_not_attend: "Did not attend",
        },
      },
    ],
  };

export interface ReportChart {
  unit: string;
  bars: AxisBar[];
  /** Counts the server hid. They have no bar, so the chart says so. */
  hidden: string[];
}

/**
 * The charts a section can be drawn as. A hidden count ("<5", "withheld") gets
 * no bar: its height would be a guess. A chart needs at least two counts above
 * zero: one bar beside empty slots says less than the numbers listed under it.
 */
export function chartsOf(
  section: string,
  data: { [key: string]: ReportValue }
): ReportChart[] {
  return (CHARTS[section] ?? []).flatMap(({ unit, keys }) => {
    const sent = Object.entries(keys).filter(([key]) => key in data);
    const known = sent.filter(([key]) => typeof data[key] === "number");
    if (known.filter(([key]) => (data[key] as number) > 0).length < 2)
      return [];
    return [
      {
        unit,
        bars: known.map(([key, label]) => ({
          key,
          label,
          parts: [{ key: "n", value: data[key] as number }],
        })),
        hidden: sent
          .filter(([key]) => typeof data[key] === "string")
          .map(([, label]) => label),
      },
    ];
  });
}
