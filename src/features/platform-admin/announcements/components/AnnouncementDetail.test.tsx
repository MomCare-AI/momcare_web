import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  DRAFT,
  PUBLISHED,
  WITHDRAWN,
} from "@/features/platform-admin/testing/announcements";

import { AnnouncementDetail } from "./AnnouncementDetail";

resetNgoTestState();

const ONE = "GET /api/platform-admin/announcements/a1/";
const PATCH = "PATCH /api/platform-admin/announcements/a1/";
const PUBLISH = "POST /api/platform-admin/announcements/a1/publish/";
const WITHDRAW = "POST /api/platform-admin/announcements/a1/withdraw/";

const posts = (calls: { method: string }[]) =>
  calls.filter((c) => c.method === "POST") as unknown as {
    pathname: string;
    body: Record<string, unknown>;
  }[];

describe("announcement page", () => {
  it("a draft can be edited and published, but not withdrawn", async () => {
    stubNgoApi({ [ONE]: { body: DRAFT } });
    renderWithClient(<AnnouncementDetail id="a1" />);
    expect(
      await screen.findByRole("heading", {
        name: "Planned maintenance on Sunday",
      })
    ).toBeTruthy();
    expect(screen.getByText("Hospital staff, NGO portal")).toBeTruthy();
    expect(screen.getByText("When it is published")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Publish" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Withdraw" })).toBeNull();
    // Nobody can have closed a draft.
    expect(screen.queryByText("Closed by")).toBeNull();
  });

  it("says who it will reach and that it cannot be edited afterwards, before publishing", async () => {
    const { calls } = stubNgoApi({
      [ONE]: { body: DRAFT },
      [PUBLISH]: {
        body: { ...DRAFT, status: "published", status_display: "Published" },
      },
    });
    renderWithClient(<AnnouncementDetail id="a1" />);
    await screen.findByRole("button", { name: "Publish" });

    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Hospital staff, NGO portal/)).toBeTruthy();
    expect(within(dialog).getByText(/can no longer be edited/)).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
    fireEvent.click(within(dialog).getByRole("button", { name: "Publish" }));

    expect(
      await screen.findByText(/Published\. People see it the next time/)
    ).toBeTruthy();
    expect(posts(calls)[0].pathname).toBe(
      "/api/platform-admin/announcements/a1/publish/"
    );
  });

  it("shows the server's reason when it cannot be published", async () => {
    stubNgoApi({
      [ONE]: { body: DRAFT },
      [PUBLISH]: {
        status: 400,
        body: {
          detail: "Its end time has already passed.",
          code: "already_ended",
        },
      },
    });
    renderWithClient(<AnnouncementDetail id="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Publish" }));
    expect(
      await screen.findByText("Its end time has already passed.")
    ).toBeTruthy();
  });

  it("saves an edited draft with the full audience", async () => {
    const { calls } = stubNgoApi({
      [ONE]: { body: DRAFT },
      [PATCH]: { body: { ...DRAFT, title: "Maintenance on Sunday" } },
    });
    renderWithClient(<AnnouncementDetail id="a1" />);
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    // The saved audience is already filled in.
    expect(
      (within(dialog).getByLabelText("Hospital staff") as HTMLInputElement)
        .checked
    ).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Title"), {
      target: { value: "Maintenance on Sunday" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save draft" }));

    expect(await screen.findByText("Draft saved.")).toBeTruthy();
    const patch = calls.find((c) => c.method === "PATCH");
    expect(patch?.body).toMatchObject({
      title: "Maintenance on Sunday",
      audience_portals: ["hospital", "ngo"],
    });
  });

  it("a published one cannot be edited, shows how many closed it, and is withdrawn with an optional reason", async () => {
    const { calls } = stubNgoApi({
      [ONE]: { body: { ...PUBLISHED, id: "a1" } },
      [WITHDRAW]: { body: { ...WITHDRAWN, id: "a1" } },
    });
    renderWithClient(<AnnouncementDetail id="a1" />);
    expect(await screen.findByText("3 people")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Withdraw",
    }) as HTMLButtonElement;
    // A reason is welcome, not required.
    expect(confirm.disabled).toBe(false);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: " Maintenance finished early. " },
    });
    fireEvent.click(confirm);

    expect(
      await screen.findByText("Withdrawn. It no longer shows.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Maintenance finished early.",
    });
  });

  it("a withdrawn one shows why, and has no actions", async () => {
    stubNgoApi({ [ONE]: { body: { ...WITHDRAWN, id: "a1" } } });
    renderWithClient(<AnnouncementDetail id="a1" />);
    expect(await screen.findByText("Maintenance finished early.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Withdraw" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("says when it does not exist", async () => {
    stubNgoApi({
      [ONE]: { status: 404, body: { detail: "Announcement not found." } },
    });
    renderWithClient(<AnnouncementDetail id="a1" />);
    expect(await screen.findByText("Announcement not found")).toBeTruthy();
  });
});
