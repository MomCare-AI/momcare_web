/**
 * A failed load must never read as an empty record: "No readings" tells a
 * clinician the mother has nothing recorded (found 11 Dec 2026).
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  useReadings,
  useReadingStatistics,
  useRiskHistory,
} from "@/features/monitoring/hooks/useMonitoring";
import { useDataBounds } from "@/features/data-bounds/hooks/useDataBounds";
import type { EffectiveBound } from "@/features/data-bounds/types";
import type { RiskAssessment, VitalReading } from "@/features/monitoring/types";
import { usePatient } from "../hooks/usePatients";
import { PatientReadingsPanel } from "./PatientReadingsPanel";

vi.mock("@/features/monitoring/hooks/useMonitoring", () => ({
  useReadings: vi.fn(),
  useReadingStatistics: vi.fn(),
  useRiskHistory: vi.fn(),
}));
vi.mock("../hooks/usePatients", () => ({ usePatient: vi.fn() }));
vi.mock("@/features/data-bounds/hooks/useDataBounds", () => ({
  useDataBounds: vi.fn(),
}));
vi.mock("./AISummaryPanel", () => ({ AISummaryPanel: () => null }));
vi.mock("./PatientQuickLogPanel", () => ({ PatientQuickLogPanel: () => null }));
vi.mock("./AverageVitalSummary", () => ({ AverageVitalSummary: () => null }));
vi.mock("./VitalTrendGrid", () => ({ VitalTrendGrid: () => null }));
vi.mock("./AddReadingModal", () => ({ AddReadingModal: () => null }));
// The real series list and colours; the chart itself reports what it was
// asked to draw.
vi.mock("@/features/monitoring/components/VitalsChart", async (actual) => ({
  ...(await actual<
    typeof import("@/features/monitoring/components/VitalsChart")
  >()),
  VitalsChart: (p: { metric: string; visible?: Record<string, boolean> }) => (
    <div
      data-testid="chart"
      data-metric={p.metric}
      data-visible={JSON.stringify(p.visible ?? null)}
    />
  ),
}));

afterEach(cleanup);

function readings(state: object) {
  vi.mocked(useReadings).mockReturnValue(
    state as unknown as ReturnType<typeof useReadings>
  );
  vi.mocked(useReadingStatistics).mockReturnValue({
    data: undefined,
  } as unknown as ReturnType<typeof useReadingStatistics>);
  vi.mocked(useRiskHistory).mockReturnValue({
    data: undefined,
  } as unknown as ReturnType<typeof useRiskHistory>);
  vi.mocked(usePatient).mockReturnValue({
    data: undefined,
  } as unknown as ReturnType<typeof usePatient>);
  vi.mocked(useDataBounds).mockReturnValue({
    data: { results: [] },
    isError: false,
  } as unknown as ReturnType<typeof useDataBounds>);
}

function reading(id: string, vitals: Partial<VitalReading>): VitalReading {
  return {
    id,
    age: null,
    systolic_bp: null,
    diastolic_bp: null,
    heart_rate: null,
    body_temp_f: null,
    hemoglobin: null,
    blood_glucose: null,
    stress_score: null,
    phys_activity_score: null,
    source: "manual",
    source_display: "Manual",
    recorded_at: new Date().toISOString(),
    device: null,
    ...vitals,
  } as VitalReading;
}

const SYSTOLIC: EffectiveBound = {
  metric: "systolic_bp",
  label: "Systolic blood pressure",
  unit: "mmHg",
  normal_min: 100,
  normal_max: 139,
  severe_low: 90,
  severe_high: 160,
  severe_high_operator: ">=",
  platform_normal_min: 100,
  platform_normal_max: 139,
  source_level: "platform",
  is_custom: false,
  updated_at: null,
  updated_by_name: null,
} as EffectiveBound;

/** Three readings: one the model scored High, one it did not score with a
 *  systolic above the normal range, one with nothing a range can judge. */
function threeReadings(bounds: object) {
  const scored = reading("r1", { systolic_bp: "118", diastolic_bp: "76" });
  readings({
    data: {
      results: [
        scored,
        reading("r2", { systolic_bp: "150" }),
        reading("r3", { stress_score: "4" }),
      ],
    },
    isPending: false,
    isError: false,
  });
  vi.mocked(useRiskHistory).mockReturnValue({
    data: {
      current: null,
      history: [
        { id: "a1", final_risk_level: "high", reading: scored },
      ] as unknown as RiskAssessment[],
    },
  } as unknown as ReturnType<typeof useRiskHistory>);
  vi.mocked(useDataBounds).mockReturnValue(
    bounds as unknown as ReturnType<typeof useDataBounds>
  );
}

const rowOf = (n: number) => within(screen.getAllByRole("row")[n]);

const panel = (
  <PatientReadingsPanel
    patientId="p1"
    patientLocationName="Main"
    pregnancyId="preg1"
    patientName="Ayesha"
  />
);

describe("the readings card", () => {
  it("says the readings could not be loaded, never that there are none", () => {
    readings({ data: undefined, isPending: false, isError: true });
    render(panel);
    screen.getByText("Readings could not be loaded");
    expect(screen.queryByText("No readings in this range")).toBeNull();
  });

  it("still says there are none when the load worked and none are in range", () => {
    readings({ data: { results: [] }, isPending: false, isError: false });
    render(panel);
    screen.getByText("No readings in this range");
  });
});

describe("the risk level column", () => {
  it("shows the model's level, a ranges level, or Not assessed, never a guess", () => {
    threeReadings({ data: { results: [SYSTOLIC] }, isError: false });
    render(panel);
    screen.getByRole("columnheader", { name: "Risk level" });
    rowOf(1).getByText("High");
    // 150 is past the normal 139 but under the urgent 160: medium, and it
    // says it came from the ranges, not from the model.
    rowOf(2).getByText("Medium · ranges");
    rowOf(3).getByText("Not assessed");
  });

  it("says the ranges are unavailable when they could not be loaded", () => {
    threeReadings({ data: undefined, isError: true });
    render(panel);
    rowOf(1).getByText("High");
    rowOf(2).getByText("Ranges unavailable");
    rowOf(3).getByText("Ranges unavailable");
    expect(screen.queryByText("Not assessed")).toBeNull();
  });
});

describe("the graph", () => {
  const drawnAsked = () =>
    JSON.parse(screen.getByTestId("chart").dataset.visible ?? "null");

  it("draws every vital on one graph, the ones on blood pressure's scale ticked", () => {
    readings({
      data: {
        results: [
          reading("r1", {
            systolic_bp: "150",
            diastolic_bp: "95",
            heart_rate: "90",
            blood_glucose: "110",
          }),
          reading("r2", { hemoglobin: "11.2", stress_score: "6" }),
        ],
      },
      isPending: false,
      isError: false,
    });
    render(panel);
    fireEvent.click(screen.getByRole("button", { name: "Chart view" }));

    expect(screen.getByTestId("chart").dataset.metric).toBe("all");
    const box = (name: string) =>
      screen.getByRole("checkbox", { name }) as HTMLInputElement;
    expect(box("Systolic").checked).toBe(true);
    expect(box("Diastolic").checked).toBe(true);
    expect(box("Heart rate").checked).toBe(true);
    expect(box("Blood glucose").checked).toBe(true);
    expect(box("Hemoglobin").checked).toBe(false);
    expect(box("Stress score").checked).toBe(false);
    // A vital with no reading in the range gets no box at all.
    expect(screen.queryByRole("checkbox", { name: "Temperature" })).toBeNull();
    screen.getByText(/Some vitals sit low on this scale/);

    fireEvent.click(box("Hemoglobin"));
    expect(box("Hemoglobin").checked).toBe(true);
    expect(drawnAsked().hemoglobin).toBe(true);
    fireEvent.click(box("Systolic"));
    expect(drawnAsked().systolic).toBe(false);
  });

  it("gives a box only to the lines with a reading in range", () => {
    readings({
      data: {
        results: [
          reading("r1", {
            systolic_bp: "150",
            diastolic_bp: "95",
            heart_rate: "90",
          }),
        ],
      },
      isPending: false,
      isError: false,
    });
    render(panel);
    fireEvent.click(screen.getByRole("button", { name: "Chart view" }));
    // Only blood pressure and heart rate were measured: on "All vitals" those
    // three lines have boxes, and there is no small-scale note.
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.queryByText(/Some vitals sit low/)).toBeNull();
  });
});
