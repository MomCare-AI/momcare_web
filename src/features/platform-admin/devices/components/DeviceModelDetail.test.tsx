import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  MODEL_APPROVED,
  MODEL_NEW,
  MODEL_RETIRED,
  REPORT_PASS,
  REPORT_THIN,
  VALIDATION,
  VALIDATION_WITHDRAWN,
} from "@/features/platform-admin/testing/devices";

import { DeviceModelDetail } from "./DeviceModelDetail";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
}));

resetNgoTestState();
beforeEach(() => replace.mockClear());

const ONE = "GET /api/platform-admin/device-models/m1/";
const VALIDATIONS = "GET /api/platform-admin/device-models/m1/validations/";
const REPORT = "GET /api/platform-admin/device-models/m1/calibration-report/";
const APPROVE = "POST /api/platform-admin/device-models/m1/validations/";
const REVOKE =
  "POST /api/platform-admin/device-models/m1/validations/v1/revoke/";
const PATCH = "PATCH /api/platform-admin/device-models/m1/";
const DELETE = "DELETE /api/platform-admin/device-models/m1/";

const routes = () => ({
  [ONE]: { body: MODEL_APPROVED },
  [VALIDATIONS]: { body: page([VALIDATION, VALIDATION_WITHDRAWN]) },
  [REPORT]: { body: REPORT_PASS },
});

describe("band model page", () => {
  it("shows the model, its evidence and the cuff agreement", async () => {
    const { calls } = stubNgoApi(routes());
    renderWithClient(<DeviceModelDetail id="m1" />);

    expect(
      await screen.findByRole("heading", {
        name: "Aurora Wearables MamaBand 2",
      })
    ).toBeTruthy();
    expect(screen.getByText("2.4.1", { selector: "dd" })).toBeTruthy();
    expect(screen.getByText("12 across all hospitals")).toBeTruthy();

    // Evidence: one standing approval, one withdrawn with its reason.
    expect(await screen.findByText("Firmware 2.4.1")).toBeTruthy();
    expect(screen.getByText("Firmware 2.3.0")).toBeTruthy();
    expect(screen.getByText("Withdrawn")).toBeTruthy();
    expect(
      screen.getByText(/Vendor recalled 2\.3\.0 \(battery fault\)\./)
    ).toBeTruthy();

    // The report: counts and statistics, pooled over every version at first.
    expect(await screen.findByText("Passes the screening")).toBeTruthy();
    const figure = (label: string) =>
      screen.getByText(label, { selector: ".mc-figs span" }).parentElement
        ?.textContent;
    expect(figure("checks")).toBe("320checks");
    expect(figure("matched")).toBe("300matched");
    expect(figure("hospitals")).toBe("4hospitals");
    expect(screen.getByText("15 not yet matched, 5 voided")).toBeTruthy();
    expect(screen.getByText(/Every firmware version pooled/)).toBeTruthy();
    expect(screen.getByText(/not a formal validation/)).toBeTruthy();
    expect(screen.getByText("Reported, not judged")).toBeTruthy();
    const reportCall = calls.find((c) =>
      c.pathname.endsWith("calibration-report/")
    );
    expect(reportCall?.search.has("firmware")).toBe(false);
  });

  it("asks again for one firmware when it is picked, and says when there is too little data", async () => {
    const { calls } = stubNgoApi({
      ...routes(),
      [REPORT]: (req) => ({
        body:
          req.search.get("firmware") === "2.3.0" ? REPORT_THIN : REPORT_PASS,
      }),
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Passes the screening");

    fireEvent.change(screen.getByLabelText("Firmware"), {
      target: { value: "2.3.0" },
    });
    expect(await screen.findByText("Not enough data to judge")).toBeTruthy();
    expect(calls.some((c) => c.search.get("firmware") === "2.3.0")).toBe(true);
    // Not judged is said as such, never as a pass or a fail.
    expect(
      screen.getAllByText(/Not judged: needs at least 255 pairs from 85 women/)
        .length
    ).toBeGreaterThan(0);
    expect(screen.queryByText("Passes the screening")).toBeNull();
  });

  it("will not approve a study without a citation and a reason, then sends both", async () => {
    const { calls } = stubNgoApi({
      ...routes(),
      [APPROVE]: { status: 201, body: VALIDATION },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Firmware 2.4.1");

    fireEvent.click(screen.getByRole("button", { name: "Approve a firmware" }));
    const dialog = await screen.findByRole("dialog");
    const approve = () =>
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Approve this firmware" })
      );

    approve();
    expect(await within(dialog).findByRole("alert")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Firmware version"), {
      target: { value: " 2.5.0 " },
    });
    fireEvent.change(within(dialog).getByLabelText("Evidence"), {
      target: { value: "published_study" },
    });
    fireEvent.change(within(dialog).getByLabelText("Citation"), {
      target: { value: "too short" },
    });
    approve();
    expect(await within(dialog).findByText(/Give the citation/)).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    fireEvent.change(within(dialog).getByLabelText("Citation"), {
      target: { value: "Doe J. Wrist BP in pregnancy. J Hypertens 2025." },
    });
    approve();
    expect(
      await within(dialog).findByText(/Say why the study applies/)
    ).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText("Why it applies"), {
      target: { value: "Tested on this model, firmware 2.5.0, in pregnancy." },
    });
    fireEvent.click(within(dialog).getByLabelText("Blood pressure"));
    approve();

    await waitFor(() =>
      expect(screen.getByText(/Firmware approved/)).toBeTruthy()
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      firmware_version: "2.5.0",
      evidence_kind: "published_study",
      evidence_reference: "Doe J. Wrist BP in pregnancy. J Hypertens 2025.",
      vitals_covered: ["blood_pressure"],
      note: "Tested on this model, firmware 2.5.0, in pregnancy.",
    });
  });

  it("sends a calibration-report approval with no citation, and shows why the server refuses it", async () => {
    const { calls } = stubNgoApi({
      ...routes(),
      [APPROVE]: {
        status: 409,
        body: {
          detail: "The calibration report does not pass yet.",
          code: "evidence_not_passing",
        },
      },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Firmware 2.4.1");

    fireEvent.click(screen.getByRole("button", { name: "Approve a firmware" }));
    const dialog = await screen.findByRole("dialog");
    // The report is the default, and its rule is said before the button is pressed.
    expect(
      within(dialog).getByText(/at least 255 pairs from 85 women/)
    ).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Firmware version"), {
      target: { value: "2.4.1" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Approve this firmware" })
    );

    expect(
      await within(dialog).findByText(
        "The calibration report does not pass yet."
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      firmware_version: "2.4.1",
      evidence_kind: "calibration_report",
      vitals_covered: [],
    });
  });

  it("withdraws an approval only with a reason", async () => {
    const { calls } = stubNgoApi({
      ...routes(),
      [REVOKE]: { body: { ...VALIDATION, is_active: false } },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Firmware 2.4.1");

    fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Withdraw approval",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);

    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: " Vendor recalled this version. " },
    });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);

    expect(
      await screen.findByText("Approval of firmware 2.4.1 withdrawn.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Vendor recalled this version.",
    });
  });

  it("retires a model after confirming, sending only the active flag", async () => {
    const { calls } = stubNgoApi({
      ...routes(),
      [PATCH]: { body: { ...MODEL_APPROVED, is_active: false } },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Firmware 2.4.1");

    fireEvent.click(screen.getByRole("button", { name: "Retire" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/new readings become unverified/)
    ).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Retire" }));

    expect(
      await screen.findByText("Aurora Wearables MamaBand 2 retired.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      is_active: false,
    });
  });

  it("cannot approve a retired model", async () => {
    stubNgoApi({
      [ONE]: { body: { ...MODEL_RETIRED, id: "m1" } },
      [VALIDATIONS]: { body: page([]) },
      [REPORT]: { body: REPORT_THIN },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    expect(await screen.findByText("No evidence yet")).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Approve a firmware",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.getByRole("button", { name: "Bring back" })).toBeTruthy();
  });

  it("says why a model with bands cannot be removed and stays on the page", async () => {
    stubNgoApi({
      ...routes(),
      [DELETE]: {
        status: 409,
        body: {
          detail: "Bands are registered with this model. Retire it instead.",
        },
      },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("Firmware 2.4.1");

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    expect(
      await screen.findByText(
        "Bands are registered with this model. Retire it instead."
      )
    ).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("returns to the list after removing an unused model", async () => {
    stubNgoApi({
      [ONE]: { body: { ...MODEL_NEW, id: "m1" } },
      [VALIDATIONS]: { body: page([]) },
      [REPORT]: { body: REPORT_THIN },
      [DELETE]: { status: 204 },
    });
    renderWithClient(<DeviceModelDetail id="m1" />);
    await screen.findByText("No evidence yet");

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/platform/device-models")
    );
  });

  it("says when the model does not exist", async () => {
    stubNgoApi({ [ONE]: { status: 404, body: { detail: "Not found." } } });
    renderWithClient(<DeviceModelDetail id="m1" />);
    expect(await screen.findByText("Band model not found")).toBeTruthy();
  });
});
