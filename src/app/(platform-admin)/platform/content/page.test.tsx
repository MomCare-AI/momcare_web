import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  KIND_EMAIL,
  KIND_TIP,
  KINDS,
} from "@/features/platform-admin/testing/content";

import ContentPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/content/";

describe("content kinds", () => {
  it("lists every kind with what is live and what is waiting", async () => {
    stubNgoApi({ [LIST]: { body: page(KINDS) } });
    renderWithClient(<ContentPage />);

    const email = await screen.findByRole("link", { name: "Email wording" });
    expect(email.getAttribute("href")).toBe("/platform/content/email_template");
    expect(within(email).getByText("1 live · 1 draft")).toBeTruthy();

    const tips = screen.getByRole("link", { name: "Pregnancy tips" });
    expect(within(tips).getByText("Nothing changed yet")).toBeTruthy();

    expect(screen.getAllByRole("link")).toHaveLength(KINDS.length);
  });

  it("says plainly when the list cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "The console is unavailable." } },
    });
    renderWithClient(<ContentPage />);
    expect(
      await screen.findByText("Could not load the content kinds")
    ).toBeTruthy();
  });

  it("counts awaiting-approval and approved versions", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          {
            ...KIND_TIP,
            versions: {
              ...KIND_TIP.versions,
              submitted: 2,
              approved: 1,
              draft: 3,
            },
          },
          KIND_EMAIL,
        ]),
      },
    });
    renderWithClient(<ContentPage />);
    expect(
      await screen.findByText(
        "2 awaiting approval · 1 approved, not yet published · 3 drafts"
      )
    ).toBeTruthy();
  });
});
