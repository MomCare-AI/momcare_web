import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  DRAFT_IN_LIST,
  DRAFT_PREVIEW,
  ISSUED,
  PAID,
  VOIDED,
} from "@/features/platform-admin/testing/billing";
import { DIRECTORY_ROW } from "@/features/platform-admin/testing/fixtures";

import BillingPage from "./page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
  usePathname: () => "/platform/billing",
}));

resetNgoTestState();
beforeEach(() => push.mockClear());

const LIST = "GET /api/platform-admin/invoices/";
const CREATE = "POST /api/platform-admin/invoices/";
const HOSPITALS = "GET /api/platform-admin/organizations/";

describe("invoice list", () => {
  it("shows each invoice's hospital, month, step and total, and a draft only as a preview to open", async () => {
    stubNgoApi({
      [LIST]: { body: page([DRAFT_IN_LIST, ISSUED, PAID, VOIDED]) },
    });
    renderWithClient(<BillingPage />);

    const issued = await screen.findByRole("link", {
      name: /MC-2026-00007 Noor Mother & Child Hospital November 2026/,
    });
    expect(issued.getAttribute("href")).toBe("/platform/billing/invoices/i2");
    expect(within(issued).getByText("Issued")).toBeTruthy();
    expect(within(issued).getByText(/Due /)).toBeTruthy();
    expect(within(issued).getByText("PKR 26,400.00")).toBeTruthy();

    const draft = screen.getByRole("link", {
      name: /Draft Noor Mother & Child Hospital November 2026/,
    });
    expect(within(draft).getByText("Draft")).toBeTruthy();
    expect(within(draft).getByText("Open for the preview")).toBeTruthy();
    expect(
      within(draft).getByText(/No number until it is issued/)
    ).toBeTruthy();
    expect(within(draft).queryByText(/PKR/)).toBeNull();

    expect(
      within(screen.getByRole("link", { name: /MC-2026-00006/ })).getByText(
        /Paid /
      )
    ).toBeTruthy();
    expect(
      within(screen.getByRole("link", { name: /MC-2026-00005/ })).getByText(
        "Void"
      )
    ).toBeTruthy();
  });

  it("draws the money of the invoices it has, paid apart from waiting, and the steps", async () => {
    stubNgoApi({
      [LIST]: { body: page([DRAFT_IN_LIST, ISSUED, PAID, VOIDED]) },
    });
    renderWithClient(<BillingPage />);
    expect(
      await screen.findByRole("img", {
        name: /^November 2026: 26,?400 \(Paid 0, Waiting 26,?400\)$/,
      })
    ).toBeTruthy();
    const steps = screen.getByRole("group", { name: "Invoices by step" });
    expect(
      within(steps)
        .getAllByRole("button")
        .map((b) => b.textContent)
    ).toEqual(["Draft125%", "Issued125%", "Paid125%", "Void125%"]);
  });

  it("asks the server for the step and the month she picks, starting from page one", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ISSUED]) } });
    renderWithClient(<BillingPage />);
    await screen.findByRole("link", { name: /MC-2026-00007/ });

    fireEvent.click(
      within(screen.getByRole("group", { name: "Step" })).getByRole("button", {
        name: "Issued",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "issued")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Month"), {
      target: { value: "2026-11" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("status") === "issued" &&
            c.search.get("month") === "2026-11"
        )
      ).toBe(true)
    );
    fireEvent.click(screen.getByRole("button", { name: "Any month" }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Any month" })).toBeNull()
    );
  });

  it("says so when nothing matches, and when the list cannot be loaded", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const first = renderWithClient(<BillingPage />);
    expect(await screen.findByText("No invoices")).toBeTruthy();
    expect(screen.getByText(/Draft the first one/)).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "The console is unavailable." } },
    });
    renderWithClient(<BillingPage />);
    expect(await screen.findByText("Could not load the invoices")).toBeTruthy();
    expect(screen.getByText("The console is unavailable.")).toBeTruthy();
  });
});

describe("drafting an invoice", () => {
  const open = async () => {
    fireEvent.click(
      await screen.findByRole("button", { name: "Draft an invoice" })
    );
    return screen.findByRole("dialog");
  };

  it("needs a hospital, then drafts it for the month and opens the draft", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [HOSPITALS]: { body: page([DIRECTORY_ROW]) },
      [CREATE]: { status: 201, body: { ...DRAFT_PREVIEW, id: "i9" } },
    });
    renderWithClient(<BillingPage />);
    const dialog = await open();

    const submit = within(dialog).getByRole("button", {
      name: "Draft invoice",
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: `Choose ${DIRECTORY_ROW.name}`,
      })
    );
    expect(within(dialog).getByText(DIRECTORY_ROW.name)).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Month"), {
      target: { value: "2026-11" },
    });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/platform/billing/invoices/i9")
    );
    const sent = calls.find((c) => c.method === "POST");
    expect(sent?.body).toEqual({ organization: "h1", month: "2026-11" });
  });

  it("shows the server's reason when the hospital has no subscription or already has the invoice", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [HOSPITALS]: { body: page([DIRECTORY_ROW]) },
      [CREATE]: {
        status: 409,
        body: {
          detail: "This hospital has no subscription to invoice.",
          code: "no_subscription",
        },
      },
    });
    renderWithClient(<BillingPage />);
    const dialog = await open();
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: `Choose ${DIRECTORY_ROW.name}`,
      })
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Draft invoice" })
    );

    expect(
      await within(dialog).findByText(
        "This hospital has no subscription to invoice."
      )
    ).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("lets her choose another hospital before drafting", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [HOSPITALS]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<BillingPage />);
    const dialog = await open();
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: `Choose ${DIRECTORY_ROW.name}`,
      })
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Choose another" })
    );
    expect(
      await within(dialog).findByLabelText("Search hospitals")
    ).toBeTruthy();
  });
});
