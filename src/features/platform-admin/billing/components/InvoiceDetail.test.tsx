import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi, type StubRoute } from "@/features/ngo/testing/stubNgoApi";
import type { Invoice } from "@/features/platform-admin/billing/types";
import {
  DRAFT_PREVIEW,
  ISSUED,
  PAID,
  VOIDED,
} from "@/features/platform-admin/testing/billing";

import { InvoiceDetail } from "./InvoiceDetail";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/billing/invoices/i1",
}));

resetNgoTestState();

const at = (id: string) => `/api/platform-admin/invoices/${id}/`;

const open = (inv: Invoice, extra: Record<string, StubRoute> = {}) => {
  const stub = stubNgoApi({ [`GET ${at(inv.id)}`]: { body: inv }, ...extra });
  renderWithClient(<InvoiceDetail id={inv.id} />);
  return stub;
};

const buttons = () =>
  screen
    .getAllByRole("button")
    .map((b) => b.textContent)
    .filter((t) => ["Issue", "Mark as paid", "Void"].includes(t ?? ""));

describe("a draft invoice", () => {
  it("shows the live preview and says it is not final", async () => {
    open(DRAFT_PREVIEW);
    expect(
      await screen.findByRole("heading", { name: "Draft invoice" })
    ).toBeTruthy();
    expect(screen.getByText("Live preview")).toBeTruthy();
    expect(screen.getByText("District Standard plan (monthly)")).toBeTruthy();
    expect(screen.getAllByText("PKR 26,000.00").length).toBeGreaterThan(0);
    expect(screen.getByText("PKR 26,400.00")).toBeTruthy();
    expect(
      screen.getByText(/A draft prices the month with the plan as it is now/)
    ).toBeTruthy();
    expect(screen.getByText(/Live figures for the month so far/)).toBeTruthy();
    expect(buttons()).toEqual(["Issue", "Void"]);
    // No file exists before it is issued.
    expect(screen.queryByRole("button", { name: /invoice PDF/i })).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Noor Mother & Child Hospital" })
        .getAttribute("href")
    ).toBe("/platform/billing/hospitals/h1");
  });

  it("shows what was used, with the AI cost as information only", async () => {
    open(DRAFT_PREVIEW);
    await screen.findByText("What was used");
    expect(
      screen.getByText(
        /18,000 \(3,000 typed by staff, 14,500 from a band, 500 from a verified lab report\)/
      )
    ).toBeTruthy();
    expect(
      screen.getByText("US$ 1.2300 (12 calls reported no cost)")
    ).toBeTruthy();
    expect(screen.getByText(/never added to the invoice/)).toBeTruthy();
  });

  it("issues it with the due date she picked and says who was told", async () => {
    const { calls } = open(DRAFT_PREVIEW, {
      [`POST ${at("i1")}issue/`]: { body: { ...ISSUED, id: "i1" } },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Issue" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/cannot be edited afterwards/)
    ).toBeTruthy();

    const due = new Date(Date.now() + 10 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    fireEvent.change(within(dialog).getByLabelText("Due date"), {
      target: { value: due },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Issue invoice" })
    );

    expect(
      await screen.findByText(
        "Invoice MC-2026-00007 issued. The hospital's administrators were told."
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      due_on: due,
    });
  });

  it("sends no due date when she leaves it blank", async () => {
    const { calls } = open(DRAFT_PREVIEW, {
      [`POST ${at("i1")}issue/`]: { body: { ...ISSUED, id: "i1" } },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Issue" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Issue invoice",
      })
    );
    await screen.findByText(/issued\. The hospital/);
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({});
  });

  it.each([
    [
      "period_not_ended",
      "The month has not ended yet; its usage is still growing.",
    ],
    ["in_trial", "That month falls inside the hospital's free trial."],
  ])(
    "shows the server's reason when issuing is refused (%s)",
    async (code, detail) => {
      open(DRAFT_PREVIEW, {
        [`POST ${at("i1")}issue/`]: { status: 409, body: { detail, code } },
      });
      fireEvent.click(await screen.findByRole("button", { name: "Issue" }));
      const dialog = await screen.findByRole("dialog");
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Issue invoice" })
      );
      expect(await within(dialog).findByText(detail)).toBeTruthy();
    }
  );

  it("voids a draft only with a reason", async () => {
    const { calls } = open(DRAFT_PREVIEW, {
      [`POST ${at("i1")}void/`]: { body: { ...VOIDED, id: "i1" } },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Void" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Void invoice",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/^Reason/), {
      target: { value: " Drafted for the wrong month. " },
    });
    fireEvent.click(confirm);
    expect(await screen.findByText("Invoice voided.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Drafted for the wrong month.",
    });
  });
});

describe("an issued invoice", () => {
  it("is frozen, can be paid or voided, and has a PDF", async () => {
    open(ISSUED);
    expect(
      await screen.findByRole("heading", { name: "MC-2026-00007" })
    ).toBeTruthy();
    expect(screen.queryByText("Live preview")).toBeNull();
    expect(screen.getByText(/frozen when the invoice was issued/)).toBeTruthy();
    expect(screen.getByText(/by root@momcare\.test/)).toBeTruthy();
    expect(buttons()).toEqual(["Mark as paid", "Void"]);
    expect(
      screen.getByRole("button", { name: /Open invoice PDF|invoice PDF/i })
    ).toBeTruthy();
  });

  it("asks for the signed link only when she opens the PDF, then shows it", async () => {
    const { calls } = open(ISSUED, {
      [`GET ${at("i2")}file-link/`]: {
        body: {
          url: "https://files.example/invoice.pdf?token=abc",
          expires_in: 300,
          mime_type: "application/pdf",
          filename: "MC-2026-00007.pdf",
          file_expires_at: null,
        },
      },
    });
    await screen.findByRole("heading", { name: "MC-2026-00007" });
    expect(calls.some((c) => c.pathname.endsWith("file-link/"))).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /invoice PDF/i }));
    const link = await screen.findByRole("link", {
      name: /MC-2026-00007\.pdf/,
    });
    expect(link.getAttribute("href")).toBe(
      "https://files.example/invoice.pdf?token=abc"
    );
  });

  it("records a payment now when no date is given, and needs a reference", async () => {
    const { calls } = open(ISSUED, {
      [`POST ${at("i2")}mark-paid/`]: { body: PAID },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as paid" })
    );
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Mark as paid",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);

    fireEvent.change(within(dialog).getByLabelText("Payment reference"), {
      target: { value: "  HBL TRX-118842 " },
    });
    fireEvent.click(confirm);
    expect(await screen.findByText("Payment recorded.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      paid_reference: "HBL TRX-118842",
    });
  });

  it("records an earlier day at midday UTC, and today as now", async () => {
    const { calls } = open(ISSUED, {
      [`POST ${at("i2")}mark-paid/`]: { body: PAID },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as paid" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Payment reference"), {
      target: { value: "TRX-1" },
    });

    const today = new Date().toISOString().slice(0, 10);
    fireEvent.change(within(dialog).getByLabelText("Paid on"), {
      target: { value: today },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Mark as paid" })
    );
    await screen.findByText("Payment recorded.");
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      paid_reference: "TRX-1",
    });
  });

  it("sends the earlier day it was paid", async () => {
    const { calls } = open(
      { ...ISSUED, issued_at: "2026-11-01T10:00:00Z" },
      { [`POST ${at("i2")}mark-paid/`]: { body: PAID } }
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as paid" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Payment reference"), {
      target: { value: "TRX-1" },
    });
    fireEvent.change(within(dialog).getByLabelText("Paid on"), {
      target: { value: "2026-11-20" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Mark as paid" })
    );
    await screen.findByText("Payment recorded.");
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      paid_reference: "TRX-1",
      paid_at: "2026-11-20T12:00:00Z",
    });
  });

  it("shows the server's reason when a payment is refused", async () => {
    open(ISSUED, {
      [`POST ${at("i2")}mark-paid/`]: {
        status: 400,
        body: {
          detail: "The payment cannot predate the invoice.",
          code: "invalid_paid_at",
        },
      },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as paid" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Payment reference"), {
      target: { value: "TRX-1" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Mark as paid" })
    );
    expect(
      await within(dialog).findByText("The payment cannot predate the invoice.")
    ).toBeTruthy();
  });
});

describe("a paid or voided invoice", () => {
  it("a paid one can only be opened as a file, with the payment recorded", async () => {
    open(PAID);
    await screen.findByRole("heading", { name: "MC-2026-00006" });
    expect(buttons()).toEqual([]);
    expect(screen.getByText("HBL bank transfer TRX-2026-118842")).toBeTruthy();
    expect(screen.getByText(/recorded by root@momcare\.test/)).toBeTruthy();
  });

  it("a voided one has no steps left and keeps its reason", async () => {
    open(VOIDED);
    await screen.findByRole("heading", { name: "MC-2026-00005" });
    expect(buttons()).toEqual([]);
    expect(screen.getByText("Drafted for the wrong month.")).toBeTruthy();
  });

  it("a draft voided before issue says so and offers no PDF it cannot make", async () => {
    // The server empties a voided draft and still says has_file; the file link
    // then answers 409 "A draft has no file; issue it first."
    open({
      ...VOIDED,
      number: null,
      lines: [],
      subtotal: null,
      usage: {},
      has_file: true,
    });
    await screen.findByRole("heading", { name: "Draft invoice" });
    expect(screen.getByText("Voided before it was issued")).toBeTruthy();
    expect(screen.queryByText("Nothing to price yet")).toBeNull();
    expect(screen.queryByRole("button", { name: /invoice PDF/i })).toBeNull();
    for (const step of ["Issue", "Mark as paid", "Void"])
      expect(screen.queryByRole("button", { name: step })).toBeNull();
  });
});

describe("loading", () => {
  it("says so when the invoice is not found", async () => {
    stubNgoApi({
      [`GET ${at("nope")}`]: {
        status: 404,
        body: { detail: "Invoice not found." },
      },
    });
    renderWithClient(<InvoiceDetail id="nope" />);
    expect(await screen.findByText("Invoice not found")).toBeTruthy();
  });

  it("says plainly when it cannot be loaded", async () => {
    stubNgoApi({
      [`GET ${at("i1")}`]: {
        status: 500,
        body: { detail: "The console is unavailable." },
      },
    });
    renderWithClient(<InvoiceDetail id="i1" />);
    await waitFor(() =>
      expect(screen.getByText("Could not load this invoice")).toBeTruthy()
    );
    expect(screen.getByText("The console is unavailable.")).toBeTruthy();
  });
});
