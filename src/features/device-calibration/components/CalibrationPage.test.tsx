import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  BAND_1,
  BAND_2,
  BAND_STOCK,
  MATCHED,
  PULSE_ONLY,
  REPORT,
  VOIDED,
  WAITING,
  ZONE,
} from "../testing/calibration";
import { STANDARD_NOTE } from "../words";
import { CalibrationPage } from "./CalibrationPage";

resetNgoTestState();

const BASE = "/api/device-calibration-checks/";
const base = {
  [`GET ${BASE}`]: { body: page([MATCHED, WAITING]) },
  "GET /api/devices/": { body: page([BAND_1, BAND_2, BAND_STOCK]) },
  [`GET ${BASE}report/`]: { body: REPORT },
};

const view = (canWork = true) =>
  renderWithClient(<CalibrationPage zone={ZONE} canWork={canWork} />);
const dialog = () => within(screen.getByRole("dialog"));
const posts = (calls: { method: string; pathname: string; body: unknown }[]) =>
  calls.filter((c) => c.method === "POST");
const row = (name: string) => screen.findByRole("article", { name });
/** What a check says under one of its headings (Cuff, Band, Difference). */
const value = (check: HTMLElement, heading: string) =>
  Array.from(
    within(check).getByText(heading).parentElement!.querySelectorAll("dd")
  )
    .map((dd) => dd.textContent)
    .join(" | ");

describe("the checks", () => {
  it("shows each check with the band, the wearer, the cuff, the band's own values, the difference and the gap", async () => {
    stubNgoApi(base);
    view();
    const r = await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(within(r).getByText("BAND-001 · Amna Bibi")).toBeTruthy();
    expect(within(r).getByText("Matched")).toBeTruthy();
    expect(
      within(r).getByText("Mon 7 Dec, 13:00 · Acme Band A1 · firmware 2.4.1")
    ).toBeTruthy();
    expect(value(r, "Cuff")).toBe(
      "128/82 mmHg, pulse 78 | Omron M7 · Automated upper-arm cuff"
    );
    expect(value(r, "Band")).toBe(
      "130/80.5 mmHg, pulse 76 | band measured 45 seconds after the cuff"
    );
    expect(value(r, "Difference")).toBe(
      "+2 / -1.5 mmHg, pulse -2 | Band minus cuff"
    );
    expect(within(r).getByText("Notes: Seated, left arm.")).toBeTruthy();
    expect(within(r).getByText("Recorded by Dr Sana Malik")).toBeTruthy();
  });

  it("says a check is waiting for the band's readings, and shows no band values for it", async () => {
    stubNgoApi(base);
    view();
    const r = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    expect(within(r).getByText("Waiting for the band's readings")).toBeTruthy();
    expect(
      within(r).getByText(/has not uploaded readings for this time yet/)
    ).toBeTruthy();
    expect(within(r).queryByText("Band")).toBeNull();
    expect(within(r).queryByText("Difference")).toBeNull();
    expect(value(r, "Cuff")).toBe(
      "128/82 mmHg | Omron M7 · Auscultation (manual cuff and stethoscope)"
    );
    expect(within(r).getByText(/Model not named/)).toBeTruthy();
  });

  it("says a matched window with nothing to compare has nothing to compare", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        body: page([
          {
            ...MATCHED,
            band_systolic: null,
            band_diastolic: null,
            band_heart_rate: null,
            diff_systolic: null,
            diff_diastolic: null,
            diff_heart_rate: null,
          },
        ]),
      },
    });
    view();
    const r = await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(
      within(r).getByText(
        "The band's window had no blood pressure or pulse to compare."
      )
    ).toBeTruthy();
  });

  it("shows a pulse-only check without inventing a pressure", async () => {
    stubNgoApi({ ...base, [`GET ${BASE}`]: { body: page([PULSE_ONLY]) } });
    view();
    const r = await row("Check on Sat 5 Dec, 13:00 for BAND-001");
    expect(value(r, "Cuff")).toBe(
      "pulse 78 | Omron M7 · Automated upper-arm cuff"
    );
    expect(value(r, "Band")).toBe("pulse 76");
    expect(value(r, "Difference")).toBe("pulse -2 | Band minus cuff");
  });

  it("leaves a voided check on the list, marked, with its reason and no actions", async () => {
    stubNgoApi({ ...base, [`GET ${BASE}`]: { body: page([VOIDED]) } });
    view();
    const r = await row("Check on Sun 6 Dec, 13:00 for BAND-001");
    expect(within(r).getByText("Voided")).toBeTruthy();
    expect(within(r).queryByText("Matched")).toBeNull();
    expect(
      within(r).getByText("Voided Sun 6 Dec, 14:00: Cuff was on the wrong arm.")
    ).toBeTruthy();
    expect(within(r).queryByRole("button")).toBeNull();
  });

  it("hides voided checks unless asked, and asks the server for them when asked", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(
      calls.find((c) => c.pathname === BASE)?.search.get("include_voided")
    ).toBeNull();
    fireEvent.click(screen.getByLabelText("Include voided checks"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === BASE && c.search.get("include_voided") === "true"
        )
      ).toBe(true)
    );
  });

  it("filters by whether the band's readings were found", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect((screen.getByLabelText("Show") as HTMLSelectElement).value).toBe("");
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "no_window" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === BASE && c.search.get("match_status") === "no_window"
        )
      ).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname === BASE)?.search.get("match_status")
    ).toBeNull();
  });

  it("says plainly when there are none, and why a list could not be read", async () => {
    stubNgoApi({ ...base, [`GET ${BASE}`]: { body: page([]) } });
    const first = view();
    expect(await screen.findByText("No checks")).toBeTruthy();
    first.unmount();
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        status: 403,
        body: { detail: "Clinicians and hospital administrators only." },
      },
    });
    view();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Clinicians and hospital administrators only."
    );
  });

  it("colours the badge by whether the band's readings were found", async () => {
    stubNgoApi(base);
    view();
    const matched = await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(within(matched).getByText("Matched").className).toContain(
      "mc-badge-stable"
    );
    const waiting = screen.getByRole("article", {
      name: "Check on Mon 7 Dec, 11:00 for BAND-002",
    });
    expect(
      within(waiting).getByText("Waiting for the band's readings").className
    ).toContain("mc-badge-medium");
    expect(
      within(waiting).getByText("Waiting for the band's readings").className
    ).not.toContain("mc-badge-stable");
  });

  it("names no firmware that was not reported, and says nothing about an empty window for a check still waiting", async () => {
    stubNgoApi(base);
    view();
    const r = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    expect(
      within(r).getByText("Mon 7 Dec, 11:00 · Model not named")
    ).toBeTruthy();
    expect(within(r).queryByText(/firmware/)).toBeNull();
    // That note is for a window that was found and was empty; a waiting check has no window at all.
    expect(
      within(r).queryByText(/had no blood pressure or pulse to compare/)
    ).toBeNull();
  });

  it("does not say a voided check is waiting for the band, whatever its match", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        body: page([
          {
            ...WAITING,
            is_voided: true,
            voided_at: "2026-12-07T09:00:00Z",
            void_reason: "Wrong band.",
          },
        ]),
      },
    });
    view();
    const r = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    expect(within(r).getByText("Voided")).toBeTruthy();
    expect(
      within(r).queryByText(/has not uploaded readings for this time yet/)
    ).toBeNull();
    expect(within(r).queryByRole("button")).toBeNull();
  });

  it("says who recorded a check, and says so when that person is gone", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: { body: page([{ ...MATCHED, recorded_by_name: "" }]) },
    });
    view();
    const r = await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(
      within(r).getByText("Recorded by someone no longer at this hospital")
    ).toBeTruthy();
    expect(within(r).queryByText("Recorded by")).toBeNull();
  });

  it("writes every time on the hospital's clock, not the viewer's", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        body: page([
          MATCHED,
          { ...VOIDED, id: "c9", device_serial: "BAND-009" },
        ]),
      },
    });
    // 08:00 UTC is 03:00 in New York and 13:00 in Karachi.
    renderWithClient(<CalibrationPage zone="America/New_York" canWork />);
    const r = await screen.findByRole("article", {
      name: "Check on Mon 7 Dec, 03:00 for BAND-001",
    });
    expect(
      within(r).getByText("Mon 7 Dec, 03:00 · Acme Band A1 · firmware 2.4.1")
    ).toBeTruthy();
    const voided = screen.getByRole("article", {
      name: "Check on Sun 6 Dec, 03:00 for BAND-009",
    });
    // 09:00 UTC is 04:00 in New York.
    expect(
      within(voided).getByText(
        "Voided Sun 6 Dec, 04:00: Cuff was on the wrong arm."
      )
    ).toBeTruthy();
  });

  it("goes back to the first page when the filter or the voided toggle changes", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        body: { ...page([MATCHED]), count: 2, total_pages: 2 },
      },
    });
    view();
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    const last = () =>
      calls.filter((c) => c.method === "GET" && c.pathname === BASE).at(-1);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(last()?.search.get("page")).toBe("2"));
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "no_window" },
    });
    await waitFor(() =>
      expect(last()?.search.get("match_status")).toBe("no_window")
    );
    expect(last()?.search.get("page")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(last()?.search.get("page")).toBe("2"));
    fireEvent.click(screen.getByLabelText("Include voided checks"));
    await waitFor(() =>
      expect(last()?.search.get("include_voided")).toBe("true")
    );
    expect(last()?.search.get("page")).toBeNull();
  });

  it("pages through them", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}`]: (c) => ({
        body:
          c.search.get("page") === "2"
            ? { ...page([WAITING]), page: 2, count: 2, total_pages: 2 }
            : { ...page([MATCHED]), count: 2, total_pages: 2 },
      }),
    });
    view();
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await row("Check on Mon 7 Dec, 11:00 for BAND-002")).toBeTruthy();
    expect(
      calls.filter((c) => c.pathname === BASE).map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });

  it("offers a clinician to record, look again and void, and the hospital admin none of them", async () => {
    stubNgoApi(base);
    const first = view(true);
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(screen.getByRole("button", { name: "Record a check" })).toBeTruthy();
    const waiting = screen.getByRole("article", {
      name: "Check on Mon 7 Dec, 11:00 for BAND-002",
    });
    expect(
      within(waiting).getByRole("button", { name: "Look again" })
    ).toBeTruthy();
    expect(within(waiting).getByRole("button", { name: "Void" })).toBeTruthy();
    // A matched check cannot be looked for again, only voided.
    const matched = screen.getByRole("article", {
      name: "Check on Mon 7 Dec, 13:00 for BAND-001",
    });
    expect(
      within(matched).queryByRole("button", { name: "Look again" })
    ).toBeNull();
    expect(within(matched).getByRole("button", { name: "Void" })).toBeTruthy();
    first.unmount();
    view(false);
    await row("Check on Mon 7 Dec, 13:00 for BAND-001");
    expect(screen.queryByRole("button", { name: "Record a check" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Look again" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Void" })).toBeNull();
  });
});

describe("looking again", () => {
  it("asks the server to look for the window again, and refreshes the list", async () => {
    let matched = false;
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}`]: () => ({
        body: page([
          matched
            ? {
                ...WAITING,
                match_status: "matched",
                band_systolic: "126.00",
                band_diastolic: "80.00",
                band_heart_rate: "74.00",
                diff_systolic: "-2.00",
                diff_diastolic: "-2.00",
                diff_heart_rate: "0.00",
                bp_gap_seconds: -30,
              }
            : WAITING,
        ]),
      }),
      [`POST ${BASE}c2/match/`]: () => {
        matched = true;
        return { body: { ...WAITING, match_status: "matched" } };
      },
    });
    view();
    const r = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    fireEvent.click(within(r).getByRole("button", { name: "Look again" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${BASE}c2/match/`);
    expect(posts(calls)[0].body).toEqual({});
    const after = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    await waitFor(() =>
      expect(within(after).getByText("Matched")).toBeTruthy()
    );
    expect(
      within(after).getByText(/band measured 30 seconds before the cuff/)
    ).toBeTruthy();
  });

  it("holds the button while it looks", async () => {
    stubNgoApi(base);
    view();
    const r = await row("Check on Mon 7 Dec, 11:00 for BAND-002");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(within(r).getByRole("button", { name: "Look again" }));
    const looking = await within(r).findByRole("button", { name: "Looking…" });
    expect((looking as HTMLButtonElement).disabled).toBe(true);
  });

  it("says why it could not look again", async () => {
    stubNgoApi({
      ...base,
      [`POST ${BASE}c2/match/`]: {
        status: 409,
        body: { detail: "This check was voided.", code: "voided" },
      },
    });
    view();
    fireEvent.click(
      within(await row("Check on Mon 7 Dec, 11:00 for BAND-002")).getByRole(
        "button",
        { name: "Look again" }
      )
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "This check was voided."
    );
  });
});

describe("voiding", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${BASE}c1/void/`]: { body: { ...MATCHED, is_voided: true } },
      ...over,
    });
    view();
    fireEvent.click(
      within(await row("Check on Mon 7 Dec, 13:00 for BAND-001")).getByRole(
        "button",
        { name: "Void" }
      )
    );
    await dialog().findByLabelText(/Why it is wrong/);
    return stub;
  };

  it("needs a reason, and sends nothing without one", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Void the check" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Say why in at least 5 characters. The reason is kept."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("sends the reason, trimmed, then says it no longer counts", async () => {
    const { calls } = await open();
    fireEvent.change(dialog().getByLabelText(/Why it is wrong/), {
      target: { value: "  Cuff was on the wrong arm.  " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Void the check" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${BASE}c1/void/`);
    expect(posts(calls)[0].body).toEqual({
      reason: "Cuff was on the wrong arm.",
    });
    expect(
      await screen.findByText(
        "The check was voided. It no longer counts in any report."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("holds the button while the void is on its way", async () => {
    await open();
    fireEvent.change(dialog().getByLabelText(/Why it is wrong/), {
      target: { value: "Wrong arm." },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Void the check" }));
    const voiding = await dialog().findByRole("button", { name: "Voiding…" });
    expect((voiding as HTMLButtonElement).disabled).toBe(true);
  });

  it("says why it was refused and keeps the dialog open", async () => {
    await open({
      [`POST ${BASE}c1/void/`]: {
        status: 409,
        body: {
          detail: "This check is already voided.",
          code: "already_voided",
        },
      },
    });
    fireEvent.change(dialog().getByLabelText(/Why it is wrong/), {
      target: { value: "Wrong arm." },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Void the check" }));
    expect((await dialog().findByRole("alert")).textContent).toContain(
      "already voided"
    );
  });

  it("can be given up without sending anything", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Keep it" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls)).toHaveLength(0);
  });
});

describe("recording a check", () => {
  const open = async (over: Record<string, unknown> = {}, bandsLoad = true) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 201, body: MATCHED },
      ...over,
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a check" })
    );
    await dialog().findByLabelText(/^Band/);
    // The band list arrives after the dialog opens; choosing before it does would choose nothing.
    if (bandsLoad)
      await dialog().findByRole("option", { name: "BAND-001 · Amna Bibi" });
    return stub;
  };
  const fill = () => {
    fireEvent.change(dialog().getByLabelText(/^Band/), {
      target: { value: "d1" },
    });
    fireEvent.change(dialog().getByLabelText(/Which cuff/), {
      target: { value: "Omron M7" },
    });
    fireEvent.change(dialog().getByLabelText(/Systolic/), {
      target: { value: "128" },
    });
    fireEvent.change(dialog().getByLabelText(/Diastolic/), {
      target: { value: "82" },
    });
    fireEvent.change(dialog().getByLabelText(/Pulse/), {
      target: { value: "78" },
    });
  };
  const send = () =>
    fireEvent.click(dialog().getByRole("button", { name: "Save the check" }));

  it("offers only bands that are on a patient, with who wears them", async () => {
    await open();
    const options = within(
      dialog().getByLabelText(/^Band/) as HTMLSelectElement
    )
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual([
      "Choose a band on a patient",
      "BAND-001 · Amna Bibi",
      "BAND-002 · Sana Parveen",
    ]);
  });

  it("starts at the present moment on the hospital's clock, with an automated cuff", async () => {
    await open();
    const at = (
      dialog().getByLabelText(/When the cuff measured her/) as HTMLInputElement
    ).value;
    expect(at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(
      (dialog().getByLabelText("How it was measured") as HTMLSelectElement)
        .value
    ).toBe("automated_cuff");
  });

  it("states what it is not: a screening, not a validation", async () => {
    await open();
    expect(dialog().getByText(/not a validation of the band/)).toBeTruthy();
  });

  it("sends the whole check, and says it was matched", async () => {
    const { calls } = await open();
    fill();
    fireEvent.change(dialog().getByLabelText(/When the cuff measured her/), {
      target: { value: "2026-12-07T13:00" },
    });
    fireEvent.change(dialog().getByLabelText("How it was measured"), {
      target: { value: "auscultation" },
    });
    fireEvent.change(dialog().getByLabelText("Notes"), {
      target: { value: "  Seated.  " },
    });
    send();
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({
      device: "d1",
      measured_at: "2026-12-07T08:00:00.000Z",
      reference_method: "auscultation",
      reference_device: "Omron M7",
      reference_systolic: 128,
      reference_diastolic: 82,
      reference_heart_rate: 78,
      notes: "Seated.",
    });
    expect(
      await screen.findByText(
        "The check was saved and matched to the band's readings."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says when the band has no readings for that time yet, and what to do", async () => {
    await open({ [`POST ${BASE}`]: { status: 201, body: WAITING } });
    fill();
    send();
    expect(
      await screen.findByText(
        /The band has no readings for that time yet; use Look again once it has synced\./
      )
    ).toBeTruthy();
  });

  it("refuses a half pair of pressures before anything is sent", async () => {
    const { calls } = await open();
    fill();
    fireEvent.change(dialog().getByLabelText(/Diastolic/), {
      target: { value: "" },
    });
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give the systolic and the diastolic pressure together: one cuff reading."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("refuses without a band", async () => {
    const { calls } = await open();
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Choose the band."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("keeps only digits in the readings as they are typed", async () => {
    await open();
    const sys = dialog().getByLabelText(/Systolic/) as HTMLInputElement;
    fireEvent.change(sys, { target: { value: "12a8" } });
    expect(sys.value).toBe("128");
  });

  it("keeps only digits in the diastolic pressure and the pulse too", async () => {
    await open();
    const dia = dialog().getByLabelText(/Diastolic/) as HTMLInputElement;
    const pulse = dialog().getByLabelText(/Pulse/) as HTMLInputElement;
    fireEvent.change(dia, { target: { value: "8x2" } });
    fireEvent.change(pulse, { target: { value: "7a8" } });
    expect(dia.value).toBe("82");
    expect(pulse.value).toBe("78");
  });

  it("starts at the present moment on the hospital's clock, whatever the viewer's own", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-07T08:00:00Z"));
    try {
      stubNgoApi(base);
      // Fourteen hours ahead of UTC, so no machine's own zone is mistaken for it.
      renderWithClient(<CalibrationPage zone="Pacific/Kiritimati" canWork />);
      fireEvent.click(
        await screen.findByRole("button", { name: "Record a check" })
      );
      await dialog().findByLabelText(/^Band/);
      expect(
        (
          dialog().getByLabelText(
            /When the cuff measured her/
          ) as HTMLInputElement
        ).value
      ).toBe("2026-12-07T22:00");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the server's sentence when it refuses, and keeps the form", async () => {
    await open({
      [`POST ${BASE}`]: {
        status: 400,
        body: {
          detail:
            "This band has no window at that time and is not on a patient of your hospital.",
          code: "no_wearer",
        },
      },
    });
    fill();
    send();
    expect((await dialog().findByRole("alert")).textContent).toContain(
      "not on a patient of your hospital"
    );
    expect(
      (dialog().getByLabelText(/Which cuff/) as HTMLInputElement).value
    ).toBe("Omron M7");
  });

  it("says when no band is on a patient, so there is nothing to check", async () => {
    await open({ "GET /api/devices/": { body: page([BAND_STOCK]) } }, false);
    expect(
      await dialog().findByText(
        "No band is on a patient now, so there is nothing to check."
      )
    ).toBeTruthy();
  });

  it("holds the button while the check is on its way", async () => {
    await open();
    fill();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    send();
    const sending = await dialog().findByRole("button", { name: "Saving…" });
    expect((sending as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("the agreement report", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({ ...base, ...over });
    view();
    fireEvent.click(
      screen.getByRole("tab", { name: "Agreement with the cuff" })
    );
    await screen.findByText("Not enough data to judge");
    return stub;
  };

  it("gives the counts, the standard and the server's own statement, and never says the band is validated", async () => {
    await open();
    expect(
      screen.getByText(
        /A screening of how this hospital's bands agree with its cuffs/
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /14 checks \(12 matched, 2 not yet matched, 1 voided\)\. 11 blood pressure pairs from 9 women; 12 pulse pairs\./
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Time between band and cuff: median 40 s, longest 120 s\./
      )
    ).toBeTruthy();
    expect(screen.queryByText(/validated$/i)).toBeNull();
  });

  it("shows each measure with its average difference, spread and why criterion 1 was not judged", async () => {
    await open();
    expect(
      screen.getAllByText("Not judged: Only 11 pairs of the 255 needed.")
    ).toHaveLength(2);
    expect(screen.getByText("Reported, not judged")).toBeTruthy();
    expect(screen.getAllByText("1.2 mmHg").length).toBeGreaterThan(0);
  });

  it("draws each measure's average difference and range in words too", async () => {
    await open();
    expect(
      screen.getByRole("img", {
        name: "Systolic: average difference +1.2 mmHg, 95% of differences between -6.8 and 9.2",
      })
    ).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /^Pulse: average difference \+0\.3/ })
    ).toBeTruthy();
  });

  it("says the screening is not a validation, in the report as well", async () => {
    await open();
    expect(screen.getByText(STANDARD_NOTE)).toBeTruthy();
  });

  it("says nothing about the time between band and cuff when there was none to measure", async () => {
    await open({
      [`GET ${BASE}report/`]: {
        body: { ...REPORT, bp_gap_seconds: { median: null, max: null } },
      },
    });
    expect(screen.queryByText(/Time between band and cuff/)).toBeNull();
  });

  it("asks for all of it at first, and sends the firmware only when one is typed", async () => {
    const { calls } = await open();
    expect(
      calls.find((c) => c.pathname === `${BASE}report/`)?.search.has("firmware")
    ).toBe(false);
    fireEvent.change(screen.getByLabelText("Firmware version"), {
      target: { value: "  2.4.1  " },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === `${BASE}report/` &&
            c.search.get("firmware") === "2.4.1"
        )
      ).toBe(true)
    );
  });

  it("narrows to one band", async () => {
    const { calls } = await open();
    fireEvent.change(screen.getByLabelText("Band"), {
      target: { value: "d2" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === `${BASE}report/` && c.search.get("device") === "d2"
        )
      ).toBe(true)
    );
  });

  it("says why the report could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}report/`]: {
        status: 400,
        body: { device: "Must be an id." },
      },
    });
    view();
    fireEvent.click(
      screen.getByRole("tab", { name: "Agreement with the cuff" })
    );
    expect((await screen.findByRole("alert")).textContent).toBeTruthy();
  });

  it("names a pass and a fail in plain words", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}report/`]: { body: { ...REPORT, screening_result: "pass" } },
    });
    const first = view();
    fireEvent.click(
      screen.getByRole("tab", { name: "Agreement with the cuff" })
    );
    expect(await screen.findByText("Passes the screening")).toBeTruthy();
    first.unmount();
    stubNgoApi({
      ...base,
      [`GET ${BASE}report/`]: { body: { ...REPORT, screening_result: "fail" } },
    });
    view();
    fireEvent.click(
      screen.getByRole("tab", { name: "Agreement with the cuff" })
    );
    expect(await screen.findByText("Does not pass")).toBeTruthy();
  });
});
