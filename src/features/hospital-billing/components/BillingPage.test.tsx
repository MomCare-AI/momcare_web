import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  FEATURES,
  ISSUED,
  NO_PLAN,
  PAID,
  PAST_DUE,
  SUBSCRIPTION,
  TRIALING,
  USAGE,
  VOID,
  ZONE,
  row as featureRow,
} from "../testing/billing";
import { BillingPage } from "./BillingPage";

resetNgoTestState();

const ME = "/api/organization/me";
const base = {
  [`GET ${ME}/subscription/`]: { body: SUBSCRIPTION },
  [`GET ${ME}/invoices/`]: { body: page([ISSUED, PAID, VOID]) },
  [`GET ${ME}/invoices/i1/`]: { body: ISSUED },
  [`GET ${ME}/invoices/i1/file-link/`]: {
    body: {
      url: "https://files.example/inv.pdf",
      expires_in: 300,
      mime_type: "application/pdf",
      filename: "momcare-invoice-MC-2026-00011.pdf",
      file_expires_at: null,
    },
  },
  [`GET ${ME}/features/`]: { body: FEATURES },
};

/** A zone far from the one the machine is in, so a day shown on the wrong clock cannot look right. */
const FAR_ZONE = "Pacific/Pago_Pago";

const view = (zone: string | null = ZONE) =>
  renderWithClient(<BillingPage zone={zone} />);
const tab = (name: string) =>
  fireEvent.click(screen.getByRole("tab", { name }));
const dialog = () => within(screen.getByRole("dialog"));

describe("the plan", () => {
  it("shows the plan, its price, its state and the period", async () => {
    stubNgoApi(base);
    view();
    expect(await screen.findByText("Standard")).toBeTruthy();
    expect(screen.getByText("Active")).toBeTruthy();
    expect(
      screen.getByText("For one hospital with up to 200 pregnancies.")
    ).toBeTruthy();
    expect(screen.getByText("PKR 26,000.00")).toBeTruthy();
    expect(screen.getByText("1 Dec 2026 to 31 Dec 2026")).toBeTruthy();
    expect(screen.getByText("accounts@cityhospital.pk")).toBeTruthy();
    expect(screen.queryByText("Trial ends")).toBeNull();
  });

  it("says when the trial ends, only during a trial", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/subscription/`]: { body: TRIALING } });
    view();
    expect(await screen.findByText("Trial")).toBeTruthy();
    expect(screen.getByText("Trial ends")).toBeTruthy();
    expect(screen.getByText("10 Jan 2027")).toBeTruthy();
  });

  it("leaves the trial's end blank rather than inventing one", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/subscription/`]: {
        body: { ...TRIALING, trial_ends_on: null },
      },
    });
    view();
    const label = await screen.findByText("Trial ends");
    expect(label.nextElementSibling?.textContent).toBe("—");
  });

  it("says nothing about an overdue invoice while the plan is in good standing", async () => {
    stubNgoApi(base);
    view();
    await screen.findByText("Standard");
    expect(
      screen.queryByText(/Nothing in the portal is blocked or switched off/)
    ).toBeNull();
  });

  it("says an overdue invoice blocks nothing", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/subscription/`]: { body: PAST_DUE } });
    view();
    expect(await screen.findByText("Past due")).toBeTruthy();
    expect(
      screen.getByText(
        /Nothing in the portal is blocked or switched off because of it/
      )
    ).toBeTruthy();
  });

  it("says no plan has been set, and still shows the month's usage", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/subscription/`]: { body: NO_PLAN } });
    view();
    expect(
      await screen.findByText("No plan has been set for this hospital")
    ).toBeTruthy();
    expect(screen.getByText("Usage in December 2026")).toBeTruthy();
    expect(screen.queryByText("Monthly price")).toBeNull();
  });

  it("says why the plan could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/subscription/`]: {
        status: 403,
        body: { detail: "Hospital administrators only." },
      },
    });
    view();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Hospital administrators only."
    );
  });
});

describe("the month's usage", () => {
  it("shows each counter beside what the plan includes, and names the one that is over", async () => {
    stubNgoApi(base);
    view();
    const preg = await screen.findByLabelText("Active pregnancies");
    expect(
      within(preg).getByText("210 pregnancies of 200 included")
    ).toBeTruthy();
    expect(within(preg).getByText("Over the included amount")).toBeTruthy();
    const readings = screen.getByLabelText("Readings received");
    expect(
      within(readings).getByText("1,200 readings of 50,000 included")
    ).toBeTruthy();
    expect(within(readings).queryByText("Over the included amount")).toBeNull();
    expect(screen.getAllByText("Over the included amount")).toHaveLength(1);
  });

  it("says a counter with no limit has none, and that a snapshot is counted today", async () => {
    stubNgoApi(base);
    view();
    expect(
      within(await screen.findByLabelText("Emails sent")).getByText(
        "90 emails · the plan sets no limit"
      )
    ).toBeTruthy();
    const stored = screen.getByLabelText("Stored files");
    expect(
      within(stored).getByText("Counted today, not over the month.")
    ).toBeTruthy();
    expect(
      within(screen.getByLabelText("Readings received")).queryByText(
        /Counted today/
      )
    ).toBeNull();
  });

  it("says that going over blocks nothing", async () => {
    stubNgoApi(base);
    view();
    expect(
      await screen.findByText(
        /Going over an amount is never blocked: billing never limits clinical care/
      )
    ).toBeTruthy();
  });

  it("breaks the readings down by where they came from, and leaves out an empty source", async () => {
    stubNgoApi(base);
    view();
    expect(
      await screen.findByText("200 typed by staff, 1,000 from a band")
    ).toBeTruthy();
  });

  it("names the verified lab reports, and a source it has not heard of by its own name", async () => {
    const usage = {
      ...USAGE,
      counters: {
        ...USAGE.counters,
        readings_by_source: { lab_report: 5, kiosk: 7, manual: 0 },
      },
    };
    stubNgoApi({
      ...base,
      [`GET ${ME}/subscription/`]: { body: { ...SUBSCRIPTION, usage } },
    });
    view();
    expect(
      await screen.findByText("5 from a verified lab report, 7 kiosk")
    ).toBeTruthy();
  });

  it("shows the AI cost as the provider reported it, with the calls that reported none", async () => {
    stubNgoApi(base);
    view();
    const cost = (
      await screen.findByText("AI cost reported by the provider")
    ).closest("[data-testid='figure']");
    expect(cost?.querySelector("dd")?.textContent).toBe("US$ 0.1234");
    expect(cost?.textContent).toContain("2 calls reported no cost");
    expect(screen.getByText(/never added to an invoice/)).toBeTruthy();
  });

  it("says none was reported rather than showing zero", async () => {
    const usage = {
      ...USAGE,
      counters: {
        ...USAGE.counters,
        ai_cost_usd: null,
        ai_calls_without_cost: 0,
      },
    };
    stubNgoApi({
      ...base,
      [`GET ${ME}/subscription/`]: { body: { ...SUBSCRIPTION, usage } },
    });
    view();
    expect(await screen.findByText("None reported")).toBeTruthy();
  });
});

describe("the invoices", () => {
  const open = async () => {
    stubNgoApi(base);
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
  };

  it("lists each by month, state, number and total, with what matters for its state", async () => {
    await open();
    const issued = screen.getByRole("article", {
      name: "Invoice MC-2026-00011",
    });
    expect(within(issued).getByText("November 2026")).toBeTruthy();
    expect(within(issued).getByText("Issued")).toBeTruthy();
    expect(
      within(issued).getByText(
        "MC-2026-00011 · PKR 27,000.00 · due 14 Dec 2026"
      )
    ).toBeTruthy();
    const paid = screen.getByRole("article", { name: "Invoice MC-2026-00010" });
    expect(
      within(paid).getByText("MC-2026-00010 · PKR 27,000.00 · paid 5 Nov 2026")
    ).toBeTruthy();
    const voided = screen.getByRole("article", {
      name: "Invoice MC-2026-00009",
    });
    expect(within(voided).getByText("Void")).toBeTruthy();
    expect(
      within(voided).getByText("MC-2026-00009 · PKR 27,000.00")
    ).toBeTruthy();
  });

  it("does not show a payment date on an invoice that is not paid", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: {
        body: page([{ ...ISSUED, paid_at: "2026-11-05T09:00:00Z" }]),
      },
    });
    view();
    tab("Invoices");
    const issued = await screen.findByRole("article", {
      name: "Invoice MC-2026-00011",
    });
    expect(
      within(issued).getByText(
        "MC-2026-00011 · PKR 27,000.00 · due 14 Dec 2026"
      )
    ).toBeTruthy();
  });

  it("writes every day on the hospital's own clock", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/invoices/i2/`]: { body: PAID } });
    view(FAR_ZONE);
    tab("Invoices");
    // 09:00 UTC on 5 Nov is still 4 Nov in Pago Pago; 20:30 UTC on 30 Nov is 30 Nov there, 1 Dec in Karachi.
    const paid = await screen.findByRole("article", {
      name: "Invoice MC-2026-00010",
    });
    expect(
      within(paid).getByText("MC-2026-00010 · PKR 27,000.00 · paid 4 Nov 2026")
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Open MC-2026-00010" }));
    await dialog().findByText("Charges");
    expect(dialog().getByText("4 Nov 2026")).toBeTruthy();
    expect(dialog().getByText("30 Nov 2026")).toBeTruthy();
  });

  it("keeps the state chosen when going to the next page", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: () => ({
        body: { ...page([ISSUED]), count: 2, total_pages: 2 },
      }),
    });
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "issued" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "issued")).toBe(true)
    );
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    expect(
      calls
        .filter((c) => c.search.get("page") === "2")
        .every((c) => c.search.get("status") === "issued")
    ).toBe(true);
  });

  it("asks for all of them at first, then only the state chosen", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: (c) => ({
        body: page(
          c.search.get("status") === "paid" ? [PAID] : [ISSUED, PAID, VOID]
        ),
      }),
    });
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "paid" },
    });
    expect(
      await screen.findByRole("article", { name: "Invoice MC-2026-00010" })
    ).toBeTruthy();
    expect(
      screen.queryByRole("article", { name: "Invoice MC-2026-00011" })
    ).toBeNull();
  });

  it("sends no status until one is chosen", async () => {
    const { calls } = stubNgoApi(base);
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    expect(
      calls.find((c) => c.pathname === `${ME}/invoices/`)?.search.get("status")
    ).toBeNull();
  });

  it("opens one with its charges, frozen figures and dates on the hospital's clock", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Open MC-2026-00011" }));
    await dialog().findByText("Charges");
    expect(dialog().getByText("Standard plan (monthly)")).toBeTruthy();
    expect(dialog().getByText("Monthly price")).toBeTruthy();
    expect(
      dialog().getByText(
        "210 used, 200 included, 10 charged at PKR 100.00 each"
      )
    ).toBeTruthy();
    expect(dialog().getByText("PKR 27,000.00")).toBeTruthy();
    expect(dialog().getByText("1 Nov 2026 to 30 Nov 2026")).toBeTruthy();
    // 20:30 UTC on 30 Nov is 1 Dec in Karachi.
    expect(dialog().getByText("1 Dec 2026")).toBeTruthy();
    expect(
      dialog().getByText(/frozen when the invoice was issued/)
    ).toBeTruthy();
  });

  it("shows each charge with its amount in the invoice's own currency", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Open MC-2026-00011" }));
    await dialog().findByText("Charges");
    expect(dialog().getByText("PKR 26,000.00")).toBeTruthy();
    expect(dialog().getByText("PKR 1,000.00")).toBeTruthy();
  });

  it("names the invoice by its number, with the month beneath it", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Open MC-2026-00011" }));
    await dialog().findByText("Charges");
    expect(
      screen.getByRole("dialog", { name: "Invoice MC-2026-00011" })
    ).toBeTruthy();
    expect(dialog().getByText("November 2026")).toBeTruthy();
  });

  it("calls an invoice without a number just 'Invoice'", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/i1/`]: { body: { ...ISSUED, number: null } },
    });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    expect(screen.getByRole("dialog", { name: "Invoice" })).toBeTruthy();
  });

  it("leaves the due day blank when there is none", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/i1/`]: { body: { ...ISSUED, due_on: null } },
    });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    expect(dialog().getByText("Due").nextElementSibling?.textContent).toBe("—");
  });

  it("shows a payment or a void only on an invoice that is paid or void", async () => {
    const odd = {
      ...ISSUED,
      paid_at: "2026-11-05T09:00:00Z",
      paid_reference: "TT-1",
      voided_at: "2026-10-02T09:00:00Z",
      void_reason: "Wrong plan.",
    };
    stubNgoApi({ ...base, [`GET ${ME}/invoices/i1/`]: { body: odd } });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    for (const label of [
      "Paid",
      "Payment reference",
      "Voided",
      "Why it was voided",
    ])
      expect(dialog().queryByText(label)).toBeNull();
  });

  it("gets the PDF through a signed link made on click", async () => {
    const { calls } = stubNgoApi(base);
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    expect(calls.some((c) => c.pathname.endsWith("/file-link/"))).toBe(false);
    fireEvent.click(dialog().getByRole("button", { name: "Get the PDF" }));
    const link = await dialog().findByRole("link", {
      name: "Open momcare-invoice-MC-2026-00011.pdf",
    });
    expect(link.getAttribute("href")).toBe("https://files.example/inv.pdf");
    expect(dialog().getByText("link works for 5 min")).toBeTruthy();
  });

  it("says why the PDF could not be made", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/i1/file-link/`]: {
        status: 409,
        body: { detail: "A draft has no file; issue it first." },
      },
    });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    fireEvent.click(dialog().getByRole("button", { name: "Get the PDF" }));
    expect((await dialog().findByRole("alert")).textContent).toContain(
      "A draft has no file"
    );
  });

  it("shows when and how a paid invoice was paid", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/invoices/i2/`]: { body: PAID } });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00010" })
    );
    await dialog().findByText("Charges");
    expect(dialog().getByText("5 Nov 2026")).toBeTruthy();
    expect(dialog().getByText("TT-4471")).toBeTruthy();
    expect(dialog().queryByText("Why it was voided")).toBeNull();
  });

  it("shows why a void invoice was voided", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/invoices/i3/`]: { body: VOID } });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00009" })
    );
    await dialog().findByText("Charges");
    expect(dialog().getByText("Issued to the wrong plan.")).toBeTruthy();
    expect(dialog().queryByText("Payment reference")).toBeNull();
  });

  it("offers no PDF when the invoice has none", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/i1/`]: { body: { ...ISSUED, has_file: false } },
    });
    view();
    tab("Invoices");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open MC-2026-00011" })
    );
    await dialog().findByText("Charges");
    expect(dialog().queryByRole("button", { name: "Get the PDF" })).toBeNull();
  });

  it("says plainly when there are none, and why a list could not be read", async () => {
    stubNgoApi({ ...base, [`GET ${ME}/invoices/`]: { body: page([]) } });
    const first = view();
    tab("Invoices");
    expect(await screen.findByText("No invoices")).toBeTruthy();
    first.unmount();
    stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: {
        status: 500,
        body: { detail: "Billing is down." },
      },
    });
    view();
    tab("Invoices");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Billing is down."
    );
  });

  it("pages through them", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: (c) => ({
        body:
          c.search.get("page") === "2"
            ? { ...page([VOID]), page: 2, count: 2, total_pages: 2 }
            : { ...page([ISSUED]), count: 2, total_pages: 2 },
      }),
    });
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("article", { name: "Invoice MC-2026-00009" })
    ).toBeTruthy();
    expect(
      calls
        .filter((c) => c.pathname === `${ME}/invoices/`)
        .map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });

  it("starts again at the first page when the filter changes", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${ME}/invoices/`]: (c) => ({
        body: {
          ...page([ISSUED]),
          count: 2,
          total_pages: c.search.get("status") ? 1 : 2,
        },
      }),
    });
    view();
    tab("Invoices");
    await screen.findByRole("article", { name: "Invoice MC-2026-00011" });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "issued" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "issued")).toBe(true)
    );
    expect(
      calls
        .filter((c) => c.search.get("status") === "issued")
        .every((c) => c.search.get("page") === null)
    ).toBe(true);
  });
});

describe("the features", () => {
  const open = async () => {
    stubNgoApi(base);
    view();
    tab("Features");
    await screen.findByRole("article", { name: "Appointments" });
  };

  it("says who switches them", async () => {
    await open();
    expect(
      screen.getByText(
        "Feature switches are set by the MomCare platform team. Contact support to change one."
      )
    ).toBeTruthy();
  });

  it("marks a safety feature as always on, and an ordinary one on", async () => {
    await open();
    expect(
      within(
        screen.getByRole("article", { name: "Sign-in and accounts" })
      ).getByText("Always on")
    ).toBeTruthy();
    expect(
      within(screen.getByRole("article", { name: "Appointments" })).getByText(
        "On"
      )
    ).toBeTruthy();
  });

  it("marks one switched off, with the day and the reason on the hospital's clock", async () => {
    await open();
    const off = screen.getByRole("article", { name: "Daily food log" });
    expect(within(off).getByText("Off")).toBeTruthy();
    // 20:30 UTC on 1 Dec is already 2 Dec in Karachi.
    expect(
      within(off).getByText(
        "Switched off on 2 Dec 2026: Not part of the pilot."
      )
    ).toBeTruthy();
  });

  it("writes the day it was switched off on the hospital's own clock", async () => {
    stubNgoApi(base);
    view(FAR_ZONE);
    tab("Features");
    // 20:30 UTC on 1 Dec is still 1 Dec in Pago Pago, but 2 Dec in Karachi.
    expect(
      await screen.findByText(
        "Switched off on 1 Dec 2026: Not part of the pilot."
      )
    ).toBeTruthy();
  });

  it("gives the reason without a day when none was kept", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/features/`]: {
        body: {
          ...FEATURES,
          features: [
            featureRow("nutrition", "Daily food log", {
              enabled: false,
              effective: false,
              reason: "Not part of the pilot.",
            }),
          ],
        },
      },
    });
    view();
    tab("Features");
    expect(
      await screen.findByText("Switched off: Not part of the pilot.")
    ).toBeTruthy();
  });

  it("says nothing of a switch-off for a safety feature that is always on", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/features/`]: {
        body: {
          ...FEATURES,
          features: [
            featureRow("sign_in", "Sign-in and accounts", {
              locked: true,
              enabled: false,
              reason: "Old note.",
            }),
          ],
        },
      },
    });
    view();
    tab("Features");
    const article = await screen.findByRole("article", {
      name: "Sign-in and accounts",
    });
    expect(within(article).getByText("Always on")).toBeTruthy();
    expect(within(article).queryByText(/Switched off/)).toBeNull();
  });

  it("does not say a feature that works, or one switched off by the team, needs anything", async () => {
    await open();
    expect(
      within(screen.getByRole("article", { name: "Appointments" })).queryByText(
        /Off because it needs/
      )
    ).toBeNull();
    expect(
      within(
        screen.getByRole("article", { name: "Daily food log" })
      ).queryByText(/Off because it needs/)
    ).toBeNull();
  });

  it("joins what a feature needs with 'and', and names an unknown one by its key", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/features/`]: {
        body: {
          ...FEATURES,
          features: [
            featureRow("nutrition", "Daily food log"),
            featureRow("appointments", "Appointments"),
            featureRow("a", "Needs two", {
              depends_on: ["nutrition", "appointments"],
              effective: false,
            }),
            featureRow("b", "Needs a stranger", {
              depends_on: ["mystery_key"],
              effective: false,
            }),
          ],
        },
      },
    });
    view();
    tab("Features");
    expect(
      await screen.findByText(
        "Off because it needs Daily food log and Appointments, which is off."
      )
    ).toBeTruthy();
    expect(
      screen.getByText("Off because it needs mystery_key, which is off.")
    ).toBeTruthy();
  });

  it("says a feature is off because the one it needs is off, and does not blame the MomCare team", async () => {
    await open();
    const dep = screen.getByRole("article", { name: "Meal photo recognition" });
    expect(within(dep).getByText("Off")).toBeTruthy();
    expect(
      within(dep).getByText(
        "Off because it needs Daily food log, which is off."
      )
    ).toBeTruthy();
    expect(within(dep).queryByText(/Switched off/)).toBeNull();
  });

  it("offers nothing to change", async () => {
    await open();
    expect(
      screen.queryByRole("button", { name: /switch|turn|enable|disable/i })
    ).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("says why the features could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${ME}/features/`]: {
        status: 404,
        body: { detail: "This account is not attached to a hospital." },
      },
    });
    view();
    tab("Features");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "not attached to a hospital"
    );
  });
});

describe("the tabs", () => {
  it("asks for nothing a tab is not showing", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await screen.findByText("Standard");
    expect(calls.some((c) => c.pathname.includes("/invoices/"))).toBe(false);
    expect(calls.some((c) => c.pathname.includes("/features/"))).toBe(false);
  });

  it("marks the open tab", async () => {
    stubNgoApi(base);
    view();
    expect(
      screen
        .getByRole("tab", { name: "Plan and usage" })
        .getAttribute("aria-selected")
    ).toBe("true");
    tab("Invoices");
    expect(
      screen
        .getByRole("tab", { name: "Invoices" })
        .getAttribute("aria-selected")
    ).toBe("true");
    expect(
      screen
        .getByRole("tab", { name: "Plan and usage" })
        .getAttribute("aria-selected")
    ).toBe("false");
  });
});
