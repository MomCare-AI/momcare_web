import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import type { ContentKeyRow } from "@/features/platform-admin/content/types";
import {
  EMAIL_KEY,
  EMAIL_KEY_LOCKED,
  KINDS,
} from "@/features/platform-admin/testing/content";

import { ContentKeys } from "./ContentKeys";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));

resetNgoTestState();
beforeEach(() => push.mockClear());

const ROOT = "GET /api/platform-admin/content/";

const stubs = (type: string, label: string, results: ContentKeyRow[]) =>
  stubNgoApi({
    [ROOT]: (req) => ({
      body: req.search.get("type")
        ? { type, label, count: results.length, results }
        : page(KINDS),
    }),
  });

const OTHER: ContentKeyRow = {
  ...EMAIL_KEY,
  key: "password_reset",
  label: "Password reset",
  published_version: null,
  drafts: 0,
  awaiting_approval: 2,
  approved: 1,
};

describe("content keys", () => {
  it("shows what is live and what is waiting for each key", async () => {
    stubs("email_template", "Email wording", [EMAIL_KEY, OTHER]);
    renderWithClient(<ContentKeys type="email_template" />);

    const live = await screen.findByRole("link", { name: "Staff invitation" });
    expect(live.getAttribute("href")).toBe(
      "/platform/content/email_template/staff_invitation"
    );
    expect(within(live).getByText("Version 2 is live")).toBeTruthy();
    expect(within(live).getByText(/1 draft/)).toBeTruthy();

    const waiting = screen.getByRole("link", { name: "Password reset" });
    expect(within(waiting).getByText("Built-in text")).toBeTruthy();
    expect(
      within(waiting).getByText(
        /2 awaiting approval · 1 approved, not yet published/
      )
    ).toBeTruthy();
  });

  it("shows a locked email as plain text with no way in", async () => {
    stubs("email_template", "Email wording", [EMAIL_KEY, EMAIL_KEY_LOCKED]);
    renderWithClient(<ContentKeys type="email_template" />);

    expect(await screen.findByText("alert_high")).toBeTruthy();
    expect(screen.getByText("Never changed here")).toBeTruthy();
    expect(screen.getByText("Safety emails are fixed wording.")).toBeTruthy();
    expect(
      screen.queryByRole("link", { name: /alert_high|Safety emails/ })
    ).toBeNull();
  });

  it("filters by key or label", async () => {
    stubs("email_template", "Email wording", [EMAIL_KEY, OTHER]);
    renderWithClient(<ContentKeys type="email_template" />);
    await screen.findByRole("link", { name: "Staff invitation" });

    fireEvent.change(screen.getByLabelText("Search this content"), {
      target: { value: "reset" },
    });
    expect(screen.queryByRole("link", { name: "Staff invitation" })).toBeNull();
    expect(screen.getByRole("link", { name: "Password reset" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Search this content"), {
      target: { value: "zzz" },
    });
    expect(screen.getByText("No content matches.")).toBeTruthy();
  });

  it("offers no way to add a key for a kind with a fixed list", async () => {
    stubs("email_template", "Email wording", [EMAIL_KEY]);
    renderWithClient(<ContentKeys type="email_template" />);
    await screen.findByRole("link", { name: "Staff invitation" });
    expect(screen.queryByLabelText(/Add a new one/)).toBeNull();
  });

  it("turns a new tip's name into a short slug and opens it", async () => {
    stubs("tip", "Pregnancy tips", []);
    renderWithClient(<ContentKeys type="tip" />);

    expect(await screen.findByText("Add the first one above.")).toBeTruthy();
    const start = screen.getByRole("button", { name: "Start" });
    expect((start as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Add a new one (a short name)"), {
      target: { value: "  Drink More Water! " },
    });
    fireEvent.click(start);
    expect(push).toHaveBeenCalledWith("/platform/content/tip/drink-more-water");
  });

  it("keys a country's helplines by its code in capitals", async () => {
    stubs("crisis_helpline", "Crisis helplines", []);
    renderWithClient(<ContentKeys type="crisis_helpline" />);

    fireEvent.change(
      await screen.findByLabelText("Add a country (two letters)"),
      { target: { value: " pk " } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(push).toHaveBeenCalledWith("/platform/content/crisis_helpline/PK");
  });

  it("says plainly when the keys cannot be loaded", async () => {
    stubNgoApi({
      [ROOT]: (req) =>
        req.search.get("type")
          ? { status: 404, body: { detail: "Unknown content type." } }
          : { body: page(KINDS) },
    });
    renderWithClient(<ContentKeys type="nonsense" />);
    expect(await screen.findByText("Could not load this content")).toBeTruthy();
    expect(screen.getByText("Unknown content type.")).toBeTruthy();
  });
});
