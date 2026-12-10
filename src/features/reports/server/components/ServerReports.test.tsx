import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { ALERT_RESPONSE, ANC, EXECUTIVE } from "../testing/reports";
import { ServerReportPane } from "./ServerReports";
import { TabActionsSlot } from "@/shared/ui/TabActions";

resetNgoTestState();

const BRANCHES = [
  { id: "loc1", name: "Main Branch" },
  { id: "loc2", name: "North Branch" },
];

const pane = (tab: "executive" | "anc" | "alert-response") =>
  renderWithClient(
    <ServerReportPane tab={tab} branches={BRANCHES} isHospitalAdmin />
  );

describe("executive report", () => {
  it("shows what the server computed, on the server's own period", async () => {
    stubNgoApi({ "GET /api/reports/executive/": { body: EXECUTIVE } });
    pane("executive");
    expect(await screen.findByText("Risk")).toBeTruthy();
    expect(screen.getByText(/191 days/)).toBeTruthy();
    expect(screen.getByText(/whole hospital/)).toBeTruthy();
    // A care-team row and a month of enrolment.
    expect(screen.getByText("Dr Sana Malik")).toBeTruthy();
    expect(screen.getByText("2026-12")).toBeTruthy();
    // The median time to acknowledge reads as minutes, with its 90th percentile.
    expect(screen.getByText("14.5 min")).toBeTruthy();
    expect(screen.getByText(/90% within 1 h 35 min/)).toBeTruthy();
  });

  it("splits the risk card into right now and this period", async () => {
    stubNgoApi({ "GET /api/reports/executive/": { body: EXECUTIVE } });
    pane("executive");
    expect(await screen.findByText("Right now")).toBeTruthy();
    expect(screen.getByText("In this period")).toBeTruthy();
    expect(
      screen.getByText("need attention now (High and Medium)").parentElement
        ?.textContent
    ).toBe("12need attention now (High and Medium)");
    expect(
      screen.getByRole("img", {
        name: "Peaked High 5, Peaked Medium 10, Stayed Low 25",
      })
    ).toBeTruthy();
  });

  it("says one pregnancy needs attention, not need", async () => {
    stubNgoApi({
      "GET /api/reports/executive/": {
        body: {
          ...EXECUTIVE,
          risk: {
            ...EXECUTIVE.risk,
            current: { ...EXECUTIVE.risk.current, needing_attention: 1 },
          },
        },
      },
    });
    pane("executive");
    expect(
      await screen.findByText(/needs attention now \(High and Medium\)/)
    ).toBeTruthy();
  });

  it("never turns an absent rate into zero", async () => {
    stubNgoApi({ "GET /api/reports/executive/": { body: EXECUTIVE } });
    pane("executive");
    const coverage = (
      await screen.findByText("Band coverage", { selector: ".mc-kpi-label" })
    ).closest(".mc-kpi") as HTMLElement;
    expect(within(coverage).getByText("—")).toBeTruthy();
    expect(within(coverage).queryByText("0%")).toBeNull();
    // A genuine 100% and a genuine 0 count stay as they are.
    const kept = screen
      .getByText("Kept, of those marked")
      .closest(".mc-kpi") as HTMLElement;
    expect(within(kept).getByText("100%")).toBeTruthy();
    const noShow = screen
      .getByText("No show", { selector: ".mc-kpi-label" })
      .closest(".mc-kpi") as HTMLElement;
    expect(within(noShow).getByText("0")).toBeTruthy();
  });

  it("keeps small mental-health counts hidden as the server sent them", async () => {
    stubNgoApi({ "GET /api/reports/executive/": { body: EXECUTIVE } });
    pane("executive");
    await screen.findByText("Mental-health screening");
    const positive = screen
      .getByText("Positive", { selector: ".mc-kpi-label" })
      .closest(".mc-kpi") as HTMLElement;
    expect(within(positive).getByText("<5")).toBeTruthy();
    expect(screen.getByText(/never sees a screening/)).toBeTruthy();
  });

  it("says who acknowledged outside the list without naming anyone", async () => {
    stubNgoApi({ "GET /api/reports/executive/": { body: EXECUTIVE } });
    pane("executive");
    expect(
      await screen.findByText(
        /3 alerts were acknowledged by someone not on this list/
      )
    ).toBeTruthy();
  });

  it("asks for the server's default period until a range is applied", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/executive/": { body: EXECUTIVE },
    });
    pane("executive");
    await screen.findByText("Risk");
    const first = calls.find((c) => c.pathname === "/api/reports/executive/");
    expect(first?.search.get("from")).toBeNull();
    expect(first?.search.get("to")).toBeNull();
    expect(first?.search.get("location")).toBeNull();
  });

  it("sends the range and the branch only after Apply", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/executive/": { body: EXECUTIVE },
    });
    pane("executive");
    await screen.findByText("Risk");
    const before = calls.length;
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-09-30" },
    });
    fireEvent.change(screen.getByLabelText("Branch"), {
      target: { value: "loc2" },
    });
    // Typing alone asks nothing.
    expect(calls.length).toBe(before);
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() => {
      const last = calls[calls.length - 1];
      expect(last.search.get("from")).toBe("2026-09-01");
      expect(last.search.get("to")).toBe("2026-09-30");
      expect(last.search.get("location")).toBe("loc2");
    });
  });

  it("blocks a range longer than the server allows, before asking", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/executive/": { body: EXECUTIVE },
    });
    pane("executive");
    await screen.findByText("Risk");
    const before = calls.length;
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2025-01-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-12-01" },
    });
    expect(screen.getByRole("alert").textContent).toMatch(/at most 366 days/);
    expect(
      (screen.getByRole("button", { name: "Apply" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(calls.length).toBe(before);
  });

  it("shows the server's own words when it refuses the dates", async () => {
    stubNgoApi({
      "GET /api/reports/executive/": (req) =>
        req.search.get("from")
          ? { status: 400, body: { from: ["Enter a date as YYYY-MM-DD."] } }
          : { body: EXECUTIVE },
    });
    pane("executive");
    await screen.findByText("Risk");
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Enter a date as YYYY-MM-DD."
    );
  });

  it("shows a refusal that is not about the dates as an error, not as an empty report", async () => {
    stubNgoApi({
      "GET /api/reports/executive/": {
        status: 403,
        body: {
          detail:
            "Reports are for hospital administrators and location managers.",
        },
      },
    });
    pane("executive");
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /administrators and location managers/
    );
    expect(screen.queryByText("Risk")).toBeNull();
  });

  it("offers Reset to go back to the default period", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/executive/": { body: EXECUTIVE },
    });
    pane("executive");
    await screen.findByText("Risk");
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("from")).toBe("2026-09-01")
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("from")).toBeNull()
    );
  });
});

describe("WHO ANC indicators", () => {
  it("shows each indicator with its working, and a dash where nothing could be divided", async () => {
    stubNgoApi({ "GET /api/reports/anc-indicators/": { body: ANC } });
    pane("anc");
    const first = await screen.findByRole("article", {
      name: "First contact by 12 weeks",
    });
    expect(within(first).getByText("50%")).toBeTruthy();
    expect(within(first).getByText("9 of 18")).toBeTruthy();
    expect(within(first).getByText(/Left out: 2 no edd/)).toBeTruthy();
    const eight = screen.getByRole("article", {
      name: /At least eight ANC contacts/,
    });
    expect(within(eight).getByText("—")).toBeTruthy();
    expect(within(eight).getByText("0 of 0")).toBeTruthy();
  });

  it("lists what cannot be computed, with the reason, so nothing looks forgotten", async () => {
    stubNgoApi({ "GET /api/reports/anc-indicators/": { body: ANC } });
    pane("anc");
    const gap = await screen.findByRole("article", {
      name: "Ultrasound scan before 24 weeks",
    });
    expect(
      within(gap).getByText("No ultrasound data is collected.")
    ).toBeTruthy();
    expect(
      screen.getByText(/WHO recommendations on antenatal care, 2016/)
    ).toBeTruthy();
  });
});

describe("alert response", () => {
  it("asks grouped by who acknowledged, and changes the grouping on request", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/alert-response/": (req) => ({
        body: { ...ALERT_RESPONSE, group_by: req.search.get("group_by") },
      }),
    });
    pane("alert-response");
    await screen.findByText("Dr Sana Malik");
    expect(calls[0].search.get("group_by")).toBe("clinician");
    fireEvent.change(screen.getByLabelText("Group by"), {
      target: { value: "source" },
    });
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("group_by")).toBe("source")
    );
  });

  it("shows durations only where the server measured them", async () => {
    stubNgoApi({
      "GET /api/reports/alert-response/": { body: ALERT_RESPONSE },
    });
    pane("alert-response");
    const table = await screen.findByRole("table", {
      name: "Alert response by group",
    });
    const none = within(table)
      .getByText("Not acknowledged")
      .closest("tr") as HTMLElement;
    // No acknowledgement means no time to acknowledge: dashes, never "0 min".
    expect(within(none).getAllByText("—").length).toBeGreaterThanOrEqual(3);
    expect(within(none).queryByText("0 min")).toBeNull();
    const row = within(table)
      .getByText("Dr Sana Malik")
      .closest("tr") as HTMLElement;
    expect(within(row).getByText("12 min")).toBeTruthy();
    expect(within(row).getByText("1 h 10 min")).toBeTruthy();
    expect(within(row).getByText("1 h 30 min")).toBeTruthy();
  });

  it("explains how the figures are measured", async () => {
    stubNgoApi({
      "GET /api/reports/alert-response/": { body: ALERT_RESPONSE },
    });
    pane("alert-response");
    expect(await screen.findByText("When the clock starts")).toBeTruthy();
    expect(screen.getByText(/escalation ladder started/)).toBeTruthy();
  });
});

describe("on the page's tab row", () => {
  // The reports page gives each tab the right end of its tab row; the period
  // and "group by" go there instead of taking a row of their own.
  const onTabRow = (tab: "executive" | "alert-response") => {
    const slot = document.createElement("div");
    slot.setAttribute("data-testid", "tab-row");
    document.body.appendChild(slot);
    renderWithClient(
      <TabActionsSlot.Provider value={slot}>
        <ServerReportPane tab={tab} branches={BRANCHES} isHospitalAdmin />
      </TabActionsSlot.Provider>
    );
    return slot;
  };

  it("shows the period as one button that opens the form and closes on Apply", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/executive/": { body: EXECUTIVE },
    });
    const slot = onTabRow("executive");
    await screen.findByText("Risk");
    const button = within(slot).getByRole("button", {
      name: "Last 6 months · All my branches",
    });
    expect(screen.queryByLabelText("From")).toBeNull();
    fireEvent.click(button);
    const panel = within(slot).getByRole("dialog", { name: "Report period" });
    fireEvent.change(within(panel).getByLabelText("From"), {
      target: { value: "2026-09-01" },
    });
    fireEvent.change(within(panel).getByLabelText("To"), {
      target: { value: "2026-09-30" },
    });
    fireEvent.change(within(panel).getByLabelText("Branch"), {
      target: { value: "loc2" },
    });
    fireEvent.click(within(panel).getByRole("button", { name: "Apply" }));
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("location")).toBe("loc2")
    );
    expect(within(slot).queryByRole("dialog")).toBeNull();
    expect(
      within(slot).getByRole("button", { name: /North Branch/ }).textContent
    ).toMatch(/2026.*2026 · North Branch/);
    slot.remove();
  });

  it("puts group by on the tab row too", async () => {
    const { calls } = stubNgoApi({
      "GET /api/reports/alert-response/": { body: ALERT_RESPONSE },
    });
    const slot = onTabRow("alert-response");
    const select = await within(slot).findByLabelText("Group by");
    fireEvent.change(select, { target: { value: "level" } });
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("group_by")).toBe("level")
    );
    slot.remove();
  });
});
