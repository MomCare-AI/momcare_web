import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { ACTIVITY } from "@/features/platform-admin/testing/fixtures";

import ActivityPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/activity/";

describe("platform activity log", () => {
  it("shows who did what to what, with the note", async () => {
    stubNgoApi({ [LIST]: { body: page([ACTIVITY]) } });
    renderWithClient(<ActivityPage />);
    expect(await screen.findByText(/Sam Admin/)).toBeTruthy();
    expect(screen.getByText(/Hospital: approve/)).toBeTruthy();
    const list = screen.getByRole("list", { name: "Activity" });
    expect(within(list).getByText(/Noor Mother & Child Hospital/)).toBeTruthy();
    expect(screen.getByText(/Checked the register/)).toBeTruthy();
  });

  it("ranks the hospitals the listed actions were about", async () => {
    stubNgoApi({ [LIST]: { body: page([ACTIVITY]) } });
    renderWithClient(<ActivityPage />);
    await screen.findByText(/Sam Admin/);
    expect(
      screen.getByRole("heading", { name: "Hospitals acted on" })
    ).toBeTruthy();
    expect(
      screen.getAllByText("Noor Mother & Child Hospital").length
    ).toBeGreaterThan(1);
  });

  it("falls back to the email, then to System, for who did it", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          { ...ACTIVITY, id: "a2", actor_name: "", note: "" },
          {
            ...ACTIVITY,
            id: "a3",
            actor_name: "",
            actor_email: "",
            actor_id: null,
            note: "",
          },
        ]),
      },
    });
    renderWithClient(<ActivityPage />);
    expect(await screen.findByText(/sam@momcare\.example/)).toBeTruthy();
    expect(screen.getByText(/System/)).toBeTruthy();
  });

  it("sends only the filters that are set", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ACTIVITY]) } });
    renderWithClient(<ActivityPage />);
    await screen.findByText(/Sam Admin/);
    expect(calls[0].path).toBe("/api/platform-admin/activity/");

    fireEvent.change(screen.getByLabelText("Filter by action"), {
      target: { value: "hospital" },
    });
    fireEvent.change(screen.getByLabelText("Search activity"), {
      target: { value: "noor" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("search")).toBe("noor")
    );
    expect(calls.at(-1)?.search.get("action")).toBe("hospital");
    expect(calls.at(-1)?.search.get("since")).toBeNull();
  });

  it("filters by a date range on the server", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ACTIVITY]) } });
    renderWithClient(<ActivityPage />);
    await screen.findByText(/Sam Admin/);
    fireEvent.change(screen.getByLabelText(/From/), {
      target: { value: "2026-12-01" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("since")).toBe("2026-12-01")
    );
  });

  it("says nothing matches, and why a list could not load", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const first = renderWithClient(<ActivityPage />);
    expect(await screen.findByText("Nothing matches")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: {
        status: 403,
        body: { detail: "Not allowed.", code: "permission_denied" },
      },
    });
    renderWithClient(<ActivityPage />);
    expect(await screen.findByText("Could not load the activity")).toBeTruthy();
    expect(screen.getByText("Not allowed.")).toBeTruthy();
  });
});
