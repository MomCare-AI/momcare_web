import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { OUT_DETAIL, READING } from "../testing/transfers";
import { TransferredPatientView } from "./TransferredPatientView";

resetNgoTestState();

const ONE = "GET /api/transferred-patients/s1/";
const READINGS = "GET /api/transferred-patients/s1/readings/";

describe("a patient who has moved on", () => {
  it("says it is a frozen copy, and shows what it holds", async () => {
    stubNgoApi({
      [ONE]: { body: OUT_DETAIL },
      [READINGS]: { body: page([READING]) },
    });
    renderWithClient(<TransferredPatientView id="s1" />);
    expect(
      await screen.findByRole("heading", { name: "Ayesha Bibi" })
    ).toBeTruthy();
    expect(screen.getByText("Transferred out · read-only")).toBeTruthy();
    expect(
      screen.getByText(/nothing after it, and nothing here can be changed/)
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Born 12 Apr 1996 · ID 3520212345674567 · Your MRN MRN-100/
      )
    ).toBeTruthy();
    expect(
      screen.getByText(/Gravida 2 · Para 1 · Care team then: Dr Sana Malik/)
    ).toBeTruthy();
    expect(
      screen.getByText(/10 assessments: 7 low, 2 medium, 1 high/)
    ).toBeTruthy();
    expect(screen.getByText(/To City Hospital: She is moving/)).toBeTruthy();
    // Only sections the copy actually has are listed, each with how many.
    expect(
      screen.getByText("Lab results").closest(".mc-row")?.textContent
    ).toContain("3");
    expect(screen.queryByText("Appointments")).toBeNull();
  });

  it("pages through the frozen readings, each with the risk it had", async () => {
    const { calls } = stubNgoApi({
      [ONE]: { body: OUT_DETAIL },
      [READINGS]: { body: { ...page([READING]), total_pages: 2, count: 60 } },
    });
    renderWithClient(<TransferredPatientView id="s1" />);
    expect(
      await screen.findByText(/BP 150\/96 · HR 88 · Temp 98.6 °F · SpO₂ 98/)
    ).toBeTruthy();
    // The API sends the stored level, lowercase; the badge reads it as High.
    const badge = screen.getByText("High", { selector: ".mc-badge" });
    expect(badge.className).toContain("mc-badge-high");
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
  });

  it("offers no way to write: there is nothing to press", async () => {
    stubNgoApi({ [ONE]: { body: OUT_DETAIL }, [READINGS]: { body: page([]) } });
    renderWithClient(<TransferredPatientView id="s1" />);
    await screen.findByRole("heading", { name: "Ayesha Bibi" });
    expect(
      screen
        .queryAllByRole("button")
        .filter((b) => !/page|next|previous/i.test(b.textContent ?? ""))
    ).toHaveLength(0);
    expect(await screen.findByText("No readings")).toBeTruthy();
  });

  it("says plainly when the copy belongs to another hospital", async () => {
    stubNgoApi({
      [ONE]: { status: 404, body: { detail: "Patient not found." } },
    });
    renderWithClient(<TransferredPatientView id="s1" />);
    expect(await screen.findByText("Could not load this record")).toBeTruthy();
    expect(screen.getByText("Patient not found.")).toBeTruthy();
  });
});
