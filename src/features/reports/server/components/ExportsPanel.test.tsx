import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { EXPORT_FAILED, EXPORT_QUEUED, EXPORT_READY } from "../testing/reports";
import { ExportsPanel } from "./ExportsPanel";

resetNgoTestState();

const LIST = "GET /api/reports/exports/";
const CREATE = "POST /api/reports/exports/";
const BRANCHES = [{ id: "loc1", name: "Main Branch" }];

const panel = (isHospitalAdmin = true) =>
  renderWithClient(
    <ExportsPanel isHospitalAdmin={isHospitalAdmin} branches={BRANCHES} />
  );

const kinds = () =>
  Array.from(
    (screen.getByLabelText("Report") as HTMLSelectElement).options
  ).map((o) => o.textContent);

describe("which reports can be asked for", () => {
  it("offers a location manager only the reports that do not name people", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    panel(false);
    await screen.findByText("No files yet");
    expect(kinds()).toEqual([
      "Executive report",
      "WHO ANC indicators",
      "Alert response times",
    ]);
    expect(screen.getByText(/for hospital administrators/)).toBeTruthy();
  });

  it("offers a hospital administrator all six", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    panel(true);
    await screen.findByText("No files yet");
    expect(kinds()).toHaveLength(6);
    expect(kinds()).toContain("Access audit log");
    expect(kinds()).toContain("Consent report");
    expect(kinds()).toContain("Patient list");
  });

  it("drops the date range for a report that describes the hospital as it is now", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    panel();
    await screen.findByText("No files yet");
    expect(screen.getByLabelText("From")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "patient_list" },
    });
    expect(screen.queryByLabelText("From")).toBeNull();
    expect(screen.getByText(/no date range/)).toBeTruthy();
  });

  it("makes the access log a CSV for the whole hospital, with no branch", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    panel();
    await screen.findByText("No files yet");
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "audit_log" },
    });
    const format = screen.getByLabelText("Format") as HTMLSelectElement;
    expect(format.value).toBe("csv");
    expect(format.disabled).toBe(true);
    expect(screen.queryByLabelText("Branch")).toBeNull();
  });
});

describe("asking for a file", () => {
  it("sends the report, format, range and branch the person chose", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: { status: 202, body: EXPORT_QUEUED },
    });
    panel();
    await screen.findByText("No files yet");
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "alert_response" },
    });
    fireEvent.change(screen.getByLabelText("Format"), {
      target: { value: "pdf" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-09-30" },
    });
    fireEvent.change(screen.getByLabelText("Branch"), {
      target: { value: "loc1" },
    });
    fireEvent.change(screen.getByLabelText("Group by"), {
      target: { value: "location" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    await screen.findByText(/being built/);
    const post = calls.find((c) => c.method === "POST");
    expect(post?.body).toEqual({
      report: "alert_response",
      format: "pdf",
      filters: {
        from: "2026-09-01",
        to: "2026-09-30",
        location: "loc1",
        group_by: "location",
      },
    });
  });

  it("sends no dates for a report with no period, and no grouping for one that has none", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: { status: 202, body: EXPORT_QUEUED },
    });
    panel();
    await screen.findByText("No files yet");
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "consent_report" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    await screen.findByText(/being built/);
    const post = calls.find((c) => c.method === "POST");
    expect(post?.body).toEqual({
      report: "consent_report",
      format: "csv",
      filters: {},
    });
  });

  it("does not carry earlier choices into a report that cannot use them", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: { status: 202, body: EXPORT_QUEUED },
    });
    panel();
    await screen.findByText("No files yet");
    // Dates, a branch and PDF chosen for one report...
    fireEvent.change(screen.getByLabelText("Format"), {
      target: { value: "pdf" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-09-30" },
    });
    fireEvent.change(screen.getByLabelText("Branch"), {
      target: { value: "loc1" },
    });
    // ...then the access log: whole hospital, no dates here, CSV only.
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "audit_log" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    await screen.findByText(/being built/);
    const first = calls.filter((c) => c.method === "POST")[0];
    expect(first.body).toEqual({
      report: "audit_log",
      format: "csv",
      filters: { from: "2026-09-01", to: "2026-09-30" },
    });
    // ...and a report with no period at all sends no dates either.
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "consent_report" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(2)
    );
    const second = calls.filter((c) => c.method === "POST")[1];
    expect(second.body).toEqual({
      report: "consent_report",
      format: "pdf",
      filters: { location: "loc1" },
    });
  });

  it("refuses a range over 366 days before asking", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    panel();
    await screen.findByText("No files yet");
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2025-01-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-12-01" },
    });
    expect(screen.getByText(/at most 366 days/)).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Build file" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("explains the throttle in plain words", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: {
        status: 429,
        body: {
          detail: "Request was throttled. Expected available in 120 seconds.",
        },
      },
    });
    panel();
    await screen.findByText("No files yet");
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Too many export requests/
    );
  });

  it("shows the server's refusal of an administrator-only report", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: {
        status: 403,
        body: {
          detail:
            "The patient list names every patient; only a hospital administrator can export it.",
          code: "admin_only",
        },
      },
    });
    panel();
    await screen.findByText("No files yet");
    fireEvent.change(screen.getByLabelText("Report"), {
      target: { value: "patient_list" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Build file" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /only a hospital administrator/
    );
  });
});

describe("the files already asked for", () => {
  it("lets a ready file be downloaded through its signed link", async () => {
    stubNgoApi({ [LIST]: { body: page([EXPORT_READY]) } });
    panel();
    const row = await screen.findByRole("article", {
      name: "Executive report pdf",
    });
    const link = within(row).getByRole("link", { name: /Download/ });
    expect(link.getAttribute("href")).toBe(
      "https://api.example.test/media/documents/a1/?token=abc"
    );
    expect(within(row).getByText("Ready")).toBeTruthy();
    expect(within(row).getByText(/120 rows/)).toBeTruthy();
    expect(within(row).getByText(/20\.0 KB/)).toBeTruthy();
  });

  it("gives a file that is still being built no download", async () => {
    stubNgoApi({ [LIST]: { body: page([EXPORT_QUEUED]) } });
    panel();
    const row = await screen.findByRole("article", {
      name: "Alert response times csv",
    });
    expect(within(row).getByText("Waiting to start")).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
    expect(within(row).getByText(/grouped by clinician/)).toBeTruthy();
  });

  it("shows why a file failed", async () => {
    stubNgoApi({ [LIST]: { body: page([EXPORT_FAILED]) } });
    panel();
    const row = await screen.findByRole("article", {
      name: "WHO ANC indicators csv",
    });
    expect(within(row).getByText("Failed")).toBeTruthy();
    expect(
      within(row).getByText("The report could not be built.")
    ).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
  });

  it("never offers a link for an expired file", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          {
            ...EXPORT_READY,
            status: "expired",
            download: null,
            expires_at: null,
          },
        ]),
      },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Executive report pdf",
    });
    expect(within(row).getByText("Expired")).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
  });

  it("looks again while a file is being built, and stops once nothing is", async () => {
    let reads = 0;
    stubNgoApi({
      [LIST]: () => {
        reads += 1;
        return {
          body: page([
            reads === 1
              ? EXPORT_QUEUED
              : {
                  ...EXPORT_QUEUED,
                  status: "ready",
                  download: EXPORT_READY.download,
                },
          ]),
        };
      },
    });
    panel();
    await screen.findByText("Waiting to start");
    // The second look (after the poll interval) finds it ready.
    expect(
      await screen.findByText("Ready", {}, { timeout: 6000 })
    ).toBeTruthy();
    const after = reads;
    await new Promise((r) => setTimeout(r, 3500));
    expect(reads).toBe(after); // nothing left to wait for: no further looks
  }, 15000);
});

describe("when the hospital has exports switched off", () => {
  it("says so instead of showing a form that cannot work", async () => {
    stubNgoApi({
      [LIST]: {
        status: 403,
        body: {
          detail: "This feature is not enabled.",
          code: "feature_disabled",
        },
      },
    });
    panel();
    expect(
      await screen.findByText(/Report exports are switched off/)
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Build file" })).toBeNull();
  });
});

describe("paging", () => {
  it("shows the pager only when there is more than a page", async () => {
    const { calls } = stubNgoApi({
      [LIST]: (req) => ({
        body: {
          ...page([EXPORT_READY]),
          count: 40,
          total_pages: 2,
          page: Number(req.search.get("page") ?? 1),
        },
      }),
    });
    panel();
    await screen.findByRole("article", { name: "Executive report pdf" });
    expect(screen.getByText(/Page 1 of 2/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(screen.getByText(/Page 2 of 2/)).toBeTruthy());
    expect(calls[calls.length - 1].search.get("page")).toBe("2");
  });
});
