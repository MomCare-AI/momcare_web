/**
 * A failed load must never read as an empty record: "No readings" tells a
 * clinician the mother has nothing recorded (found 11 Dec 2026).
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  useReadings,
  useReadingStatistics,
  useRiskHistory,
} from "@/features/monitoring/hooks/useMonitoring";
import { usePatient } from "../hooks/usePatients";
import { PatientReadingsPanel } from "./PatientReadingsPanel";

vi.mock("@/features/monitoring/hooks/useMonitoring", () => ({
  useReadings: vi.fn(),
  useReadingStatistics: vi.fn(),
  useRiskHistory: vi.fn(),
}));
vi.mock("../hooks/usePatients", () => ({ usePatient: vi.fn() }));
vi.mock("./AISummaryPanel", () => ({ AISummaryPanel: () => null }));
vi.mock("./PatientQuickLogPanel", () => ({ PatientQuickLogPanel: () => null }));
vi.mock("./AverageVitalSummary", () => ({ AverageVitalSummary: () => null }));
vi.mock("./VitalTrendGrid", () => ({ VitalTrendGrid: () => null }));
vi.mock("./AddReadingModal", () => ({ AddReadingModal: () => null }));
vi.mock("@/features/monitoring/components/VitalsChart", () => ({
  VitalsChart: () => null,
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
}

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
