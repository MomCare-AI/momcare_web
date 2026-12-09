import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { PatientTabs } from "./PatientTabs";
import type { PatientTab } from "./patientTabGroups";

afterEach(() => {
  cleanup();
});

function Harness({
  start = "overview",
  isClinician = true,
}: {
  start?: PatientTab;
  isClinician?: boolean;
}) {
  const [tab, setTab] = useState<PatientTab>(start);
  return (
    <>
      <PatientTabs tab={tab} onSelect={setTab} ctx={{ isClinician }} />
      <output data-testid="tab">{tab}</output>
    </>
  );
}

const open = () => screen.getByTestId("tab").textContent;
const groups = () =>
  screen.getByRole("navigation", { name: "Patient sections" });
const current = (nav: HTMLElement) =>
  within(nav)
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-current") === "page")
    .map((b) => b.textContent);

describe("the patient record's tabs", () => {
  it("shows six groups and, for a group with several pages, a second row of its pages", () => {
    render(<Harness start="labs" />);
    expect(within(groups()).getAllByRole("button")).toHaveLength(6);
    expect(current(groups())).toEqual(["Records"]);
    const pages = screen.getByRole("navigation", { name: "Records pages" });
    expect(
      within(pages)
        .getAllByRole("button")
        .map((b) => b.textContent)
    ).toEqual([
      "Lab reports",
      "Documents",
      "Clinical Notes",
      "Instructions",
      "Printouts",
    ]);
    expect(current(pages)).toEqual(["Lab reports"]);
  });

  it("has no second row on the overview", () => {
    render(<Harness />);
    expect(screen.queryByRole("navigation", { name: /pages$/ })).toBeNull();
    expect(current(groups())).toEqual(["Overview"]);
  });

  it("opens a group on its first page, then on the page last used in it", () => {
    render(<Harness />);
    fireEvent.click(within(groups()).getByRole("button", { name: "Records" }));
    expect(open()).toBe("labs");
    fireEvent.click(screen.getByRole("button", { name: "Clinical Notes" }));
    expect(open()).toBe("notes");
    fireEvent.click(
      within(groups()).getByRole("button", { name: "Monitoring" })
    );
    expect(open()).toBe("readings");
    fireEvent.click(within(groups()).getByRole("button", { name: "Records" }));
    expect(open()).toBe("notes");
  });

  it("clicking the open group changes nothing", () => {
    render(<Harness start="documents" />);
    fireEvent.click(within(groups()).getByRole("button", { name: "Records" }));
    expect(open()).toBe("documents");
  });

  it("opens straight on the group of a page reached by link", () => {
    render(<Harness start="medicines" />);
    expect(current(groups())).toEqual(["Pregnancy care"]);
    expect(
      current(screen.getByRole("navigation", { name: "Pregnancy care pages" }))
    ).toEqual(["Medicines"]);
  });

  it("shows mood screening to a clinician only", () => {
    const { unmount } = render(<Harness start="postnatal" />);
    const withMood = screen.getByRole("navigation", {
      name: "Birth & after pages",
    });
    expect(
      within(withMood).getByRole("button", { name: "Mood screening" })
    ).toBeTruthy();
    unmount();
    render(<Harness start="postnatal" isClinician={false} />);
    const without = screen.getByRole("navigation", {
      name: "Birth & after pages",
    });
    expect(
      within(without).queryByRole("button", { name: "Mood screening" })
    ).toBeNull();
  });
});
