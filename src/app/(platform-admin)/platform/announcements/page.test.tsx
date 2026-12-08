import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  DRAFT,
  PUBLISHED,
  WITHDRAWN,
} from "@/features/platform-admin/testing/announcements";
import { DIRECTORY_ROW } from "@/features/platform-admin/testing/fixtures";

import AnnouncementsPage from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));

resetNgoTestState();
beforeEach(() => push.mockClear());

const LIST = "GET /api/platform-admin/announcements/";
const CREATE = "POST /api/platform-admin/announcements/";
const HOSPITALS = "GET /api/platform-admin/organizations/";

const future = () => {
  const d = new Date(Date.now() + 3 * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
};

describe("announcements list", () => {
  it("shows each one's step, kind and who it reaches", async () => {
    stubNgoApi({ [LIST]: { body: page([DRAFT, PUBLISHED, WITHDRAWN]) } });
    renderWithClient(<AnnouncementsPage />);

    const draft = await screen.findByRole("link", {
      name: "Planned maintenance on Sunday",
    });
    expect(within(draft).getByText("Draft")).toBeTruthy();
    expect(within(draft).getByText("Planned maintenance")).toBeTruthy();
    expect(within(draft).getByText("Hospital staff, NGO portal")).toBeTruthy();
    expect(draft.getAttribute("href")).toBe("/platform/announcements/a1");

    const live = screen.getByRole("link", { name: "New nutrition log" });
    expect(
      within(live).getByText("Patients' app · only Patient · 2 hospitals only")
    ).toBeTruthy();
    expect(within(live).getByText(/Published /)).toBeTruthy();
  });

  it("asks for one step at a time", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([DRAFT]) } });
    renderWithClient(<AnnouncementsPage />);
    await screen.findByText("Planned maintenance on Sunday");
    expect(calls[0].search.has("status")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Drafts" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "draft")).toBe(true)
    );
  });

  it("says so when there are none", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<AnnouncementsPage />);
    expect(await screen.findByText("No announcements here")).toBeTruthy();
  });
});

describe("writing an announcement", () => {
  const open = async () => {
    renderWithClient(<AnnouncementsPage />);
    await screen.findByText("No announcements here");
    fireEvent.click(screen.getByRole("button", { name: "New announcement" }));
    return screen.findByRole("dialog");
  };

  it("needs a title, a message and somewhere to show, before anything is sent", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    const dialog = await open();
    const save = () =>
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Save as draft" })
      );

    save();
    expect(await within(dialog).findByText("Write a title.")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "Heads up" },
    });
    save();
    expect(await within(dialog).findByText("Write the message.")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "Something is coming." },
    });
    save();
    expect(
      await within(dialog).findByText(/Choose who should see it/)
    ).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("refuses an end in the past, or before the start", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "T" },
    });
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "M" },
    });
    fireEvent.click(within(dialog).getByLabelText("Hospital staff"));
    const save = () =>
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Save as draft" })
      );

    fireEvent.change(within(dialog).getByLabelText("Ends"), {
      target: { value: "2020-01-01T10:00" },
    });
    save();
    expect(
      await within(dialog).findByText("The end has to be in the future.")
    ).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Starts"), {
      target: { value: future() },
    });
    fireEvent.change(within(dialog).getByLabelText("Ends"), {
      target: { value: "2020-01-01T10:00" },
    });
    save();
    expect(
      await within(dialog).findByText("It has to end after it starts.")
    ).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("offers roles only for the places ticked, and drops them when a place is unticked", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const dialog = await open();
    expect(within(dialog).queryByLabelText("Nurse")).toBeNull();

    fireEvent.click(within(dialog).getByLabelText("Hospital staff"));
    expect(within(dialog).getByLabelText("Nurse")).toBeTruthy();
    expect(within(dialog).queryByLabelText("NGO admin")).toBeNull();
    fireEvent.click(within(dialog).getByLabelText("Nurse"));

    fireEvent.click(within(dialog).getByLabelText("Hospital staff"));
    expect(within(dialog).queryByLabelText("Nurse")).toBeNull();
    // Ticking the place again does not bring the old role choice back: the
    // server refuses a role of a place that was not chosen.
    fireEvent.click(within(dialog).getByLabelText("Hospital staff"));
    expect(
      (within(dialog).getByLabelText("Nurse") as HTMLInputElement).checked
    ).toBe(false);
  });

  it("saves a draft limited to one hospital, then opens it", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [HOSPITALS]: { body: page([DIRECTORY_ROW]) },
      [CREATE]: { status: 201, body: DRAFT },
    });
    const dialog = await open();

    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "  Planned maintenance on Sunday " },
    });
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "MomCare will be unavailable for 15 minutes." },
    });
    fireEvent.change(within(dialog).getByLabelText("Kind"), {
      target: { value: "maintenance" },
    });
    fireEvent.click(within(dialog).getByLabelText("Hospital staff"));
    fireEvent.click(within(dialog).getByLabelText("Nurse"));
    fireEvent.change(within(dialog).getByLabelText("Search hospitals"), {
      target: { value: "noor" },
    });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Add Noor Mother & Child Hospital",
      })
    );
    // The choice is shown as a chip that can be taken off again.
    expect(
      within(dialog).getByRole("button", {
        name: "Remove Noor Mother & Child Hospital",
      })
    ).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Ends"), {
      target: { value: future() },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/platform/announcements/a1")
    );
    const body = calls.find((c) => c.method === "POST")?.body as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      title: "Planned maintenance on Sunday",
      body: "MomCare will be unavailable for 15 minutes.",
      severity: "maintenance",
      audience_portals: ["hospital"],
      audience_roles: ["nurse"],
      organization_ids: ["h1"],
      ngo_ids: [],
      starts_at: null,
    });
    expect(typeof body.ends_at).toBe("string");
    expect(String(body.ends_at)).toMatch(/Z$/);
  });

  it("keeps the form open and shows the server's refusal", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: {
        status: 400,
        body: { detail: "Hospitals need the hospital or patient app portal." },
      },
    });
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "T" },
    });
    fireEvent.change(within(dialog).getByLabelText("Message"), {
      target: { value: "M" },
    });
    fireEvent.click(within(dialog).getByLabelText("NGO portal"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save as draft" })
    );

    expect(
      await within(dialog).findByText(
        "Hospitals need the hospital or patient app portal."
      )
    ).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });
});
