import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { INSIGHT_PENDING, INSIGHT_READY } from "../testing/reports";
import { PopulationInsightCard } from "./PopulationInsightCard";

resetNgoTestState();

const URL = "GET /api/reports/population-insight/";

describe("today across your patients", () => {
  it("shows the paragraph and says an AI wrote it from counts", async () => {
    stubNgoApi({ [URL]: { body: INSIGHT_READY } });
    renderWithClient(<PopulationInsightCard />);
    expect(
      await screen.findByText(
        /third trimester and nine need a blood-pressure check/
      )
    ).toBeTruthy();
    expect(
      screen.getByText(/Written by an AI model from those counts alone/)
    ).toBeTruthy();
    expect(screen.getByText(/not advice for any one patient/)).toBeTruthy();
  });

  it("says plainly when it is plain statistics with no AI", async () => {
    stubNgoApi({ [URL]: { body: { ...INSIGHT_READY, source: "statistics" } } });
    renderWithClient(<PopulationInsightCard />);
    expect(
      await screen.findByText(/Plain statistics, written without AI/)
    ).toBeTruthy();
  });

  it("shows that it is being written while the server says 202 pending, then the paragraph", async () => {
    let reads = 0;
    stubNgoApi({
      [URL]: () => {
        reads += 1;
        return reads === 1
          ? { status: 202, body: INSIGHT_PENDING }
          : { body: INSIGHT_READY };
      },
    });
    renderWithClient(<PopulationInsightCard />);
    expect(await screen.findByText(/Writing today's summary/)).toBeTruthy();
    expect(
      await screen.findByText(/third trimester/, {}, { timeout: 6000 })
    ).toBeTruthy();
    expect(screen.queryByText(/Writing today's summary/)).toBeNull();
  }, 15000);

  it("shows nothing when the hospital has it switched off", async () => {
    stubNgoApi({
      [URL]: {
        status: 403,
        body: {
          detail: "This feature is not enabled.",
          code: "feature_disabled",
        },
      },
    });
    const { container } = renderWithClient(<PopulationInsightCard />);
    await new Promise((r) => setTimeout(r, 200));
    expect(container.textContent).toBe("");
  });

  it("shows nothing for someone who is not on a care team", async () => {
    stubNgoApi({
      [URL]: {
        status: 403,
        body: { detail: "Only care-team staff have a population insight." },
      },
    });
    const { container } = renderWithClient(<PopulationInsightCard />);
    await new Promise((r) => setTimeout(r, 200));
    expect(container.textContent).toBe("");
  });

  it("says in one line when it could not be loaded", async () => {
    stubNgoApi({ [URL]: { status: 500, body: { detail: "Server error." } } });
    renderWithClient(<PopulationInsightCard />);
    expect(
      await screen.findByText(/could not be loaded just now/)
    ).toBeTruthy();
  });
});
