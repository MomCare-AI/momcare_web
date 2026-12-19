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
      inactivePatients={4}
      showingInactive={showingInactive}
    />
  );
}

const tile = (label: string) =>
  screen.getByText(label).closest("a, div.mc-kpi-tile");
const inactiveLink = () => screen.getByText("Inactive patients").closest("a");

describe("the Overview's patient tiles", () => {
  it("counts the active patients under All Patients, the list it opens", () => {
    banner();
    expect(tile("All Patients")?.textContent).toContain("6");
  });

  it("opens the deactivated patients from the Inactive patients link", () => {
    banner();
    const inactive = inactiveLink();
    expect(inactive?.getAttribute("href")).toBe("/dashboard?status=inactive");
    expect(inactive?.textContent).toContain("4");
  });

  it("has no separate Active Patients tile: All Patients already carries that count", () => {
    banner();
    expect(screen.queryByText("Active Patients")).toBeNull();
  });

  it("marks the Inactive link, not All Patients, while that list is shown", () => {
    banner(true);
    expect(inactiveLink()?.className).toContain("mc-roster-link-selected");
    expect(inactiveLink()?.getAttribute("aria-current")).toBe("page");
    expect(tile("All Patients")?.className).not.toContain(
      "mc-kpi-tile-selected"
    );
  });

  it("marks All Patients by default", () => {
    banner();
    expect(tile("All Patients")?.className).toContain("mc-kpi-tile-selected");
    expect(inactiveLink()?.className).not.toContain("mc-roster-link-selected");
  });
});
