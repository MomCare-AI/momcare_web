import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  AI_BY_DAY,
  AI_BY_HOSPITAL,
} from "@/features/platform-admin/testing/oversight";

import AiUsagePage from "./page";

resetNgoTestState();

const USAGE = "GET /api/platform-admin/ai-usage/";

describe("AI usage", () => {
  it("shows the totals and one row for each day, with the cost only as the provider reported it", async () => {
    stubNgoApi({ [USAGE]: { body: AI_BY_DAY } });
    renderWithClient(<AiUsagePage />);

    expect(await screen.findByText("US$ 1.23")).toBeTruthy();
    expect(screen.getByText("12 calls reported none")).toBeTruthy();
    const tile = (label: string) =>
      screen.getByText(label, { selector: ".mc-kpi-tile-label" }).parentElement
        ?.textContent;
    expect(tile("Tokens")).toContain("120,000");
    expect(screen.getByText("4 failed")).toBeTruthy();
    expect(tile("Typical time")).toContain("820 ms");
    expect(screen.getByText(/9 in 10 within 2,100 ms/)).toBeTruthy();

    const row = screen.getByText("8 Dec 2026").closest("li") as HTMLElement;
    const value = (label: string) =>
      row.querySelector(`[data-label="${label}"]`)?.textContent;
    expect(value("Calls")).toBe("50");
    expect(value("Failed")).toBe("4");
    expect(value("Tokens")).toBe("120,000");
    // The same day in the chart, and a day with no calls as a real zero.
    expect(
      screen.getByRole("img", {
        name: "8 Dec 2026: 50 (Answered 46, Failed 4)",
      })
    ).toBeTruthy();
    expect(screen.getByRole("img", { name: /^6 Dec 2026: 0 / })).toBeTruthy();
    expect(
      screen.getByText(/never stored|No prompt and no answer is ever stored/)
    ).toBeTruthy();
  });

  it("asks the server for the dates, grouping, feature and model she picks", async () => {
    const { calls } = stubNgoApi({ [USAGE]: { body: AI_BY_DAY } });
    renderWithClient(<AiUsagePage />);
    await screen.findByText("8 Dec 2026");

    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-11-30" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Feature" }));
    fireEvent.change(screen.getByLabelText("Feature"), {
      target: { value: "care_plan" },
    });
    fireEvent.change(screen.getByLabelText("Model"), {
      target: { value: " google/gemini " },
    });

    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("from") === "2026-11-01" &&
            c.search.get("to") === "2026-11-30" &&
            c.search.get("group_by") === "feature" &&
            c.search.get("feature") === "care_plan" &&
            c.search.get("model") === "google/gemini"
        )
      ).toBe(true)
    );
  });

  it("drills from a hospital into its days, and from the platform's own calls", async () => {
    const { calls } = stubNgoApi({
      [USAGE]: (req) => ({
        body:
          req.search.get("group_by") === "organization"
            ? AI_BY_HOSPITAL
            : AI_BY_DAY,
      }),
    });
    renderWithClient(<AiUsagePage />);
    await screen.findByText("8 Dec 2026");
    fireEvent.click(screen.getByRole("button", { name: "Hospital" }));

    fireEvent.click(
      await screen.findByRole("button", {
        name: "See Noor Mother & Child Hospital by day",
      })
    );
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("organization") === "h1" &&
            c.search.get("group_by") === "day"
        )
      ).toBe(true)
    );
    expect(
      await screen.findByText("Noor Mother & Child Hospital", {
        selector: "strong",
      })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Hospital" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "See Platform-side (no hospital) by day",
      })
    );
    await waitFor(() =>
      expect(
        calls.some((c) => c.search.get("organization") === "platform")
      ).toBe(true)
    );
  });

  it("says None reported, not zero, when no call reported a cost", async () => {
    stubNgoApi({ [USAGE]: { body: AI_BY_HOSPITAL } });
    renderWithClient(<AiUsagePage />);
    fireEvent.click(await screen.findByRole("button", { name: "Hospital" }));
    const row = await screen.findByRole("button", {
      name: "See Platform-side (no hospital) by day",
    });
    expect(within(row).getByText("None reported")).toBeTruthy();
  });

  it("says plainly when the period is refused or nothing was recorded", async () => {
    stubNgoApi({
      [USAGE]: {
        status: 400,
        body: { from: ["The period cannot start after it ends."] },
      },
    });
    const first = renderWithClient(<AiUsagePage />);
    expect(await screen.findByText("Could not load the AI usage")).toBeTruthy();
    expect(
      screen.getByText("The period cannot start after it ends.")
    ).toBeTruthy();
    first.unmount();

    stubNgoApi({ [USAGE]: { body: { ...AI_BY_DAY, groups: [] } } });
    renderWithClient(<AiUsagePage />);
    expect(await screen.findByText("No AI calls")).toBeTruthy();
  });
});
