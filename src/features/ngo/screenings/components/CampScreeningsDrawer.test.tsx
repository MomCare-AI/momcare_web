import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import type { Camp } from "../../outreach/types";
import { CampScreeningsDrawer } from "./CampScreeningsDrawer";

resetNgoTestState();

const CAMP = {
  id: "c1",
  title: "Antenatal camp, Attock",
  status: "completed",
  starts_at: "2026-12-10T09:00:00Z",
  ends_at: "2026-12-10T15:00:00Z",
} as unknown as Camp;

const VALUES = {
  systolic_bp: null,
  diastolic_bp: null,
  heart_rate: null,
  body_temp_f: null,
  hemoglobin: null,
  blood_glucose: null,
};

const HIGH_BP = {
  id: "s1",
  context: "camp",
  home_visit_id: null,
  camp_id: "c1",
  measured_at: "2026-12-10T10:00:00Z",
  values: { ...VALUES, systolic_bp: 165, diastolic_bp: 112 },
  glucose_context: null,
  level: "high",
  reasons: [],
  suggested_referral: { urgency: "urgent", text: "Refer today." },
  evaluated_with: "momcare_model.safety_net platform rules",
  corrects: null,
  created_at: "2026-12-10T10:01:00Z",
  member: { id: "m1", name: "Rabia Noor" },
  walk_in: false,
  measured_by: "Nadia Rauf",
  referral: null,
};
const WALK_IN = {
  ...HIGH_BP,
  id: "s2",
  values: { ...VALUES, hemoglobin: 12.4 },
  level: "low",
  suggested_referral: null,
  member: null,
  walk_in: true,
};
const REFERRED = {
  ...HIGH_BP,
  id: "s3",
  member: { id: "m2", name: "Sana Malik" },
  referral: { id: "r1", status: "sent", urgency: "urgent" },
};

const SUMMARY = {
  camp: {
    id: "c1",
    title: CAMP.title,
    status: "completed",
    starts_at: CAMP.starts_at,
  },
  screened: 12,
  registered_women: 9,
  walk_ins: "<5",
  out_of_range: "<5",
  refer_today: "<5",
  referred: 0,
  enrolled: 0,
  evaluated_with: "momcare_model.safety_net platform rules",
};

const ROUTES = {
  "GET /api/ngo/camps/c1/screenings/": {
    body: page([HIGH_BP, WALK_IN, REFERRED]),
  },
  "GET /api/ngo/camps/c1/screenings/summary/": { body: SUMMARY },
  "GET /api/ngo/community-members/": {
    body: page([
      { id: "m1", name: "Rabia Noor", deidentified: false, area: {} },
      { id: "m9", name: "", deidentified: true, area: {} },
    ]),
  },
  "GET /api/ngo/members/": { body: page([]) },
  "GET /api/ngo/hospitals/": {
    body: {
      results: [
        {
          id: "h1",
          name: "City Hospital",
          city: "Rawalpindi",
          locations: [{ id: "l1", name: "Main branch" }],
        },
      ],
    },
  },
};

const open = () =>
  renderWithClient(<CampScreeningsDrawer camp={CAMP} onClose={() => {}} />);

describe("Camp screenings drawer", () => {
  it("shows the camp's figures with small counts kept as '<5'", async () => {
    stubNgoApi(ROUTES);
    open();
    const screened = (await screen.findByText("Screened")).parentElement!;
    expect(within(screened).getByText("12")).toBeTruthy();
    expect(screen.getAllByText("<5").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/not a diagnosis/)).toBeTruthy();
  });

  it("lists who was screened, with values, result and the referral state", async () => {
    stubNgoApi(ROUTES);
    open();
    const row = (await screen.findByText("Rabia Noor")).closest("li")!;
    expect(within(row).getByText("BP 165/112 mmHg")).toBeTruthy();
    expect(within(row).getByText("Out of range: refer today")).toBeTruthy();
    expect(within(row).getByText(/by Nadia Rauf/)).toBeTruthy();
    const walkIn = screen.getByText("Walk-in").closest("li")!;
    expect(within(walkIn).getByText("In range")).toBeTruthy();
    // No referral button where none can be sent.
    expect(within(walkIn).queryByRole("button")).toBeNull();
    const sent = screen.getByText("Sana Malik").closest("li")!;
    expect(within(sent).getByText("Referral sent")).toBeTruthy();
    expect(within(sent).queryByRole("button")).toBeNull();
  });

  it("offers no referral from a screening a later entry corrected (review batch 46)", async () => {
    const CORRECTION = {
      ...HIGH_BP,
      id: "s9",
      values: { ...VALUES, systolic_bp: 118, diastolic_bp: 76 },
      level: "low",
      suggested_referral: null,
      corrects: "s1",
    };
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/camps/c1/screenings/": {
        body: page([HIGH_BP, CORRECTION]),
      },
    });
    open();
    await screen.findAllByText("Rabia Noor");
    expect(
      screen.queryByRole("button", { name: /^Refer Rabia Noor/ })
    ).toBeNull();
  });

  it("asks the server for the level and the walk-in filters chosen", async () => {
    const { calls } = stubNgoApi(ROUTES);
    open();
    await screen.findByText("Rabia Noor");
    fireEvent.change(screen.getByLabelText("Filter by level"), {
      target: { value: "high" },
    });
    fireEvent.change(screen.getByLabelText("Filter by who"), {
      target: { value: "true" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/camps/c1/screenings/" &&
            c.search.get("level") === "high" &&
            c.search.get("walk_in") === "true"
        )
      ).toBe(true)
    );
  });

  it("will not send an empty screening, or blood pressure with one number", async () => {
    const { calls } = stubNgoApi(ROUTES);
    open();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(
      await screen.findByText("Enter at least one measurement.")
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Systolic blood pressure (mmHg)"), {
      target: { value: "120" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(
      await screen.findByText("Blood pressure needs both numbers.")
    ).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("will not send a value no person could have, by the platform's limits", async () => {
    // A temperature of 986 went to the server before (validation audit, 10 Dec 2026).
    const { calls } = stubNgoApi(ROUTES);
    open();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    fireEvent.change(screen.getByLabelText("Systolic blood pressure (mmHg)"), {
      target: { value: "120" },
    });
    fireEvent.change(screen.getByLabelText("Diastolic blood pressure (mmHg)"), {
      target: { value: "130" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(
      await screen.findByText(
        "The diastolic pressure must be lower than the systolic."
      )
    ).toBeTruthy();
    // Out of range, the box itself refuses it (the platform's limit as its max).
    const diastolic = screen.getByLabelText(
      "Diastolic blood pressure (mmHg)"
    ) as HTMLInputElement;
    fireEvent.change(diastolic, { target: { value: "800" } });
    expect(diastolic.validity.rangeOverflow).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("records a walk-in with no name and shows the advice instead of a referral", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/screenings/": {
        status: 200,
        body: {
          counts: { created: 1 },
          results: [
            {
              client_id: "x",
              status: "created",
              id: "s9",
              data: {
                level: "high",
                reasons: [
                  {
                    metric: "systolic_bp",
                    label: "Systolic BP",
                    value: 165,
                    unit: "mmHg",
                    level: "high",
                    rule: "WHO severe",
                    source: "WHO",
                  },
                ],
                suggested_referral: { urgency: "urgent", text: "Refer today." },
                walk_in: true,
                referral_prefill: null,
                advice:
                  "She is not in your register, so no referral can be sent for her.",
              },
            },
          ],
        },
      },
    });
    open();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    fireEvent.change(screen.getByLabelText("Measured at"), {
      target: { value: "2026-12-10T10:30" },
    });
    fireEvent.change(screen.getByLabelText("Systolic blood pressure (mmHg)"), {
      target: { value: "165" },
    });
    fireEvent.change(screen.getByLabelText("Diastolic blood pressure (mmHg)"), {
      target: { value: "112" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(await screen.findByText("Systolic BP: 165 mmHg")).toBeTruthy();
    expect(screen.getByText(/no referral can be sent for her/)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Prepare a referral" })
    ).toBeNull();

    const post = calls.find((c) => c.method === "POST")!;
    const items = (post.body as { items: Record<string, unknown>[] }).items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      walk_in: true,
      systolic_bp: 165,
      diastolic_bp: 112,
      measured_at: new Date("2026-12-10T10:30").toISOString(),
    });
    // Empty fields are left out, and a walk-in names no one.
    expect(items[0]).not.toHaveProperty("member");
    expect(items[0]).not.toHaveProperty("hemoglobin");
    expect(items[0]).not.toHaveProperty("glucose_context");
    expect(String(items[0].client_id)).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("names the woman and sends the glucose with when it was taken", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/screenings/": {
        body: {
          counts: { created: 1 },
          results: [
            {
              client_id: "x",
              status: "created",
              id: "s9",
              data: {
                level: "low",
                reasons: [],
                suggested_referral: null,
                walk_in: false,
                referral_prefill: null,
                advice: null,
              },
            },
          ],
        },
      },
    });
    open();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    await screen.findByRole("option", { name: "Rabia Noor" });
    // A de-identified woman has no name to offer.
    expect(screen.queryByRole("option", { name: "" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Who was measured"), {
      target: { value: "m1" },
    });
    fireEvent.change(screen.getByLabelText("Blood glucose (mg/dL)"), {
      target: { value: "96" },
    });
    fireEvent.change(screen.getByLabelText("When the glucose was taken"), {
      target: { value: "fasting" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(await screen.findByText("Recorded.")).toBeTruthy();
    const item = (
      calls.find((c) => c.method === "POST")!.body as {
        items: Record<string, unknown>[];
      }
    ).items[0];
    expect(item).toMatchObject({
      member: "m1",
      blood_glucose: 96,
      glucose_context: "fasting",
    });
    expect(item).not.toHaveProperty("walk_in");
  });

  it("shows why the server refused an entry and keeps the form to correct it", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/screenings/": {
        body: {
          counts: { rejected: 1 },
          results: [
            {
              client_id: "x",
              status: "rejected",
              errors: {
                measured_at: [
                  "measured_at must fall during the camp (up to two hours either side of its times).",
                ],
                code: "outside_camp",
              },
            },
          ],
        },
      },
    });
    open();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    fireEvent.change(screen.getByLabelText("Heart rate (beats per minute)"), {
      target: { value: "88" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    expect(await screen.findByText(/must fall during the camp/)).toBeTruthy();
    // The machine code is not shown, and what was typed is still there.
    expect(screen.queryByText(/outside_camp/)).toBeNull();
    expect(
      (
        screen.getByLabelText(
          "Heart rate (beats per minute)"
        ) as HTMLInputElement
      ).value
    ).toBe("88");
  });

  it("sends a referral from a screening, with her and the screening already chosen", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/referrals/": { status: 201, body: {} },
    });
    open();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Refer Rabia Noor from this screening",
      })
    );
    await screen.findByRole("option", { name: /City Hospital/ });
    const woman = screen.getByLabelText("Woman") as HTMLSelectElement;
    await waitFor(() => expect(woman.value).toBe("m1"));
    expect(woman.disabled).toBe(true);
    expect(
      (screen.getByLabelText("How urgent") as HTMLSelectElement).value
    ).toBe("urgent");
    fireEvent.change(screen.getByLabelText("Hospital"), {
      target: { value: "h1" },
    });
    const send = screen.getByRole("button", {
      name: "Send referral",
    }) as HTMLButtonElement;
    // Nothing is sent until she has agreed.
    expect(send.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/she agrees to this referral/));
    fireEvent.click(send);
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.method === "POST" && c.pathname === "/api/ngo/referrals/"
        )
      ).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname === "/api/ngo/referrals/")!.body
    ).toMatchObject({
      member: "m1",
      screening: "s1",
      to_organization: "h1",
      urgency: "urgent",
      note: "Refer today. Screened at a camp.",
    });
  });

  it("takes no new screenings for a cancelled camp", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(
      <CampScreeningsDrawer
        camp={{ ...CAMP, status: "cancelled" } as Camp}
        onClose={() => {}}
      />
    );
    expect(
      await screen.findByText(
        /This camp was cancelled, so nothing can be recorded/
      )
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Record a screening" })
    ).toBeNull();
  });
});
