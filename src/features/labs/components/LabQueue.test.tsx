import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { ROW } from "../testing/labs";
import { LabQueue } from "./LabQueue";

resetNgoTestState();

const LIST = "GET /api/lab-reviews/";

describe("lab report queue", () => {
  it("opens on what is waiting, with who, from where, and whether it has been read", async () => {
    const { calls } = stubNgoApi({
      [LIST]: {
        body: page([
          ROW,
          {
            ...ROW,
            id: "r2",
            source: "staff",
            uploaded_by: { id: "u2", name: "Nurse Hina" },
            extraction_status: "queued",
          },
        ]),
      },
    });
    renderWithClient(<LabQueue />);

    const first = (
      await screen.findAllByText(/Ayesha Bibi · MRN MRN-100/)
    )[0].closest("a") as HTMLElement;
    expect(first.getAttribute("href")).toBe("/dashboard/labs/r1");
    expect(within(first).getByText(/Sent by her from the app/)).toBeTruthy();
    expect(within(first).getByText("Waiting for review")).toBeTruthy();

    const second = screen
      .getAllByText(/Ayesha Bibi · MRN/)[1]
      .closest("a") as HTMLElement;
    expect(
      within(second).getByText(/Uploaded by staff by Nurse Hina/)
    ).toBeTruthy();
    expect(within(second).getByText("Being read")).toBeTruthy();

    expect(calls[0].search.get("status")).toBe("pending");
    expect(calls[0].search.has("assigned_to")).toBe(false);
  });

  it("asks for the status she picks, and for every status under All", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ROW]) } });
    renderWithClient(<LabQueue />);
    await screen.findByText(/Ayesha Bibi · MRN/);

    fireEvent.click(screen.getByRole("button", { name: "Verified" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "verified")).toBe(
        true
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    await waitFor(() =>
      expect(calls.some((c) => !c.search.has("status"))).toBe(true)
    );
  });

  it("narrows to the patients she looks after", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ROW]) } });
    renderWithClient(<LabQueue />);
    await screen.findByText(/Ayesha Bibi · MRN/);
    fireEvent.click(screen.getByLabelText("Only patients I look after"));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("assigned_to") === "me")).toBe(true)
    );
  });

  it("shows why a report was rejected", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          {
            ...ROW,
            status: "rejected",
            reject_reason: "The photo is cut off.",
            reviewed_by: { id: "u1", name: "Dr Sana" },
          },
        ]),
      },
    });
    renderWithClient(<LabQueue />);
    expect(
      await screen.findByText(/Reason: The photo is cut off\. · by Dr Sana/)
    ).toBeTruthy();
  });

  it("says plainly when nothing is waiting, and when it cannot load", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const first = renderWithClient(<LabQueue />);
    expect(await screen.findByText("Nothing is waiting")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Something went wrong." } },
    });
    renderWithClient(<LabQueue />);
    expect(
      await screen.findByText("Could not load the lab reports")
    ).toBeTruthy();
  });
});
