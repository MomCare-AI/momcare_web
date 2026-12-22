import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { RETENTION } from "@/features/platform-admin/testing/oversight";

import RetentionPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/compliance/retention",
}));

resetNgoTestState();

const LIST = "GET /api/platform-admin/retention/";
const SAVE = "PUT /api/platform-admin/retention/auth_events/";
const SAVED_ROW = RETENTION.results[1];

const open = async (label = "Change Sign-in events") => {
  fireEvent.click(await screen.findByRole("button", { name: label }));
  return screen.findByRole("dialog");
};

describe("retention", () => {
  it("separates fixed rules from periods that can be changed", async () => {
    stubNgoApi({ [LIST]: { body: RETENTION } });
    renderWithClient(<RetentionPage />);

    const fixed = await screen.findByRole("list", { name: "Fixed rules" });
    const clinical = within(fixed)
      .getByText("Clinical records")
      .closest("li") as HTMLElement;
    expect(within(clinical).queryByRole("button")).toBeNull();

    const periods = screen.getByRole("list", {
      name: "Periods that can be changed",
    });
    const events = within(periods)
      .getByText("Sign-in events")
      .closest("li") as HTMLElement;
    expect(
      within(events).getByText(
        /Kept 60 days · Set here · Server default 90 days · Applied by prune_auth_events/
      )
    ).toBeTruthy();

    const printouts = screen
      .getByText("Printouts")
      .closest("li") as HTMLElement;
    expect(
      within(printouts).getByText(/Kept 24 hours · From the server's settings/)
    ).toBeTruthy();
    expect(screen.getByText(RETENTION.notes[0])).toBeTruthy();
  });

  it("will not save without a reason or with a value outside the limits", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: RETENTION } });
    renderWithClient(<RetentionPage />);
    const dialog = await open();
    const save = within(dialog).getByRole("button", {
      name: "Save",
    }) as HTMLButtonElement;

    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Reason"), {
      target: { value: "Policy change" },
    });
    expect(save.disabled).toBe(false);

    fireEvent.change(within(dialog).getByLabelText(/Keep for/), {
      target: { value: "10" },
    });
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Keep for/), {
      target: { value: "800" },
    });
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Keep for/), {
      target: { value: "4.5" },
    });
    expect(save.disabled).toBe(true);
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(0);
  });

  it("sends the new period with the reason it was changed for", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: RETENTION },
      [SAVE]: { body: { ...SAVED_ROW, value: 120 } },
    });
    renderWithClient(<RetentionPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText(/Keep for/), {
      target: { value: "120" },
    });
    fireEvent.change(within(dialog).getByLabelText("Reason"), {
      target: { value: "  Longer audit window  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Sign-in events is now 120 days.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      value: 120,
      reason: "Longer audit window",
    });
  });

  it("goes back to the server's period by sending null", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: RETENTION },
      [SAVE]: { body: { ...SAVED_ROW, value: 90, source: "environment" } },
    });
    renderWithClient(<RetentionPage />);
    const dialog = await open();
    const back = within(dialog).getByRole("button", {
      name: "Go back to 90 days",
    }) as HTMLButtonElement;
    expect(back.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Reason"), {
      target: { value: "Back to default" },
    });
    fireEvent.click(back);

    expect(
      await screen.findByText("Sign-in events is back to the server's 90 days.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      value: null,
      reason: "Back to default",
    });
  });

  it("offers no way back for a period that is already the server's own", async () => {
    stubNgoApi({ [LIST]: { body: RETENTION } });
    renderWithClient(<RetentionPage />);
    const dialog = await open("Change Printouts");
    expect(
      within(dialog).queryByRole("button", { name: /Go back to/ })
    ).toBeNull();
  });

  it("shows the server's refusal and keeps the form open", async () => {
    stubNgoApi({
      [LIST]: { body: RETENTION },
      [SAVE]: {
        status: 400,
        body: {
          detail: "The period must be between 30 and 730 days.",
          code: "out_of_bounds",
        },
      },
    });
    renderWithClient(<RetentionPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Reason"), {
      target: { value: "Test" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "The period must be between 30 and 730 days."
      )
    ).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
  });

  it("says plainly when it cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Something went wrong." } },
    });
    renderWithClient(<RetentionPage />);
    expect(
      await screen.findByText("Could not load the retention settings")
    ).toBeTruthy();
  });
});
