import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  BABY,
  BIRTH,
  BIRTH_LOCKED,
  BIRTH_TWINS,
  DISCHARGED,
  LOCATION,
  PNC_VISIT,
  PNC_VISIT_LOCKED,
  SCHEDULE,
  SIGNS,
  STILLBORN,
} from "../testing/postnatal";
import { PostnatalPanel } from "./PostnatalPanel";

resetNgoTestState();

const BIRTH_URL = "/api/pregnancies/pg1/birth-record/";
const NO_BIRTH = {
  status: 404,
  body: {
    detail: "No birth has been recorded for this pregnancy.",
    code: "no_birth_record",
  },
};
const ACTIVE = { status: "active" };

const base = {
  [`GET ${BIRTH_URL}`]: { body: BIRTH },
  "GET /api/pregnancies/pg1/pnc-schedule/": { body: SCHEDULE },
  "GET /api/pregnancies/pg1/visits/": {
    body: page([PNC_VISIT, PNC_VISIT_LOCKED]),
  },
  "GET /api/meta/danger-signs/": { body: SIGNS },
  "GET /api/locations/": { body: page([LOCATION]) },
};

const panel = (over: Partial<Parameters<typeof PostnatalPanel>[0]> = {}) =>
  renderWithClient(
    <PostnatalPanel
      pregnancyId="pg1"
      episode={ACTIVE}
      locationName="Main Branch"
      hospitalZone="America/New_York"
      canRecord
      {...over}
    />
  );

const dialog = () => within(screen.getByRole("dialog"));
const typeIn = (label: string | RegExp, value: string) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) =>
  fireEvent.click(dialog().getByRole("button", { name }));
const alertText = async () => (await screen.findByRole("alert")).textContent;
/** The words of each item of a named list, as she would read them. */
const items = (scope: HTMLElement, name: string) =>
  Array.from(
    within(scope).getByRole("list", { name }).querySelectorAll(":scope > li"),
    (li) => li.textContent?.replace(/\s+/g, " ").trim()
  );
const posted = (calls: { method: string; body: unknown }[], method: string) =>
  calls.find((c) => c.method === method)?.body;

describe("the birth", () => {
  it("shows when, where, how and who attended, on the branch's clock, with the gestation at birth", async () => {
    stubNgoApi(base);
    panel();
    expect(await screen.findByText("Born Sat 5 Dec, 10:30")).toBeTruthy();
    const card = screen.getByRole("region", { name: "The birth" });
    expect(items(card, "The birth in figures")).toEqual([
      "Gestation at birth36w 2d",
      "After the birthDay 3",
      "Estimated blood loss650 ml",
    ]);
    expect(items(card, "Where and how")).toEqual([
      "Where: This hospital",
      "How: Caesarean section, emergency",
      "Attended by: Doctor",
      "Complications: Postpartum haemorrhage; Placental abruption",
    ]);
    expect(screen.getByText("Went to theatre at once.")).toBeTruthy();
  });

  it("says a blood loss of 500 ml or more is a prompt to look and not a diagnosis", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText(
        /Estimated blood loss of 500 ml or more: the WHO line for postpartum haemorrhage\. This is a prompt to look, not a diagnosis\./
      )
    ).toBeTruthy();
  });

  it("shows the baby: outcome, preterm, weight band, Apgar, resuscitation, first feed and birth doses", async () => {
    stubNgoApi(base);
    panel();
    const baby = await screen.findByRole("article", { name: "Baby" });
    expect(within(baby).getByText("Live birth")).toBeTruthy();
    expect(within(baby).getByText("Preterm")).toBeTruthy();
    expect(items(baby, "At birth")).toEqual([
      "Sex Girl",
      "Weight 2300 g Low birth weight (under 2500 g)",
      "Apgar 7 at 1 min, 9 at 5 min",
      "Resuscitation No",
      "Breastfed within the first hour Yes",
    ]);
    expect(items(baby, "Birth doses")).toEqual([
      "BCG given",
      "Oral polio vaccine given",
      "Hepatitis B not given",
      "Vitamin K not known",
    ]);
    expect(within(baby).getByText("Cried at once.")).toBeTruthy();
  });

  it("does not call a baby preterm or underweight unless the server did", async () => {
    const term = {
      ...BABY,
      preterm: false,
      birth_weight_g: 3200,
      birth_weight_category: "normal" as const,
    };
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: { body: { ...BIRTH, newborns: [term] } },
    });
    panel();
    const baby = await screen.findByRole("article", { name: "Baby" });
    expect(within(baby).queryByText("Preterm")).toBeNull();
    expect(items(baby, "At birth").slice(0, 2)).toEqual([
      "Sex Girl",
      "Weight 3200 g",
    ]);
  });

  it("shows who corrected the record, and when", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: {
        body: {
          ...BIRTH,
          updated_by: { id: "u2", name: "Dr Hira Khan" },
          updated_at: "2026-12-06T04:00:00Z",
        },
      },
    });
    panel();
    expect(
      await screen.findByText(/corrected by Dr Hira Khan Sun 6 Dec, 09:00/)
    ).toBeTruthy();
  });

  it("asks for the newborn danger signs only", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByText(/Born Sat 5 Dec/);
    expect(
      calls
        .find((c) => c.pathname === "/api/meta/danger-signs/")
        ?.search.get("phase")
    ).toBe("newborn");
  });

  it("numbers twins in birth order and shows nothing about feeding or doses for a stillbirth", async () => {
    stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: { body: BIRTH_TWINS } });
    panel();
    const one = await screen.findByRole("article", { name: "Baby 1" });
    const two = await screen.findByRole("article", { name: "Baby 2" });
    expect(within(one).getByText("Live birth")).toBeTruthy();
    expect(within(two).getByText("Fresh stillbirth")).toBeTruthy();
    expect(within(two).queryByText(/Breastfed/)).toBeNull();
    expect(within(two).queryByText(/Birth doses/)).toBeNull();
  });

  it("shows no feeding and no doses for a stillbirth even if the record carries answers", async () => {
    const stillborn = {
      ...STILLBORN,
      breastfed_within_1h: "yes",
      birth_doses: { bcg: "given" },
    };
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: { body: { ...BIRTH, newborns: [BABY, stillborn] } },
    });
    panel();
    const one = await screen.findByRole("article", { name: "Baby 1" });
    const two = await screen.findByRole("article", { name: "Baby 2" });
    // The live twin still shows both, so the check cannot pass by hiding everything.
    expect(items(one, "At birth")).toContain(
      "Breastfed within the first hour Yes"
    );
    expect(within(one).getByText(/Birth doses/)).toBeTruthy();
    expect(within(two).queryByText(/Breastfed/)).toBeNull();
    expect(within(two).queryByText(/Birth doses/)).toBeNull();
  });

  it("says who recorded it, and until when it can be corrected", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText(
        /Recorded Sat 5 Dec, 11:00 by Dr Sana Malik\. It can be corrected until /
      )
    ).toBeTruthy();
  });

  it("offers a correction to a clinician inside the 72 hours", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByRole("button", { name: "Correct the birth record" })
    ).toBeTruthy();
  });

  it("offers no correction after the 72 hours", async () => {
    stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: { body: BIRTH_LOCKED } });
    panel();
    expect(
      await screen.findByText(/It can no longer be corrected\./)
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Correct the birth record" })
    ).toBeNull();
  });

  it("is read-only for anyone who may not record", async () => {
    stubNgoApi(base);
    panel({ canRecord: false });
    await screen.findByText(/Born Sat 5 Dec/);
    // Wait for the visits too: a button that was wrongly offered on them must have had time to appear.
    await screen.findAllByRole("article", { name: /Postnatal visit on/ });
    expect(
      screen.queryByRole("button", { name: "Correct the birth record" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Record a postnatal visit" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Correct" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "End her care episode" })
    ).toBeNull();
  });

  it("asks for the birth when none is recorded, and asks for nothing that needs one", async () => {
    const { calls } = stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: NO_BIRTH });
    panel();
    expect(await screen.findByText("No birth recorded")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Record the birth" })
    ).toBeTruthy();
    expect(screen.queryByText("Postnatal contacts")).toBeNull();
    expect(calls.some((c) => c.pathname.endsWith("/pnc-schedule/"))).toBe(
      false
    );
    expect(calls.some((c) => c.pathname.endsWith("/visits/"))).toBe(false);
  });

  it("does not offer to record the birth to anyone who may not record", async () => {
    stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: NO_BIRTH });
    panel({ canRecord: false });
    expect(await screen.findByText("No birth recorded")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Record the birth" })
    ).toBeNull();
  });

  it("does not offer to record a birth on a closed episode, and says so", async () => {
    stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: NO_BIRTH });
    panel({
      episode: {
        status: "miscarriage",
        discharged_at: "2026-12-01T06:00:00Z",
        discharge_reason: "pregnancy_loss",
      },
    });
    expect(
      await screen.findByText("No birth was recorded for this pregnancy.")
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Record the birth" })
    ).toBeNull();
  });

  it("reads only the server's own 'no birth yet' answer as none, not any other 404", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: { status: 404, body: { detail: "Not found." } },
    });
    panel();
    expect(await alertText()).toBe("Not found.");
    expect(screen.queryByText("No birth recorded")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Record the birth" })
    ).toBeNull();
  });

  it("shows a failure to load as an alert, not as 'no birth'", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    panel();
    expect(await alertText()).toMatch(/server could not answer/);
    expect(screen.queryByText("No birth recorded")).toBeNull();
  });
});

describe("the postnatal contacts", () => {
  it("lists the four WHO contacts with their status, their window and when she was seen", async () => {
    stubNgoApi(base);
    panel();
    const one = await screen.findByRole("article", { name: "Contact 1" });
    expect(within(one).getByText("Done")).toBeTruthy();
    expect(within(one).getByText("Seen Sat 5 Dec, 15:00")).toBeTruthy();
    const two = await screen.findByRole("article", { name: "Contact 2" });
    expect(within(two).getByText("Overdue")).toBeTruthy();
    expect(
      within(two).getByText("Window Mon 7 Dec, 10:30 to Tue 8 Dec, 10:30")
    ).toBeTruthy();
    expect(
      within(
        await screen.findByRole("article", { name: "Contact 3" })
      ).getByText("Coming up")
    ).toBeTruthy();
    expect(
      within(
        await screen.findByRole("article", { name: "Contact 4" })
      ).getByText("Coming up")
    ).toBeTruthy();
  });

  it("names the next contact and says that the status rule is ours and not reviewed", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText("Next: contact 2, 48 to 72 hours after the birth")
    ).toBeTruthy();
    expect(screen.getByText(/Our rule, not WHO's/)).toBeTruthy();
    expect(screen.getByText(/Not reviewed by an obstetrician\./)).toBeTruthy();
  });
});

describe("the postnatal visits", () => {
  it("asks only for postnatal visits", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findAllByRole("article", { name: /Postnatal visit on/ });
    expect(
      calls
        .find((c) => c.pathname === "/api/pregnancies/pg1/visits/")
        ?.search.get("kind")
    ).toBe("pnc");
  });

  it("shows her findings, each baby's check, family planning and who recorded it", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Postnatal visit on Mon 7 Dec, 13:00",
    });
    expect(
      within(row).getByRole("heading", { name: "Mon 7 Dec, 13:00" })
    ).toBeTruthy();
    expect(within(row).getByText("Contact 2")).toBeTruthy();
    expect(within(row).getByText("day 2 after the birth")).toBeTruthy();
    expect(within(row).getByText("Main Branch")).toBeTruthy();
    expect(items(row, "Her findings")).toEqual([
      "Blood pressure 128/82",
      "Heart rate 78 bpm",
      "Temperature 98.6 °F",
      "Oxygen 98%",
      "Weight 61.5 kg",
      "Womb Well contracted",
      "Lochia Heavy",
      "Breasts Engorged",
      "Feeding Breast milk and other feeds",
      "Mood Concern: screening offered",
    ]);
    expect(items(row, "Baby's findings")).toEqual([
      "Weight 2350 g",
      "Feeding Feeding well",
      "Cord Red or discharging",
      "Jaundice Present",
      "Danger signs Found: Baby's skin is yellow",
    ]);
    expect(
      within(row).getByText(
        "Family-planning counselling given: she chose implant"
      )
    ).toBeTruthy();
    expect(within(row).getByText("Asked to return in a week.")).toBeTruthy();
    expect(within(row).getByText("Recorded by Dr Sana Malik")).toBeTruthy();
  });

  it("does not say 'normal' for a finding nobody recorded", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Postnatal visit on Sat 5 Dec, 15:00",
    });
    expect(
      within(row).queryByText(/Womb|Lochia|Perineum|Breasts|Feeding|Mood/)
    ).toBeNull();
    expect(within(row).queryByText(/Family-planning/)).toBeNull();
    expect(within(row).getByText("4 hours after the birth")).toBeTruthy();
    expect(items(row, "Her findings")).toContain("Blood pressure 128/82");
  });

  it("offers Correct on a visit inside its 24 hours only", async () => {
    stubNgoApi(base);
    panel();
    const open = await screen.findByRole("article", {
      name: /Postnatal visit on Mon 7 Dec/,
    });
    expect(within(open).getByRole("button", { name: "Correct" })).toBeTruthy();
    const locked = await screen.findByRole("article", {
      name: /Postnatal visit on Sat 5 Dec/,
    });
    expect(
      within(locked).queryByRole("button", { name: "Correct" })
    ).toBeNull();
  });

  it("says plainly when no visit has been recorded", async () => {
    stubNgoApi({
      ...base,
      "GET /api/pregnancies/pg1/visits/": { body: page([]) },
    });
    panel();
    expect(await screen.findByText("No postnatal visits")).toBeTruthy();
  });

  it("reads the birth and the visits on the hospital's clock when the branch is not in the list", async () => {
    stubNgoApi(base);
    panel({ locationName: "Another Branch" });
    // 05:30 UTC is 00:30 in New York, where the hospital's clock is.
    expect(await screen.findByText("Born Sat 5 Dec, 00:30")).toBeTruthy();
    expect(
      await screen.findByRole("article", {
        name: "Postnatal visit on Mon 7 Dec, 03:00",
      })
    ).toBeTruthy();
  });

  it("pages through the visits, asking the server for the next page", async () => {
    const SECOND = {
      ...PNC_VISIT,
      id: "pv9",
      visited_at: "2026-12-09T08:00:00Z",
      contact_number: 3,
      is_editable: false,
    };
    const { calls } = stubNgoApi({
      ...base,
      "GET /api/pregnancies/pg1/visits/": (c) => ({
        body:
          c.search.get("page") === "2"
            ? { ...page([SECOND]), count: 2, page: 2, total_pages: 2 }
            : { ...page([PNC_VISIT]), count: 2, total_pages: 2 },
      }),
    });
    panel();
    await screen.findByRole("article", {
      name: "Postnatal visit on Mon 7 Dec, 13:00",
    });
    expect(screen.getByText("Page 1 of 2 · 2 in total")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("article", {
        name: "Postnatal visit on Wed 9 Dec, 13:00",
      })
    ).toBeTruthy();
    expect(
      screen.queryByRole("article", {
        name: "Postnatal visit on Mon 7 Dec, 13:00",
      })
    ).toBeNull();
    const asked = calls
      .filter((c) => c.pathname === "/api/pregnancies/pg1/visits/")
      .map((c) => c.search.get("page"));
    expect(asked[0]).toBeNull();
    expect(asked).toContain("2");
  });

  it("offers a new visit only while her care is open", async () => {
    stubNgoApi(base);
    panel({
      episode: { status: "delivered", discharged_at: "2026-12-08T06:00:00Z" },
    });
    await screen.findByRole("article", {
      name: /Postnatal visit on Mon 7 Dec/,
    });
    expect(
      screen.queryByRole("button", { name: "Record a postnatal visit" })
    ).toBeNull();
  });
});

describe("recording the birth", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    let saved = false;
    const stub = stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: () => (saved ? { body: BIRTH } : NO_BIRTH),
      [`PUT ${BIRTH_URL}`]: () => {
        saved = true;
        return { status: 201, body: BIRTH };
      },
      ...over,
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record the birth" })
    );
    await dialog().findByLabelText(/^Born at/);
    return stub;
  };
  const fillRequired = () => {
    typeIn(/^Born at/, "2026-12-05T10:30");
    typeIn(/^Where/, "this_facility");
    typeIn(/^How she gave birth/, "spontaneous_vaginal");
    typeIn(/outcome/, "live_birth");
  };

  it("sends the whole record, with the time on the hospital's clock and a baby per entry", async () => {
    const { calls } = await open();
    fillRequired();
    click("Record the birth");
    await screen.findByText(
      "The birth was recorded. Her care is now postnatal."
    );
    expect(posted(calls, "PUT")).toEqual({
      delivered_at: "2026-12-05T05:30:00.000Z",
      place: "this_facility",
      facility_name: "",
      mode: "spontaneous_vaginal",
      estimated_blood_loss_ml: null,
      complications: [],
      complications_other: "",
      attended_by: "unknown",
      notes: "",
      newborns: [
        {
          order: 1,
          outcome: "live_birth",
          sex: "",
          birth_weight_g: null,
          apgar_1: null,
          apgar_5: null,
          resuscitated: "unknown",
          notes: "",
          breastfed_within_1h: "",
          birth_doses: {},
        },
      ],
    });
  });

  it("shows the record afterwards and offers visits", async () => {
    await open();
    fillRequired();
    click("Record the birth");
    expect(await screen.findByText(/Born Sat 5 Dec, 10:30/)).toBeTruthy();
    expect(
      await screen.findByRole("button", { name: "Record a postnatal visit" })
    ).toBeTruthy();
  });

  it("makes her choose where, how and the baby's outcome rather than pick one for her", async () => {
    const { calls } = await open();
    typeIn(/^Born at/, "2026-12-05T10:30");
    click("Record the birth");
    expect(await alertText()).toMatch(/Say where she gave birth/);
    typeIn(/^Where/, "home");
    click("Record the birth");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /Say how she gave birth/
      )
    );
    typeIn(/^How she gave birth/, "assisted_vaginal");
    click("Record the birth");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /say whether the baby was born alive/
      )
    );
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
  });

  it("refuses a birth in the future", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/^Born at/, "2099-01-01T10:30");
    click("Record the birth");
    expect(await alertText()).toMatch(/cannot be in the future/);
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
  });

  it("names the facility only for another facility", async () => {
    const { calls } = await open();
    fillRequired();
    expect(dialog().queryByLabelText("Name of the facility")).toBeNull();
    typeIn(/^Where/, "other_facility");
    typeIn("Name of the facility", "  City Hospital  ");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(
      (posted(calls, "PUT") as { facility_name: string }).facility_name
    ).toBe("City Hospital");
  });

  it("does not send a facility name left behind after the place was changed back", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/^Where/, "other_facility");
    typeIn("Name of the facility", "City Hospital");
    typeIn(/^Where/, "home");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(
      (posted(calls, "PUT") as { facility_name: string }).facility_name
    ).toBe("");
  });

  it("needs a description for 'other' complication and sends the checked ones", async () => {
    const { calls } = await open();
    fillRequired();
    fireEvent.click(dialog().getByLabelText("Postpartum haemorrhage"));
    fireEvent.click(dialog().getByLabelText("Other (describe it)"));
    click("Record the birth");
    expect(await alertText()).toMatch(/Describe the other complication/);
    typeIn(/^Describe the other complication/, "  Uterine inversion  ");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(posted(calls, "PUT")).toMatchObject({
      complications: ["pph", "other"],
      complications_other: "Uterine inversion",
    });
  });

  it("sends a blood loss as a number, and refuses one outside what the server takes", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/^Estimated blood loss/, "5001");
    click("Record the birth");
    expect(await alertText()).toMatch(
      /Estimated blood loss must be between 0 and 5000/
    );
    typeIn(/^Estimated blood loss/, "12.5");
    click("Record the birth");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /must be a whole number/
      )
    );
    typeIn(/^Estimated blood loss/, "0");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(
      (posted(calls, "PUT") as { estimated_blood_loss_ml: number })
        .estimated_blood_loss_ml
    ).toBe(0);
  });

  it("checks the baby's weight and Apgar scores before sending", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/birth weight/, "299");
    click("Record the birth");
    expect(await alertText()).toMatch(
      /birth weight must be between 300 and 6500/
    );
    typeIn(/birth weight/, "3100");
    typeIn(/Apgar at 1 minute/, "11");
    click("Record the birth");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /Apgar at 1 minute must be between 0 and 10/
      )
    );
    typeIn(/Apgar at 1 minute/, "8");
    typeIn(/Apgar at 5 minutes/, "9");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(
      (posted(calls, "PUT") as { newborns: unknown[] }).newborns[0]
    ).toMatchObject({
      birth_weight_g: 3100,
      apgar_1: 8,
      apgar_5: 9,
    });
  });

  it("asks about feeding and birth doses for a baby born alive, and sends only answered doses", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/breastfed within the first hour/, "yes");
    typeIn(/BCG/, "given");
    typeIn(/Vitamin K/, "not_given");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    expect(
      (posted(calls, "PUT") as { newborns: unknown[] }).newborns[0]
    ).toMatchObject({
      breastfed_within_1h: "yes",
      birth_doses: { bcg: "given", vitamin_k: "not_given" },
    });
  });

  it("sends neither feeding nor doses for a stillbirth, even if filled in before the outcome changed", async () => {
    const { calls } = await open();
    fillRequired();
    typeIn(/breastfed within the first hour/, "yes");
    typeIn(/BCG/, "given");
    typeIn(/outcome/, "fresh_stillbirth");
    expect(
      dialog().queryByLabelText(/breastfed within the first hour/)
    ).toBeNull();
    expect(dialog().queryByLabelText(/BCG/)).toBeNull();
    click("Record the birth");
    await screen.findByText(/was recorded/);
    const baby = (
      posted(calls, "PUT") as { newborns: Record<string, unknown>[] }
    ).newborns[0];
    expect(baby).not.toHaveProperty("breastfed_within_1h");
    expect(baby).not.toHaveProperty("birth_doses");
    expect(baby.outcome).toBe("fresh_stillbirth");
  });

  it("lets only the last of several unsaved babies be taken away, so the order stays unbroken", async () => {
    await open();
    fillRequired();
    fireEvent.click(dialog().getByRole("button", { name: "Add another baby" }));
    fireEvent.click(dialog().getByRole("button", { name: "Add another baby" }));
    expect(dialog().getByRole("group", { name: "Baby 3" })).toBeTruthy();
    expect(
      dialog().queryByRole("button", { name: "Remove baby 2" })
    ).toBeNull();
    expect(
      dialog().queryByRole("button", { name: "Remove baby 1" })
    ).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Remove baby 3" }));
    expect(dialog().queryByRole("group", { name: "Baby 3" })).toBeNull();
    // With the third gone, the second is the last and may go.
    expect(
      dialog().getByRole("button", { name: "Remove baby 2" })
    ).toBeTruthy();
  });

  it("adds a second baby in birth order and lets only that unsaved baby be taken away again", async () => {
    const { calls } = await open();
    fillRequired();
    expect(dialog().queryByRole("button", { name: /^Remove/ })).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Add another baby" }));
    expect(dialog().getByRole("group", { name: "Baby 2" })).toBeTruthy();
    fireEvent.click(dialog().getByRole("button", { name: "Remove baby 2" }));
    expect(dialog().queryByRole("group", { name: "Baby 2" })).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Add another baby" }));
    typeIn(/Baby 2: outcome/, "fresh_stillbirth");
    click("Record the birth");
    await screen.findByText(/was recorded/);
    const babies = (
      posted(calls, "PUT") as { newborns: { order: number; outcome: string }[] }
    ).newborns;
    expect(babies.map((b) => [b.order, b.outcome])).toEqual([
      [1, "live_birth"],
      [2, "fresh_stillbirth"],
    ]);
  });

  it("stops at six babies", async () => {
    await open();
    fillRequired();
    for (let i = 0; i < 5; i++)
      fireEvent.click(
        dialog().getByRole("button", { name: "Add another baby" })
      );
    expect(
      dialog().queryByRole("button", { name: "Add another baby" })
    ).toBeNull();
    expect(dialog().getByRole("group", { name: "Baby 6" })).toBeTruthy();
  });

  it("shows the server's one sentence when it refuses, and keeps the form", async () => {
    const sentence = "The birth cannot be before this pregnancy began.";
    const { calls } = await open({
      [`PUT ${BIRTH_URL}`]: {
        status: 400,
        body: {
          detail: sentence,
          code: "before_pregnancy",
          delivered_at: [sentence],
        },
      },
    });
    fillRequired();
    click("Record the birth");
    expect(await alertText()).toBe(sentence);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(1);
  });

  it("closes on Cancel and sends nothing", async () => {
    const { calls } = await open();
    click("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
  });
});

describe("correcting the birth", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`PUT ${BIRTH_URL}`]: { body: { ...BIRTH, notes: "Changed." } },
      ...over,
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Correct the birth record" })
    );
    await dialog().findByLabelText(/^Born at/);
    return stub;
  };

  it("fills the form from the saved record, on the branch's clock", async () => {
    await open();
    expect(
      (dialog().getByLabelText(/^Born at/) as HTMLInputElement).value
    ).toBe("2026-12-05T10:30");
    expect((dialog().getByLabelText(/^Where/) as HTMLSelectElement).value).toBe(
      "this_facility"
    );
    expect(
      (dialog().getByLabelText(/^How she gave birth/) as HTMLSelectElement)
        .value
    ).toBe("caesarean_emergency");
    expect(
      (dialog().getByLabelText(/^Estimated blood loss/) as HTMLInputElement)
        .value
    ).toBe("650");
    expect(
      (dialog().getByLabelText("Postpartum haemorrhage") as HTMLInputElement)
        .checked
    ).toBe(true);
    expect(
      (
        dialog().getByLabelText(
          /^Describe the other complication/
        ) as HTMLInputElement
      ).value
    ).toBe("Placental abruption");
    expect(
      (dialog().getByLabelText(/birth weight/) as HTMLInputElement).value
    ).toBe("2300");
    expect((dialog().getByLabelText(/BCG/) as HTMLSelectElement).value).toBe(
      "given"
    );
  });

  it("sends the whole record again with the baby's own order, and says it was corrected", async () => {
    const { calls } = await open();
    typeIn("Notes", "Changed.");
    click("Save the correction");
    await screen.findByText("The birth record was corrected.");
    const body = posted(calls, "PUT") as {
      notes: string;
      newborns: Record<string, unknown>[];
      delivered_at: string;
    };
    expect(body.notes).toBe("Changed.");
    expect(body.delivered_at).toBe("2026-12-05T05:30:00.000Z");
    expect(body.newborns).toHaveLength(1);
    expect(body.newborns[0]).toMatchObject({
      order: 1,
      outcome: "live_birth",
      birth_weight_g: 2300,
      sex: "female",
    });
  });

  it("can clear a blood loss and a complication, which the server only does when told", async () => {
    const { calls } = await open();
    typeIn(/^Estimated blood loss/, "");
    fireEvent.click(dialog().getByLabelText("Postpartum haemorrhage"));
    fireEvent.click(dialog().getByLabelText("Other (describe it)"));
    click("Save the correction");
    await screen.findByText("The birth record was corrected.");
    expect(posted(calls, "PUT")).toMatchObject({
      estimated_blood_loss_ml: null,
      complications: [],
      complications_other: "",
    });
  });

  it("never offers to remove a baby already on the record", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: { body: BIRTH_TWINS },
      [`PUT ${BIRTH_URL}`]: { body: BIRTH_TWINS },
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Correct the birth record" })
    );
    await dialog().findByLabelText(/^Born at/);
    expect(dialog().getByRole("group", { name: "Baby 2" })).toBeTruthy();
    expect(dialog().queryByRole("button", { name: /^Remove/ })).toBeNull();
  });

  it("explains a record that has become read-only while the form was open", async () => {
    const sentence =
      "A birth record can be corrected for 72 hours after it was saved; this one is now read-only.";
    await open({
      [`PUT ${BIRTH_URL}`]: {
        status: 409,
        body: { detail: sentence, code: "birth_record_locked" },
      },
    });
    click("Save the correction");
    expect(await alertText()).toBe(sentence);
  });

  it("explains a birth moved after a postnatal visit", async () => {
    const sentence = "A postnatal visit is already recorded before that time.";
    await open({
      [`PUT ${BIRTH_URL}`]: {
        status: 400,
        body: {
          detail: sentence,
          code: "after_postnatal_visit",
          delivered_at: [sentence],
        },
      },
    });
    click("Save the correction");
    expect(await alertText()).toBe(sentence);
  });
});

describe("recording a postnatal visit", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      "POST /api/pregnancies/pg1/visits/": { status: 201, body: PNC_VISIT },
      ...over,
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a postnatal visit" })
    );
    await dialog().findByLabelText(/^When/);
    return stub;
  };

  it("sends only its kind and the time when nothing else was filled in", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    click("Save the visit");
    await screen.findByText("Visit saved.");
    expect(posted(calls, "POST")).toEqual({
      kind: "pnc",
      visited_at: "2026-12-07T08:00:00.000Z",
    });
  });

  it("sends the vitals as one block, and refuses a half blood pressure", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    typeIn(/Blood pressure, top/, "150");
    click("Save the visit");
    expect(await alertText()).toMatch(
      /needs both the top and the bottom number/
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    typeIn(/Blood pressure, bottom/, "95");
    typeIn(/Temperature/, "100.4");
    click("Save the visit");
    await screen.findByText("Visit saved.");
    expect(posted(calls, "POST")).toMatchObject({
      vitals: { systolic_bp: 150, diastolic_bp: 95, body_temp_f: 100.4 },
    });
  });

  it("leaves out a finding nobody chose, and sends the ones that were", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    typeIn("Womb", "soft_or_tender");
    typeIn(/Bleeding after the birth/, "heavy");
    typeIn("Mood", "concern");
    click("Save the visit");
    await screen.findByText("Visit saved.");
    const body = posted(calls, "POST") as Record<string, unknown>;
    expect(body).toMatchObject({
      uterus: "soft_or_tender",
      lochia: "heavy",
      mood: "concern",
    });
    for (const k of [
      "perineum",
      "breasts",
      "breastfeeding",
      "weight_kg",
      "newborn_checks",
      "fp_counselling_done",
    ])
      expect(body).not.toHaveProperty(k);
  });

  it("points a mood concern to the screening and says it is not a diagnosis", async () => {
    await open();
    expect(
      dialog().queryByText(/prompt to offer the EPDS or PHQ-9/)
    ).toBeNull();
    typeIn("Mood", "concern");
    expect(
      dialog().getByText(/prompt to offer the EPDS or PHQ-9/)
    ).toBeTruthy();
  });

  it("shows her risk from the visit's vitals when the server scored them", async () => {
    await open({
      "POST /api/pregnancies/pg1/visits/": {
        status: 201,
        body: {
          ...PNC_VISIT,
          reading: { ...PNC_VISIT.reading, risk_level: "High" },
        },
      },
    });
    click("Save the visit");
    expect(await screen.findByText(/Her risk from this reading/)).toBeTruthy();
  });

  it("offers a check for each baby born alive only, and none for a stillbirth", async () => {
    stubNgoApi({ ...base, [`GET ${BIRTH_URL}`]: { body: BIRTH_TWINS } });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a postnatal visit" })
    );
    await dialog().findByLabelText(/^When/);
    expect(
      dialog().getByRole("group", { name: "Baby 1's check" })
    ).toBeTruthy();
    expect(
      dialog().queryByRole("group", { name: "Baby 2's check" })
    ).toBeNull();
  });

  it("sends a baby's check only when the baby was examined", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    expect(dialog().queryByLabelText(/Baby: weight/)).toBeNull();
    fireEvent.click(dialog().getByLabelText("Baby was examined at this visit"));
    typeIn(/Baby: weight/, "2400");
    typeIn(/Baby: feeding/, "well");
    typeIn(/Baby: cord/, "clean_dry");
    typeIn(/Baby: jaundice/, "present");
    fireEvent.click(dialog().getByLabelText("Baby: danger signs were checked"));
    fireEvent.click(await dialog().findByLabelText("Baby's skin is yellow"));
    click("Save the visit");
    await screen.findByText("Visit saved.");
    expect(
      (posted(calls, "POST") as { newborn_checks: unknown[] }).newborn_checks
    ).toEqual([
      {
        newborn: "nb1",
        weight_g: 2400,
        feeding: "well",
        cord: "clean_dry",
        jaundice: "present",
        danger_signs_checked: true,
        danger_signs_found: ["newborn_yellow_skin"],
      },
    ]);
  });

  it("forgets the signs found when 'checked' is switched off, so none is sent without it", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    fireEvent.click(dialog().getByLabelText("Baby was examined at this visit"));
    fireEvent.click(dialog().getByLabelText("Baby: danger signs were checked"));
    fireEvent.click(await dialog().findByLabelText("Baby is not feeding"));
    fireEvent.click(dialog().getByLabelText("Baby: danger signs were checked"));
    click("Save the visit");
    await screen.findByText("Visit saved.");
    expect(
      (posted(calls, "POST") as { newborn_checks: Record<string, unknown>[] })
        .newborn_checks[0]
    ).toMatchObject({
      danger_signs_checked: false,
      danger_signs_found: [],
    });
  });

  it("checks a baby's weight and the family-planning pairing before sending", async () => {
    const { calls } = await open();
    typeIn(/^When/, "2026-12-07T13:00");
    fireEvent.click(dialog().getByLabelText("Baby was examined at this visit"));
    typeIn(/Baby: weight/, "299");
    click("Save the visit");
    expect(await alertText()).toMatch(
      /The baby's weight must be between 300 and 8000/
    );
    typeIn(/Baby: weight/, "");
    fireEvent.click(
      dialog().getByLabelText("Family-planning counselling was given")
    );
    typeIn("Method she chose", "implant");
    click("Save the visit");
    await screen.findByText("Visit saved.");
    expect(posted(calls, "POST")).toMatchObject({
      fp_counselling_done: true,
      fp_method_chosen: "implant",
    });
  });

  it("shows the server's sentence when the visit is refused", async () => {
    const sentence = "A postnatal visit cannot be before the birth.";
    await open({
      "POST /api/pregnancies/pg1/visits/": {
        status: 400,
        body: {
          detail: sentence,
          code: "before_birth",
          visited_at: [sentence],
        },
      },
    });
    click("Save the visit");
    expect(await alertText()).toBe(sentence);
  });

  it("refreshes the contacts after a visit is saved", async () => {
    const { calls } = await open();
    const count = () =>
      calls.filter(
        (c) => c.method === "GET" && c.pathname.endsWith("/pnc-schedule/")
      ).length;
    const before = count();
    click("Save the visit");
    await screen.findByText("Visit saved.");
    await waitFor(() => expect(count()).toBeGreaterThan(before));
  });
});

describe("correcting a postnatal visit", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      "PATCH /api/visits/pv1/": { body: PNC_VISIT },
      ...over,
    });
    panel();
    const row = await screen.findByRole("article", {
      name: /Postnatal visit on Mon 7 Dec/,
    });
    fireEvent.click(within(row).getByRole("button", { name: "Correct" }));
    await dialog().findByLabelText("Womb");
    return stub;
  };

  it("fills the form from the visit and cannot change the time or the vitals", async () => {
    await open();
    expect((dialog().getByLabelText("Womb") as HTMLSelectElement).value).toBe(
      "well_contracted"
    );
    expect(
      (dialog().getByLabelText(/Bleeding after the birth/) as HTMLSelectElement)
        .value
    ).toBe("heavy");
    expect((dialog().getByLabelText(/^Weight/) as HTMLInputElement).value).toBe(
      "61.5"
    );
    expect(dialog().queryByLabelText(/^When/)).toBeNull();
    expect(dialog().queryByLabelText(/Blood pressure, top/)).toBeNull();
    expect(
      (
        dialog().getByLabelText(
          "Baby was examined at this visit"
        ) as HTMLInputElement
      ).checked
    ).toBe(true);
    expect(
      (dialog().getByLabelText(/Baby: weight/) as HTMLInputElement).value
    ).toBe("2350");
  });

  it("sends only what changed", async () => {
    const { calls } = await open();
    typeIn(/Bleeding after the birth/, "normal");
    click("Save the correction");
    await screen.findByText("The visit was corrected.");
    expect(posted(calls, "PATCH")).toEqual({ lochia: "normal" });
  });

  it("does not show her risk after a correction, even if the server sends one", async () => {
    await open({
      "PATCH /api/visits/pv1/": {
        body: {
          ...PNC_VISIT,
          reading: { ...PNC_VISIT.reading, risk_level: "High" },
        },
      },
    });
    typeIn(/Bleeding after the birth/, "normal");
    click("Save the correction");
    await screen.findByText("The visit was corrected.");
    expect(screen.queryByText(/Her risk from this reading/)).toBeNull();
  });

  it("sends nothing when nothing changed, and just closes", async () => {
    const { calls } = await open();
    click("Save the correction");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });

  it("can clear a finding, which is a blank sent and not a missing key", async () => {
    const { calls } = await open();
    typeIn("Womb", "");
    click("Save the correction");
    await screen.findByText("The visit was corrected.");
    expect(posted(calls, "PATCH")).toEqual({ uterus: "" });
  });

  it("drops the method when the counselling is unticked", async () => {
    const { calls } = await open();
    fireEvent.click(
      dialog().getByLabelText("Family-planning counselling was given")
    );
    click("Save the correction");
    await screen.findByText("The visit was corrected.");
    expect(posted(calls, "PATCH")).toEqual({
      fp_counselling_done: false,
      fp_method_chosen: "",
    });
  });

  it("explains a visit that has become read-only", async () => {
    const sentence =
      "A visit can be corrected for 24 hours after it was saved.";
    await open({
      "PATCH /api/visits/pv1/": {
        status: 409,
        body: { detail: sentence, code: "visit_locked" },
      },
    });
    typeIn("Womb", "soft_or_tender");
    click("Save the correction");
    expect(await alertText()).toBe(sentence);
  });
});

describe("ending her care", () => {
  const open = async (
    over: Record<string, unknown> = {},
    birth: unknown = BIRTH
  ) => {
    const stub = stubNgoApi({
      ...base,
      [`GET ${BIRTH_URL}`]: birth === null ? NO_BIRTH : { body: birth },
      "POST /api/pregnancies/pg1/discharge/": { body: DISCHARGED },
      ...over,
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "End her care episode" })
    );
    await dialog().findByLabelText(/^Why her care is ending/);
    return stub;
  };

  it("needs a reason, then asks again before ending it", async () => {
    const { calls } = await open();
    click("Review");
    expect(await alertText()).toMatch(/Choose why her care is ending/);
    typeIn(/^Why her care is ending/, "postnatal_care_completed");
    click("Review");
    expect(await dialog().findByText(/End this care episode as/)).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("can go back from the question without losing what was typed", async () => {
    await open();
    typeIn(/^Why her care is ending/, "lost_to_follow_up");
    typeIn("Follow-up plan", "Call in a month.");
    click("Review");
    click("Back");
    expect(
      (dialog().getByLabelText(/^Why her care is ending/) as HTMLSelectElement)
        .value
    ).toBe("lost_to_follow_up");
    expect(
      (dialog().getByLabelText("Follow-up plan") as HTMLTextAreaElement).value
    ).toBe("Call in a month.");
  });

  it("sends the status, the reason and the plan, and says what happened to her band", async () => {
    const { calls } = await open();
    typeIn(/^Why her care is ending/, "postnatal_care_completed");
    typeIn("Follow-up plan", "  See her at six weeks.  ");
    click("Review");
    click("End her care now");
    await screen.findByText(
      "Her care episode has ended; 1 band returned to the hospital."
    );
    expect(posted(calls, "POST")).toEqual({
      status: "delivered",
      reason: "postnatal_care_completed",
      follow_up: "See her at six weeks.",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says 'bands' for two bands and 'band' for one, and nothing when none came back", async () => {
    const run = async (returned: { id: string; serial_number: string }[]) => {
      stubNgoApi({
        ...base,
        "POST /api/pregnancies/pg1/discharge/": {
          body: { ...DISCHARGED, returned_devices: returned },
        },
      });
      const view = panel();
      fireEvent.click(
        await screen.findByRole("button", { name: "End her care episode" })
      );
      await dialog().findByLabelText(/^Why her care is ending/);
      typeIn(/^Why her care is ending/, "postnatal_care_completed");
      click("Review");
      click("End her care now");
      const text = (await screen.findByRole("status")).textContent;
      view.unmount();
      return text;
    };
    expect(
      await run([
        { id: "d1", serial_number: "BAND-1" },
        { id: "d2", serial_number: "BAND-2" },
      ])
    ).toBe("Her care episode has ended; 2 bands returned to the hospital.");
    expect(await run([{ id: "d1", serial_number: "BAND-1" }])).toBe(
      "Her care episode has ended; 1 band returned to the hospital."
    );
    expect(await run([])).toBe("Her care episode has ended.");
  });

  it("offers only 'delivered' and 'stillbirth' once a birth is recorded, and no date to choose", async () => {
    await open();
    const status = dialog().getByLabelText(
      /^How the pregnancy ended/
    ) as HTMLSelectElement;
    expect([...status.options].map((o) => o.value).filter(Boolean)).toEqual([
      "delivered",
      "stillbirth",
    ]);
    expect(dialog().queryByLabelText("Date it ended")).toBeNull();
  });

  it("makes her say how it ended when there was no birth, and sends the date", async () => {
    const { calls } = await open({}, null);
    typeIn(/^Why her care is ending/, "pregnancy_loss");
    click("Review");
    expect(await alertText()).toMatch(/Say how the pregnancy ended/);
    typeIn(/^How the pregnancy ended/, "miscarriage");
    typeIn("Date it ended", "2026-12-01");
    click("Review");
    click("End her care now");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posted(calls, "POST")).toEqual({
      status: "miscarriage",
      reason: "pregnancy_loss",
      outcome_date: "2026-12-01",
    });
  });

  it("refuses an end date in the future when there was no birth", async () => {
    await open({}, null);
    typeIn(/^Why her care is ending/, "pregnancy_loss");
    typeIn(/^How the pregnancy ended/, "miscarriage");
    typeIn("Date it ended", "2099-01-01");
    click("Review");
    expect(await alertText()).toMatch(/cannot be in the future/);
  });

  it("says why it was refused while she has a live alert, links to the alerts and keeps the form", async () => {
    const sentence =
      "She has live alerts. A clinician must resolve them before her episode can end; nothing was changed.";
    await open({
      "POST /api/pregnancies/pg1/discharge/": {
        status: 409,
        body: {
          detail: sentence,
          code: "live_alerts",
          alert_ids: ["a1", "a2"],
        },
      },
    });
    typeIn(/^Why her care is ending/, "postnatal_care_completed");
    click("Review");
    click("End her care now");
    // The sentence once, then the link: never the alert ids the server also sent.
    expect(await alertText()).toBe(`${sentence}Open the alerts`);
    expect(
      dialog()
        .getByRole("link", { name: "Open the alerts" })
        .getAttribute("href")
    ).toBe("/dashboard/alerts");
    expect(dialog().queryByText(/End this care episode as/)).toBeNull();
    expect(
      (dialog().getByLabelText(/^Why her care is ending/) as HTMLSelectElement)
        .value
    ).toBe("postnatal_care_completed");
  });

  it("says what the server refused about a field once, not twice", async () => {
    await open({
      "POST /api/pregnancies/pg1/discharge/": {
        status: 400,
        body: { reason: ["That is not a reason we can record."] },
      },
    });
    typeIn(/^Why her care is ending/, "other");
    click("Review");
    click("End her care now");
    expect(await alertText()).toBe("That is not a reason we can record.");
    expect(
      dialog().getAllByText("That is not a reason we can record.")
    ).toHaveLength(1);
  });

  it("forgets an earlier refusal once she reviews again", async () => {
    await open({
      "POST /api/pregnancies/pg1/discharge/": {
        status: 409,
        body: {
          detail: "This pregnancy episode has already ended.",
          code: "episode_ended",
        },
      },
    });
    typeIn(/^Why her care is ending/, "other");
    click("Review");
    click("End her care now");
    expect(await alertText()).toBe("This pregnancy episode has already ended.");
    click("Review");
    click("Back");
    expect(dialog().queryByRole("alert")).toBeNull();
  });

  it("shows no link to the alerts for any other refusal", async () => {
    await open({
      "POST /api/pregnancies/pg1/discharge/": {
        status: 409,
        body: {
          detail: "This pregnancy episode has already ended.",
          code: "episode_ended",
        },
      },
    });
    typeIn(/^Why her care is ending/, "other");
    click("Review");
    click("End her care now");
    expect(await alertText()).toBe("This pregnancy episode has already ended.");
    expect(
      dialog().queryByRole("link", { name: "Open the alerts" })
    ).toBeNull();
  });

  it("summarises an episode that has ended, and offers nothing more", async () => {
    stubNgoApi(base);
    panel({
      episode: {
        status: "delivered",
        discharged_at: "2026-12-08T06:00:00Z",
        discharge_reason: "postnatal_care_completed",
        discharge_note: "See her at six weeks.",
        outcome_date: "2026-12-05",
      },
    });
    expect(
      await screen.findByText(
        "Her care ended on Tue 8 Dec, 11:00 as delivered (5 Dec 2026): postnatal care completed. See her at six weeks."
      )
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "End her care episode" })
    ).toBeNull();
  });

  it("closes without sending", async () => {
    const { calls } = await open();
    click("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });
});

it("keeps the fixtures consistent: the visit's check names the record's baby", () => {
  expect(PNC_VISIT.newborn_checks?.[0].newborn).toBe(BABY.id);
});
