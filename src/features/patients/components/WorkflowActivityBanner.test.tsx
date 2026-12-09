import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { WorkflowActivityBanner } from "./WorkflowActivityBanner";

// The bell reads alerts from the server; not what these tests are about.
vi.mock("@/features/alerts/components/AlertBell", () => ({
  AlertBell: () => null,
}));

afterEach(cleanup);

function banner(showingInactive = false) {
  render(
    <WorkflowActivityBanner
      activeTab="patients"
      onSelect={() => {}}
      requestsCount={0}
      rosterPatients={6}
      activePatients={6}
      inactivePatients={4}
      showingInactive={showingInactive}
    />
  );
}

const tile = (label: string) =>
  screen.getByText(label).closest("a, div.mc-kpi-tile");

describe("the Overview's patient tiles", () => {
  it("counts the active patients under All Patients, the list it opens", () => {
    banner();
    expect(tile("All Patients")?.textContent).toContain("6");
  });

  it("opens the deactivated patients from the Inactive Patients tile", () => {
    banner();
    const inactive = tile("Inactive Patients");
    expect(inactive?.tagName).toBe("A");
    expect(inactive?.getAttribute("href")).toBe("/dashboard?status=inactive");
    expect(inactive?.textContent).toContain("4");
  });

  it("marks the Inactive tile, not All Patients, while that list is shown", () => {
    banner(true);
    expect(tile("Inactive Patients")?.className).toContain(
      "mc-kpi-tile-selected"
    );
    expect(tile("All Patients")?.className).not.toContain(
      "mc-kpi-tile-selected"
    );
  });

  it("marks All Patients by default", () => {
    banner();
    expect(tile("All Patients")?.className).toContain("mc-kpi-tile-selected");
    expect(tile("Inactive Patients")?.className).not.toContain(
      "mc-kpi-tile-selected"
    );
  });
});
