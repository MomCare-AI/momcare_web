import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { NO_READING, REPORT } from "../testing/symptoms";
import { SymptomReportsList } from "./SymptomReportsList";

resetNgoTestState();

const LIST = "GET /api/symptom-reports/";

describe("symptom reports", () => {
  it("shows what she reported, her reading at the time, and the alert it raised", async () => {
    stubNgoApi({ [LIST]: { body: page([REPORT]) } });
    renderWithClient(<SymptomReportsList />);
    expect(
      await screen.findByText(
        "Vaginal bleeding, Severe headache with blurred vision"
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Ayesha Bibi" }).getAttribute("href")
    ).toBe("/dashboard/patients/p1");
    expect(
      screen.getByText("Emergency", { selector: ".mc-badge" })
    ).toBeTruthy();
    expect(
      screen.getByText(/She wrote: “It started this morning”/)
    ).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(
      expect.arrayContaining([
        "Blood pressure152/98 mmHg",
        "Heart rate88 bpm",
        "Temperature99.1 °F",
      ])
    );
    expect(screen.getByText(/from her band/)).toBeTruthy();
    expect(screen.getByText(/scored High/)).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: /Alert active \(High\)/ })
        .getAttribute("href")
    ).toBe("/dashboard/alerts");
  });

  it("never reads a missing reading as a normal one", async () => {
    stubNgoApi({ [LIST]: { body: page([NO_READING]) } });
    renderWithClient(<SymptomReportsList />);
    expect(
      await screen.findByText("A note, no danger sign chosen")
    ).toBeTruthy();
    expect(
      screen.getByText("She had no reading yet when she reported.")
    ).toBeTruthy();
    expect(
      screen.getByText("No danger sign", { selector: ".mc-badge" })
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Alert/ })).toBeNull();
  });

  it("passes the filters to the server", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([REPORT]) } });
    renderWithClient(<SymptomReportsList />);
    await screen.findByText("Emergency", { selector: ".mc-badge" });
    fireEvent.change(screen.getByLabelText("Severity"), {
      target: { value: "urgent" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-12-07" },
    });
    fireEvent.click(screen.getByLabelText("Only patients I look after"));
    await waitFor(() => {
      const last = calls[calls.length - 1];
      expect(last.search.get("severity")).toBe("urgent");
      expect(last.search.get("from")).toBe("2026-12-01");
      expect(last.search.get("to")).toBe("2026-12-07");
      expect(last.search.get("assigned_to")).toBe("me");
    });
  });

  it("on a patient's own page asks only for her and drops the patient column", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([REPORT]) } });
    renderWithClient(<SymptomReportsList patientId="p1" />);
    await screen.findByText("Emergency", { selector: ".mc-badge" });
    expect(calls[0].search.get("patient")).toBe("p1");
    expect(screen.queryByRole("link", { name: "Ayesha Bibi" })).toBeNull();
    expect(screen.queryByText("Symptom reports")).toBeNull();
    expect(screen.queryByLabelText("Only patients I look after")).toBeNull();
  });

  it("says plainly when there are none, and when loading fails", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const first = renderWithClient(<SymptomReportsList patientId="p1" />);
    expect(
      await screen.findByText("She has not reported any symptoms.")
    ).toBeTruthy();
    first.unmount();
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Server trouble." } },
    });
    renderWithClient(<SymptomReportsList />);
    expect(
      await screen.findByText("Could not load the symptom reports")
    ).toBeTruthy();
    expect(screen.getByText("Server trouble.")).toBeTruthy();
  });
});
