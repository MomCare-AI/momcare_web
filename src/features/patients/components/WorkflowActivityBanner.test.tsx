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

describe("the care message tiles", () => {
  const withMessages = (open?: number | null, overdue?: number | null) =>
    render(
      <WorkflowActivityBanner
        activeTab="patients"
        onSelect={() => {}}
        requestsCount={0}
        careMessagesOpen={open}
        careMessagesOverdue={overdue}
      />
    );

  it("shows messages waiting and overdue, each opening the inbox", () => {
    withMessages(5, 2);
    const waiting = screen.getByText("Messages waiting").closest("a");
    expect(waiting?.getAttribute("href")).toBe("/dashboard/messages");
    expect(waiting?.textContent).toContain("5");
    const overdue = screen.getByText("Overdue").closest("a");
    expect(overdue?.getAttribute("href")).toBe(
      "/dashboard/messages?status=overdue"
    );
    expect(overdue?.textContent).toContain("2");
  });

  it("shows a zero, which is a real answer", () => {
    withMessages(0, 0);
    expect(
      screen.getByText("Messages waiting").closest("a")?.textContent
    ).toContain("0");
  });

  it("hides both when the switch is off (null) or the backend predates them", () => {
    withMessages(null, null);
    expect(screen.queryByText("Messages waiting")).toBeNull();
    expect(screen.queryByText("Overdue")).toBeNull();
    cleanup();
    withMessages(undefined, undefined);
    expect(screen.queryByText("Messages waiting")).toBeNull();
  });
});
