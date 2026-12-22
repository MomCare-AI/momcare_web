import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  LOCATION,
  LOCKED_VISIT,
  SCHEDULE,
  SCHEDULE_NO_EDD,
  VISIT,
  WEIGHT,
  WEIGHT_MISSING,
} from "../testing/visits";
import { VisitsPanel } from "./VisitsPanel";

resetNgoTestState();

const LIST = "GET /api/pregnancies/pg1/visits/";
const CREATE = "POST /api/pregnancies/pg1/visits/";
const SCHED = "GET /api/pregnancies/pg1/anc-schedule/";
const WEIGHT_URL = "GET /api/pregnancies/pg1/weight-gain/";
const LOCS = "GET /api/locations/";
const PATCH = (id: string) => `PATCH /api/visits/${id}/`;

// Both fixture visits were made at 10:30 on the branch's clock; the date tells them apart.
const OPEN = /Visit on Tue 1 Dec, 10:30/;
const OLD = /Visit on Thu 1 Oct, 10:30/;

const base = {
  [LIST]: { body: page([VISIT, LOCKED_VISIT]) },
  [SCHED]: { body: SCHEDULE },
  [WEIGHT_URL]: { body: WEIGHT },
  [LOCS]: { body: page([LOCATION]) },
};

const panel = (over: Partial<Parameters<typeof VisitsPanel>[0]> = {}) =>
  renderWithClient(
    <VisitsPanel
      pregnancyId="pg1"
      locationName="Main Branch"
      hospitalZone="America/New_York"
      weeks={28}
      canRecord
      {...over}
    />
  );

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("the visits list", () => {
  it("lists every vital the visit took, not only blood pressure and heart rate (local e2e, 17 Dec)", async () => {
    const full = {
      ...VISIT,
      reading: {
        ...VISIT.reading!,
        body_temp_f: "98.6",
        spo2: "97.00",
        respiratory_rate: "18.00",
        blood_glucose: "95.00",
        glucose_context: "fasting",
      },
    };
    stubNgoApi({ ...base, [LIST]: { body: page([full]) } });
    panel();
    const row = await screen.findByRole("article", { name: OPEN });
    const text = row.textContent ?? "";
    expect(text).toContain("Temperature 98.6 °F");
    expect(text).toContain("Oxygen 97%");
    expect(text).toContain("Breathing rate 18");
    expect(text).toContain("Blood sugar 95 mg/dL (fasting)");
  });

  it("shows each visit on the branch's clock with what was measured and the prompts the server raised", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", { name: OPEN });
    expect(within(row).getByText(/Contact 5/)).toBeTruthy();
    expect(within(row).getByText(/28w 3d/)).toBeTruthy();
    expect(within(row).getByText(/Blood pressure 150\/95/)).toBeTruthy();
    expect(within(row).getByText(/Weight 68.5 kg/)).toBeTruthy();
    expect(within(row).getByText(/Baby's heart 170 bpm/)).toBeTruthy();
    expect(
      within(row).getByText(/Swelling: feet and ankles · Urine protein 2\+/)
    ).toBeTruthy();
    expect(
      within(row).getByText(/Fetal heart rate 170 bpm is outside 110-160/)
    ).toBeTruthy();
    expect(within(row).getByText(/assess for pre-eclampsia/)).toBeTruthy();
    expect(within(row).getByText(/Recorded by Dr Sana Malik/)).toBeTruthy();
    // The check-up item is named in words from her plan, with its answer.
    expect(
      await within(row).findByText(
        /Daily iron and folic acid: supply and use checked \(done\)/
      )
    ).toBeTruthy();
  });

  it("names a check-up item from its code when her plan does not name it", async () => {
    stubNgoApi({ ...base, [SCHED]: { status: 500, body: {} } });
    panel();
    const row = await screen.findByRole("article", { name: OPEN });
    expect(within(row).getByText(/ifa supplementation \(done\)/)).toBeTruthy();
  });

  it("reads the time on the hospital's clock when the branch is not in the list", async () => {
    stubNgoApi({ ...base, [LOCS]: { body: page([]) } });
    panel();
    // 05:30 UTC on 1 December is 00:30 in New York.
    expect(
      await screen.findByRole("article", { name: /Visit on Tue 1 Dec, 00:30/ })
    ).toBeTruthy();
  });

  it("offers a correction only on a visit still inside its 24 hours", async () => {
    stubNgoApi(base);
    panel();
    const open = await screen.findByRole("article", { name: OPEN });
    expect(within(open).getByRole("button", { name: "Correct" })).toBeTruthy();
    const old = await screen.findByRole("article", { name: OLD });
    expect(within(old).queryByRole("button", { name: "Correct" })).toBeNull();
    expect(within(old).getByText(/corrected by Dr Sana Malik/)).toBeTruthy();
  });

  it("gives someone who is not a clinician no way to record or correct", async () => {
    stubNgoApi(base);
    panel({ canRecord: false });
    await screen.findByRole("article", { name: OPEN });
    expect(screen.queryByRole("button", { name: "Record a visit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Correct" })).toBeNull();
  });

  it("offers no antenatal visit after the birth, and says where postnatal visits go (review batch 42)", async () => {
    stubNgoApi(base);
    panel({ postnatal: true });
    await screen.findByRole("article", { name: OPEN });
    expect(screen.queryByRole("button", { name: "Record a visit" })).toBeNull();
    expect(
      screen.getByText(/record postnatal visits on the Birth/)
    ).toBeTruthy();
  });

  it("says when the hospital has the antenatal visit form switched off", async () => {
    stubNgoApi({
      ...base,
      [LIST]: {
        status: 403,
        body: {
          detail: "This feature is not enabled.",
          code: "feature_disabled",
        },
      },
    });
    panel();
    expect(
      await screen.findByText(/Antenatal visits are switched off/)
    ).toBeTruthy();
  });

  it("asks only for antenatal visits, and pages", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [LIST]: (req) => ({
        body: {
          ...page([VISIT]),
          count: 30,
          total_pages: 2,
          page: Number(req.search.get("page") ?? 1),
        },
      }),
    });
    panel();
    await screen.findByRole("article", { name: OPEN });
    expect(
      calls.find((c) => c.pathname.endsWith("/visits/"))?.search.get("kind")
    ).toBe("anc");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(screen.getByText(/Page 2 of 2/)).toBeTruthy());
  });

  it("says plainly that there are none yet", async () => {
    stubNgoApi({ ...base, [LIST]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No visits yet")).toBeTruthy();
  });
});

describe("recording a visit", () => {
  const open = async () => {
    const stub = stubNgoApi({
      ...base,
      [CREATE]: { status: 201, body: VISIT },
    });
    panel();
    await screen.findByRole("article", { name: OPEN });
    fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
    await screen.findByText("Record an antenatal visit");
    return stub;
  };

  it("sends only what was filled in, with the vitals together and the time on the branch's clock", async () => {
    const { calls } = await open();
    type("When *", "2026-12-08T09:00");
    type("Blood pressure, top (mmHg)", "120");
    type("Blood pressure, bottom (mmHg)", "80");
    type("Weight (kg)", "66.5");
    type("Baby's movements", "felt");
    type("Urine protein", "negative");
    fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
    await screen.findByText(/Visit saved/);
    const post = calls.find((c) => c.method === "POST");
    // 09:00 in Karachi is 04:00 UTC.
    expect(post?.body).toEqual({
      visited_at: "2026-12-08T04:00:00.000Z",
      vitals: { systolic_bp: 120, diastolic_bp: 80 },
      weight_kg: 66.5,
      fetal_movements: "felt",
      urine_protein: "negative",
    });
  });

  it("sends the blood-sugar timing only when a blood sugar was typed", async () => {
    const { calls } = await open();
    type("Blood sugar (mg/dL)", "95");
    type("Blood sugar taken", "fasting");
    fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
    await screen.findByText(/Visit saved/);
    const post = calls.find((c) => c.method === "POST");
    expect((post?.body as { vitals: unknown }).vitals).toEqual({
      blood_glucose: 95,
      glucose_context: "fasting",
    });
  });

  it("reads the visits, the plan and the weight again once it is saved", async () => {
    const { calls } = await open();
    const reads = () =>
      calls.filter((c) => c.method === "GET").map((c) => c.pathname);
    const before = reads().length;
    fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
    await screen.findByText(/Visit saved/);
    await waitFor(() =>
      expect(reads().length).toBeGreaterThanOrEqual(before + 3)
    );
    const after = reads().slice(before);
    expect(after).toContain("/api/pregnancies/pg1/visits/");
    expect(after).toContain("/api/pregnancies/pg1/anc-schedule/");
    expect(after).toContain("/api/pregnancies/pg1/weight-gain/");
  });

  it("keeps the form open and says why when the server refuses", async () => {
    stubNgoApi({
      ...base,
      [CREATE]: {
        status: 409,
        body: {
          detail:
            "The birth is recorded: a visit after it is a postnatal visit (kind pnc).",
          code: "postnatal_phase",
          kind: [
            "The birth is recorded: a visit after it is a postnatal visit (kind pnc).",
          ],
        },
      },
    });
    panel();
    await screen.findByRole("article", { name: OPEN });
    fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
    await screen.findByText("Record an antenatal visit");
    fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
    expect((await screen.findAllByRole("alert"))[0].textContent).toMatch(
      /a visit after it is a postnatal visit/
    );
    expect(screen.getByText("Record an antenatal visit")).toBeTruthy();
  });

  it("shows her risk from the reading the visit made", async () => {
    stubNgoApi({
      ...base,
      [CREATE]: {
        status: 201,
        body: {
          ...VISIT,
          reading: {
            ...VISIT.reading,
            risk_changed: true,
            risk_level: "high",
            level_changed: true,
          },
        },
      },
    });
    panel();
    await screen.findByRole("article", { name: OPEN });
    fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
    await screen.findByText("Record an antenatal visit");
    fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
    const note = await screen.findByText(/Her risk from this reading/);
    expect(note.textContent).toMatch(/High/i);
  });

  describe("before anything is sent", () => {
    const refused = async (fill: () => void, message: RegExp) => {
      const { calls } = await open();
      fill();
      fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
      expect((await screen.findByRole("alert")).textContent).toMatch(message);
      expect(calls.some((c) => c.method === "POST")).toBe(false);
    };

    it("needs both blood-pressure numbers", () =>
      refused(
        () => type("Blood pressure, top (mmHg)", "120"),
        /both the top and the bottom/
      ));

    it("needs the bottom number below the top", () =>
      refused(() => {
        type("Blood pressure, top (mmHg)", "80");
        type("Blood pressure, bottom (mmHg)", "90");
      }, /bottom blood-pressure number must be lower/));

    it("refuses an impossible weight", () =>
      refused(
        () => type("Weight (kg)", "5"),
        /Weight must be between 30 and 200/
      ));

    it("refuses a heart rate typed together with 'not heard'", () =>
      refused(() => {
        type("Fetal heart rate (bpm)", "140");
        fireEvent.click(screen.getByLabelText("Fetal heart not heard"));
      }, /cannot also be 'not heard'/));

    it("refuses text where a number belongs", () =>
      refused(
        () => type("Heart rate (per min)", "abc"),
        /Heart rate must be a whole number/
      ));
  });

  describe("the position of the baby", () => {
    it("is asked from 36 weeks, and not before", async () => {
      stubNgoApi({ ...base, [CREATE]: { status: 201, body: VISIT } });
      panel({ weeks: 30 });
      await screen.findByRole("article", { name: OPEN });
      fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
      await screen.findByText("Record an antenatal visit");
      expect(screen.queryByLabelText("Baby's position")).toBeNull();
    });

    it("is asked at 36 weeks, and when there is no due date to count from", async () => {
      stubNgoApi({ ...base });
      const first = panel({ weeks: 36 });
      await screen.findByRole("article", { name: OPEN });
      fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
      await screen.findByText("Record an antenatal visit");
      expect(screen.getByLabelText("Baby's position")).toBeTruthy();
      first.unmount();
      panel({ weeks: null });
      await screen.findByRole("article", { name: OPEN });
      fireEvent.click(screen.getByRole("button", { name: "Record a visit" }));
      await screen.findByText("Record an antenatal visit");
      expect(screen.getByLabelText("Baby's position")).toBeTruthy();
    });
  });

  describe("the WHO check-up list", () => {
    it("asks what is expected at the next contact, and changes with the contact chosen", async () => {
      await open();
      // The next contact's items (every item here stands for what the plan expects).
      expect(
        screen.getByLabelText(
          "Daily iron and folic acid: supply and use checked"
        )
      ).toBeTruthy();
      type("Which check-up", "1");
      expect(
        screen.getByLabelText("Haemoglobin / full blood count for anaemia")
      ).toBeTruthy();
      expect(
        screen.queryByLabelText(
          "Daily iron and folic acid: supply and use checked"
        )
      ).toBeNull();
    });

    it("sends only the items that were answered", async () => {
      const { calls } = await open();
      type("Asked about tobacco use and second-hand smoke", "declined");
      fireEvent.click(screen.getByRole("button", { name: "Save the visit" }));
      await screen.findByText(/Visit saved/);
      expect(
        (calls.find((c) => c.method === "POST")?.body as { checklist: unknown })
          .checklist
      ).toEqual({
        tobacco_enquiry: "declined",
      });
    });
  });
});

describe("correcting a visit", () => {
  const correct = async (reply: object = VISIT) => {
    const stub = stubNgoApi({ ...base, [PATCH("v1")]: { body: reply } });
    panel();
    const row = await screen.findByRole("article", { name: OPEN });
    fireEvent.click(within(row).getByRole("button", { name: "Correct" }));
    await screen.findByText("Correct this visit");
    return stub;
  };

  it("fills the form from the saved visit and leaves out the time and the vitals", async () => {
    await correct();
    expect(
      (screen.getByLabelText("Weight (kg)") as HTMLInputElement).value
    ).toBe("68.5");
    expect((screen.getByLabelText("Notes") as HTMLTextAreaElement).value).toBe(
      "Feeling well."
    );
    expect(screen.queryByLabelText("When *")).toBeNull();
    expect(screen.queryByLabelText("Blood pressure, top (mmHg)")).toBeNull();
    expect(
      screen.getByText(/a wrong reading is fixed by a new reading/)
    ).toBeTruthy();
  });

  it("sends only what was changed", async () => {
    const { calls } = await correct();
    type("Weight (kg)", "67.0");
    fireEvent.click(
      screen.getByRole("button", { name: "Save the correction" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      weight_kg: 67,
    });
  });

  it("sends nothing when nothing was changed", async () => {
    const { calls } = await correct();
    fireEvent.click(
      screen.getByRole("button", { name: "Save the correction" })
    );
    await waitFor(() =>
      expect(screen.queryByText("Correct this visit")).toBeNull()
    );
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });

  it("can take a wrong measurement away", async () => {
    const { calls } = await correct();
    type("Weight (kg)", "");
    fireEvent.click(
      screen.getByRole("button", { name: "Save the correction" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      weight_kg: null,
    });
  });

  it("says so when the 24 hours ran out while the form was open", async () => {
    stubNgoApi({
      ...base,
      [PATCH("v1")]: {
        status: 409,
        body: {
          detail:
            "A visit can be corrected for 24 hours after it was recorded; this one is now read-only.",
          code: "visit_locked",
        },
      },
    });
    panel();
    const row = await screen.findByRole("article", { name: OPEN });
    fireEvent.click(within(row).getByRole("button", { name: "Correct" }));
    await screen.findByText("Correct this visit");
    type("Notes", "Changed my mind");
    fireEvent.click(
      screen.getByRole("button", { name: "Save the correction" })
    );
    expect((await screen.findAllByRole("alert"))[0].textContent).toMatch(
      /now read-only/
    );
  });
});

describe("the check-up plan", () => {
  it("shows each contact's state, window and next step", async () => {
    stubNgoApi(base);
    panel();
    expect(await screen.findByText(/Next: contact 4/)).toBeTruthy();
    const c3 = screen.getByRole("article", { name: "Contact 3" });
    expect(within(c3).getByText("Overdue")).toBeTruthy();
    const c1 = screen.getByRole("article", { name: "Contact 1" });
    expect(within(c1).getByText("Done")).toBeTruthy();
    expect(within(c1).getByText(/Haemoglobin.*: done/)).toBeTruthy();
    expect(
      within(c1).getByText(/blood pressure taken, weight not taken/)
    ).toBeTruthy();
    expect(
      within(screen.getByRole("article", { name: "Contact 2" })).getByText(
        "Missed"
      )
    ).toBeTruthy();
  });

  it("says when no contact is waiting", async () => {
    stubNgoApi({
      ...base,
      [SCHED]: { body: { ...SCHEDULE, next_contact: null } },
    });
    panel();
    expect(await screen.findByText("No contact is waiting.")).toBeTruthy();
    expect(screen.queryByText(/Next: contact/)).toBeNull();
  });

  it("does not pretend to date the contacts without a due date", async () => {
    stubNgoApi({ ...base, [SCHED]: { body: SCHEDULE_NO_EDD } });
    panel();
    expect(await screen.findByText(/no due date yet/)).toBeTruthy();
    expect(screen.queryByText(/Next: contact/)).toBeNull();
    expect(
      within(screen.getByRole("article", { name: "Contact 3" })).getByText(
        "No due date to work from"
      )
    ).toBeTruthy();
  });

  it("states that the windows are our own rule and not reviewed", async () => {
    stubNgoApi(base);
    panel();
    await screen.findByText(/Next: contact 4/);
    expect(
      screen.getByText(
        /MomCare's own rule and have not been reviewed by an obstetrician/
      )
    ).toBeTruthy();
  });
});

describe("weight gain", () => {
  it("shows each weight against its expected range, and a chart once there are two to compare", async () => {
    stubNgoApi(base);
    panel();
    const table = await screen.findByRole("table", {
      name: "Weight at each visit",
    });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(within(rows[0]).getByText("Within the expected range")).toBeTruthy();
    expect(within(rows[1]).getByText("Above the expected range")).toBeTruthy();
    expect(within(rows[1]).getByText("7 to 9.5 kg")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /Weight gained so far/ })
    ).toBeTruthy();
    expect(screen.getByText(/does not change her risk score/)).toBeTruthy();
  });

  it("draws no line from a single weight, but still lists it", async () => {
    stubNgoApi({
      ...base,
      [WEIGHT_URL]: {
        body: {
          ...WEIGHT,
          points: [WEIGHT.points[0]],
          latest_status: "within",
        },
      },
    });
    panel();
    const table = await screen.findByRole("table", {
      name: "Weight at each visit",
    });
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(
      screen.queryByRole("img", { name: /Weight gained so far/ })
    ).toBeNull();
  });

  it("says what is missing instead of drawing a range it cannot work out", async () => {
    stubNgoApi({ ...base, [WEIGHT_URL]: { body: WEIGHT_MISSING } });
    panel();
    expect(
      await screen.findByText(
        /until the record has her height and her weight before pregnancy/
      )
    ).toBeTruthy();
    expect(
      screen.queryByRole("img", { name: /Weight gained so far/ })
    ).toBeNull();
    expect(screen.getByText("Cannot be compared yet")).toBeTruthy();
    expect(screen.queryByText("0 kg")).toBeNull();
  });
});
