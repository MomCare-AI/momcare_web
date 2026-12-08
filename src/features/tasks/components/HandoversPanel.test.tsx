import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  HANDOVER_DRAFT,
  HANDOVER_RECEIVED,
  LOCATION,
  PREFILL,
  STAFF,
  SUMMARY_DRAFT,
  ZONE,
} from "../testing/tasks";
import { HandoversPanel } from "./HandoversPanel";

resetNgoTestState();

const LIST = "GET /api/handovers/";
const SECOND_BRANCH = {
  id: "loc2",
  name: "Satellite Clinic",
  timezone: ZONE,
  is_active: true,
};

// Dr Sana Malik (st1) wrote h1 for Nurse Huma; Nurse Huma wrote h2 for Dr Malik.
const RECEIVED_SUMMARY = {
  ...SUMMARY_DRAFT,
  id: "h2",
  status: "submitted" as const,
  from_staff: HANDOVER_RECEIVED.from_staff,
  to_staff: HANDOVER_RECEIVED.to_staff,
  shift_start: "2026-12-07T06:00:00Z",
  shift_end: "2026-12-07T09:00:00Z",
  submitted_at: "2026-12-07T09:05:00Z",
};

const base = {
  [LIST]: { body: page([SUMMARY_DRAFT, RECEIVED_SUMMARY]) },
  "GET /api/handovers/h1/": { body: HANDOVER_DRAFT },
  "GET /api/handovers/h2/": { body: HANDOVER_RECEIVED },
  "GET /api/handovers/prefill/": { body: PREFILL },
  "GET /api/locations/": { body: page([LOCATION]) },
  "GET /api/staff/": { body: page(STAFF) },
};

const panel = (over: Partial<Parameters<typeof HandoversPanel>[0]> = {}) =>
  renderWithClient(
    <HandoversPanel myStaffId="st1" hospitalZone={ZONE} {...over} />
  );

const dialog = () => screen.findByRole("dialog");
const field = (label: string | RegExp) =>
  within(screen.getByRole("dialog")).getByLabelText(label);
const typeIn = (label: string | RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } });
const open = async (ending: RegExp) => {
  const row = await screen.findByRole("article", { name: ending });
  fireEvent.click(within(row).getByRole("button", { name: "Open" }));
  return dialog();
};

describe("the handover list", () => {
  it("shows each shift on the branch's clock with who it is from and to, and what it is waiting for", async () => {
    stubNgoApi(base);
    panel();
    const mine = await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    expect(
      within(mine).getByText(/Mon 7 Dec, 07:00 to Mon 7 Dec, 10:00/)
    ).toBeTruthy();
    expect(within(mine).getByText("Draft")).toBeTruthy();
    expect(
      within(mine).getByText(
        /Main Branch · from Dr Sana Malik to Nurse Huma · 1 patient$/
      )
    ).toBeTruthy();
    const received = await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 14:00/,
    });
    expect(
      within(received).getByText("Waiting to be acknowledged")
    ).toBeTruthy();
  });

  it("asks for the ones I wrote, the ones addressed to me and one status, and starts on the first page", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.change(screen.getByLabelText("Which handovers"), {
      target: { value: "received" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "submitted" },
    });
    await waitFor(() => {
      const last = calls.filter((c) => c.pathname === "/api/handovers/").at(-1);
      expect(last?.search.get("mine")).toBe("received");
      expect(last?.search.get("status")).toBe("submitted");
      expect(last?.search.get("page")).toBeNull();
    });
  });

  it("gives a login with no staff record no way to write one", async () => {
    stubNgoApi(base);
    panel({ myStaffId: null });
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    expect(
      screen.queryByRole("button", { name: "Write a handover" })
    ).toBeNull();
  });

  it("explains a hospital with the feature off, and an empty list", async () => {
    stubNgoApi({
      ...base,
      [LIST]: {
        status: 403,
        body: { detail: "Off.", code: "feature_disabled" },
      },
    });
    panel();
    expect(
      await screen.findByText(/Tasks and handovers are switched off/)
    ).toBeTruthy();
  });

  it("says there are none", async () => {
    stubNgoApi({ ...base, [LIST]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No handovers")).toBeTruthy();
  });
});

describe("reading a handover", () => {
  it("shows it patient by patient in the SBAR order with the tasks it names", async () => {
    stubNgoApi(base);
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 10:00/);
    const item = await within(d).findByRole("group", {
      name: "Handover for Ayesha Bibi",
    });
    expect(
      within(item).getByText(/Live High vitals alert since 08:12\./)
    ).toBeTruthy();
    expect(within(item).getByText(/28w 5d gestation\./)).toBeTruthy();
    expect(within(item).getByText(/Current risk High\./)).toBeTruthy();
    expect(within(item).getByText(/Repeat blood pressure\./)).toBeTruthy();
    expect(
      within(item).getByText(
        /Repeat her blood pressure \(urgent, open, due .*09:30\)/
      )
    ).toBeTruthy();
    expect(
      within(item)
        .getByRole("link", { name: /Ayesha Bibi/ })
        .getAttribute("href")
    ).toBe("/dashboard/patients/p1");
    expect(within(d).getByText("A quiet morning.")).toBeTruthy();
  });

  it("lets its author change or submit a draft, and no one else", async () => {
    stubNgoApi(base);
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 10:00/);
    await within(d).findByRole("group", { name: "Handover for Ayesha Bibi" });
    expect(
      within(d).getByRole("button", { name: "Change the draft" })
    ).toBeTruthy();
    expect(
      within(d).getByRole("button", { name: "Submit to the next shift" })
    ).toBeTruthy();
    expect(
      within(d).queryByRole("button", { name: "I have read this" })
    ).toBeNull();
  });

  it("lets only the person it is addressed to say they have read it", async () => {
    stubNgoApi(base);
    panel({ myStaffId: "st1" });
    const d = await open(/Handover ending Mon 7 Dec, 14:00/);
    await within(d).findByRole("group", { name: "Handover for Ayesha Bibi" });
    expect(
      within(d).getByRole("button", { name: "I have read this" })
    ).toBeTruthy();
    expect(
      within(d).queryByRole("button", { name: "Change the draft" })
    ).toBeNull();
  });

  it("offers a submitted handover to nobody else, and to the author never", async () => {
    stubNgoApi(base);
    panel({ myStaffId: "st9" });
    const d = await open(/Handover ending Mon 7 Dec, 14:00/);
    await within(d).findByRole("group", { name: "Handover for Ayesha Bibi" });
    expect(
      within(d).queryByRole("button", { name: "I have read this" })
    ).toBeNull();
  });

  it("does not let the author acknowledge their own handover when it is addressed to no one", async () => {
    stubNgoApi({
      ...base,
      "GET /api/handovers/h2/": {
        body: { ...HANDOVER_RECEIVED, to_staff: null },
      },
    });
    panel({ myStaffId: "st2" });
    const d = await open(/Handover ending Mon 7 Dec, 14:00/);
    await within(d).findByRole("group", { name: "Handover for Ayesha Bibi" });
    expect(
      within(d).queryByRole("button", { name: "I have read this" })
    ).toBeNull();
  });

  it("acknowledges, and says so when the server refuses", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/handovers/h2/acknowledge/": {
        status: 403,
        body: {
          detail: "This handover is addressed to someone else.",
          code: "not_recipient",
        },
      },
    });
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 14:00/);
    fireEvent.click(
      await within(d).findByRole("button", { name: "I have read this" })
    );
    expect((await within(d).findByRole("alert")).textContent).toBe(
      "This handover is addressed to someone else."
    );
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  });

  it("reads the list again once a handover is acknowledged", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/handovers/h2/acknowledge/": {
        body: { ...HANDOVER_RECEIVED, status: "acknowledged" },
      },
    });
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 14:00/);
    const reads = () =>
      calls.filter(
        (c) => c.method === "GET" && c.pathname === "/api/handovers/"
      ).length;
    const before = reads();
    fireEvent.click(
      await within(d).findByRole("button", { name: "I have read this" })
    );
    await waitFor(() => expect(reads()).toBeGreaterThan(before));
  });

  it("asks before submitting, because a submitted handover cannot be changed", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/handovers/h1/submit/": {
        body: { ...HANDOVER_DRAFT, status: "submitted" },
      },
    });
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 10:00/);
    fireEvent.click(
      await within(d).findByRole("button", { name: "Submit to the next shift" })
    );
    expect(
      await screen.findByText(
        /cannot be changed: if something is wrong you write a new handover/
      )
    ).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    const confirm = screen.getAllByRole("dialog").at(-1) as HTMLElement;
    fireEvent.click(within(confirm).getByRole("button", { name: "Submit" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/handovers/h1/submit/")
      ).toBe(true)
    );
  });

  it("says why a submission was refused", async () => {
    stubNgoApi({
      ...base,
      "POST /api/handovers/h1/submit/": {
        status: 409,
        body: {
          detail: "A submitted handover cannot be changed; write a new one.",
          code: "handover_submitted",
        },
      },
    });
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 10:00/);
    fireEvent.click(
      await within(d).findByRole("button", { name: "Submit to the next shift" })
    );
    const confirm = (await screen.findAllByRole("dialog")).at(
      -1
    ) as HTMLElement;
    fireEvent.click(within(confirm).getByRole("button", { name: "Submit" }));
    expect((await within(d).findByRole("alert")).textContent).toMatch(
      /cannot be changed; write a new one/
    );
  });
});

describe("writing a handover", () => {
  const start = async (locations = [LOCATION]) => {
    const stub = stubNgoApi({
      ...base,
      "GET /api/locations/": { body: page(locations) },
      "GET /api/patients/": {
        body: page([
          { id: "p3", full_name: "Hina Noor", mrn: "MRN-300", phone: "" },
        ]),
      },
      "POST /api/handovers/": { status: 201, body: HANDOVER_DRAFT },
    });
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.click(screen.getByRole("button", { name: "Write a handover" }));
    await dialog();
    return stub;
  };
  const group = (name: string) =>
    within(screen.getByRole("dialog")).getByRole("group", {
      name: `Handover for ${name}`,
    });

  it("takes the only branch there is, and waits for a choice when there are several", async () => {
    await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
  });

  it("will not read the record until a branch is chosen", async () => {
    await start([LOCATION, SECOND_BRANCH]);
    const fill = within(screen.getByRole("dialog")).getByRole("button", {
      name: "Fill from the record",
    }) as HTMLButtonElement;
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).options.length).toBe(3)
    );
    expect(fill.disabled).toBe(true);
    typeIn(/^Branch/, "loc2");
    expect(fill.disabled).toBe(false);
  });

  it("fills the list from the record, with why each patient is there, and says the text is not AI", async () => {
    const { calls } = await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    const first = await waitFor(() => group("Ayesha Bibi"));
    expect(within(first).getByText("Live alert")).toBeTruthy();
    expect(within(first).getByText("Open task")).toBeTruthy();
    expect(
      (within(first).getByLabelText("Situation") as HTMLTextAreaElement).value
    ).toMatch(/Live High vitals alert/);
    expect(
      within(group("Mariam Noor")).getByText("Overdue check-up")
    ).toBeTruthy();
    expect(
      screen.getByText(/Pre-written from the record \(not AI\)/)
    ).toBeTruthy();
    expect(
      calls
        .find((c) => c.pathname === "/api/handovers/prefill/")
        ?.search.get("location")
    ).toBe("loc1");
  });

  it("keeps what the author wrote when the record is read again", async () => {
    await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    const fill = () =>
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Fill from the record",
        })
      );
    fill();
    await waitFor(() => group("Ayesha Bibi"));
    fireEvent.change(
      within(group("Ayesha Bibi")).getByLabelText("Recommendation"),
      {
        target: { value: "Admit if still 150/95 at 14:00." },
      }
    );
    fill();
    await waitFor(() =>
      expect(
        screen.getAllByText(/Pre-written from the record/).length
      ).toBeGreaterThan(0)
    );
    expect(
      (
        within(group("Ayesha Bibi")).getByLabelText(
          "Recommendation"
        ) as HTMLTextAreaElement
      ).value
    ).toBe("Admit if still 150/95 at 14:00.");
    expect(
      within(screen.getByRole("dialog")).getAllByRole("group")
    ).toHaveLength(2);
  });

  it("says when nobody needs the next shift's attention", async () => {
    stubNgoApi({
      ...base,
      "GET /api/handovers/prefill/": { body: { ...PREFILL, items: [] } },
    });
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.click(screen.getByRole("button", { name: "Write a handover" }));
    await dialog();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    expect(
      await screen.findByText(
        /Nobody at this branch needs the next shift's attention/
      )
    ).toBeTruthy();
  });

  it("warns when more patients qualified than a handover can hold", async () => {
    stubNgoApi({
      ...base,
      "GET /api/handovers/prefill/": { body: { ...PREFILL, truncated: true } },
    });
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.click(screen.getByRole("button", { name: "Write a handover" }));
    await dialog();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    expect(
      await screen.findByText(
        /More patients qualified than a handover can hold \(200\)/
      )
    ).toBeTruthy();
  });

  it("takes a patient off the list, and adds one by search", async () => {
    await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    await waitFor(() => group("Mariam Noor"));
    fireEvent.click(
      within(group("Mariam Noor")).getByRole("button", {
        name: "Take off the list",
      })
    );
    expect(
      within(screen.getByRole("dialog")).queryByRole("group", {
        name: "Handover for Mariam Noor",
      })
    ).toBeNull();

    fireEvent.change(field("Add a patient"), { target: { value: "noor" } });
    fireEvent.click(
      await screen.findByText("Hina Noor", { selector: ".mc-row-title" })
    );
    expect(group("Hina Noor")).toBeTruthy();
  });

  it("sends the shift on the branch's clock, the recipient, the note and each patient with her task ids", async () => {
    const { calls } = await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    typeIn("Shift started *", "2026-12-07T07:00");
    typeIn("Shift ended *", "2026-12-07T15:00");
    typeIn("Hand over to", "st2");
    typeIn("A word for the whole shift", "  Short staffed.  ");
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    await waitFor(() => group("Ayesha Bibi"));
    fireEvent.click(
      within(group("Mariam Noor")).getByRole("button", {
        name: "Take off the list",
      })
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save the draft",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      location: "loc1",
      shift_start: "2026-12-07T02:00:00.000Z",
      shift_end: "2026-12-07T10:00:00.000Z",
      to_staff: "st2",
      note: "Short staffed.",
      items: [
        {
          patient: "p1",
          situation: PREFILL.items[0].situation,
          background: PREFILL.items[0].background,
          assessment: PREFILL.items[0].assessment,
          recommendation: PREFILL.items[0].recommendation,
          task_ids: ["t1"],
        },
      ],
    });
  });

  it("opens what was saved so it can be read and submitted", async () => {
    await start();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save the draft",
      })
    );
    expect(await screen.findByText("Shift handover")).toBeTruthy();
  });

  describe("before anything is sent", () => {
    const refused = async (
      arrange: () => void,
      message: RegExp,
      locations = [LOCATION]
    ) => {
      const { calls } = await start(locations);
      await waitFor(() =>
        expect(
          (field(/^Branch/) as HTMLSelectElement).options.length
        ).toBeGreaterThan(1)
      );
      arrange();
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Save the draft",
        })
      );
      expect(
        (await within(screen.getByRole("dialog")).findByRole("alert"))
          .textContent
      ).toMatch(message);
      expect(calls.some((c) => c.method === "POST")).toBe(false);
    };

    it("needs a branch", () =>
      refused(() => undefined, /Choose the branch/, [LOCATION, SECOND_BRANCH]));

    it("needs the shift to end after it starts", () =>
      refused(() => {
        typeIn("Shift started *", "2026-12-07T10:00");
        typeIn("Shift ended *", "2026-12-07T09:00");
      }, /must end after it starts/));

    it("refuses a shift longer than a day", () =>
      refused(() => {
        typeIn("Shift started *", "2026-12-05T10:00");
        typeIn("Shift ended *", "2026-12-07T09:00");
      }, /at most 24 hours/));

    it("refuses a patient with nothing written", () =>
      refused(() => {
        fireEvent.change(field("Add a patient"), { target: { value: "noor" } });
        fireEvent.click(
          screen.getByText("Hina Noor", { selector: ".mc-row-title" })
        );
      }, /Hina Noor: write at least one of situation/));
  });

  it("shows what the server refused about a patient", async () => {
    stubNgoApi({
      ...base,
      "POST /api/handovers/": {
        status: 400,
        body: {
          items: { "0": { patient: ["No such patient at your hospital."] } },
        },
      },
    });
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.click(screen.getByRole("button", { name: "Write a handover" }));
    await dialog();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save the draft",
      })
    );
    expect(
      (await within(screen.getByRole("dialog")).findByRole("alert")).textContent
    ).toBe("No such patient at your hospital.");
  });

  it("says when the record could not be read", async () => {
    stubNgoApi({
      ...base,
      "GET /api/handovers/prefill/": {
        status: 404,
        body: { detail: "Location not found." },
      },
    });
    panel();
    await screen.findByRole("article", {
      name: /Handover ending Mon 7 Dec, 10:00/,
    });
    fireEvent.click(screen.getByRole("button", { name: "Write a handover" }));
    await dialog();
    await waitFor(() =>
      expect((field(/^Branch/) as HTMLSelectElement).value).toBe("loc1")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Fill from the record",
      })
    );
    expect(
      (await within(screen.getByRole("dialog")).findByRole("alert")).textContent
    ).toBe("Location not found.");
  });
});

describe("changing a draft", () => {
  const change = async () => {
    const stub = stubNgoApi({
      ...base,
      "PATCH /api/handovers/h1/": { body: HANDOVER_DRAFT },
    });
    panel();
    const d = await open(/Handover ending Mon 7 Dec, 10:00/);
    fireEvent.click(
      await within(d).findByRole("button", { name: "Change the draft" })
    );
    await screen.findByText("Change this handover");
    return stub;
  };

  it("fills the form from the draft, with the shift on the branch's clock", async () => {
    await change();
    expect((field("Shift started *") as HTMLInputElement).value).toBe(
      "2026-12-07T07:00"
    );
    expect((field("Shift ended *") as HTMLInputElement).value).toBe(
      "2026-12-07T10:00"
    );
    await waitFor(() =>
      expect((field("Hand over to") as HTMLSelectElement).value).toBe("st2")
    );
    expect(
      within(screen.getByRole("dialog")).getByRole("group", {
        name: "Handover for Ayesha Bibi",
      }) as HTMLElement
    ).toBeTruthy();
    expect(
      within(screen.getByRole("dialog")).queryByLabelText("Branch")
    ).toBeNull();
  });

  it("sends only what changed", async () => {
    const { calls } = await change();
    typeIn("A word for the whole shift", "A busy morning.");
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save changes",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      note: "A busy morning.",
    });
  });

  it("sends the whole patient list when one patient's text changed", async () => {
    const { calls } = await change();
    fireEvent.change(
      within(
        within(screen.getByRole("dialog")).getByRole("group", {
          name: "Handover for Ayesha Bibi",
        })
      ).getByLabelText("Recommendation"),
      { target: { value: "Repeat at 14:00." } }
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save changes",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      items: [
        {
          patient: "p1",
          situation: "Live High vitals alert since 08:12.",
          background: "28w 5d gestation.",
          assessment: "Current risk High.",
          recommendation: "Repeat at 14:00.",
          task_ids: ["t1"],
        },
      ],
    });
  });

  it("can hand it to whoever takes the next shift", async () => {
    const { calls } = await change();
    await waitFor(() =>
      expect((field("Hand over to") as HTMLSelectElement).value).toBe("st2")
    );
    typeIn("Hand over to", "");
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save changes",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      to_staff: null,
    });
  });

  it("sends nothing when nothing changed", async () => {
    const { calls } = await change();
    await waitFor(() =>
      expect((field("Hand over to") as HTMLSelectElement).value).toBe("st2")
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Save changes",
      })
    );
    await waitFor(() =>
      expect(screen.queryByText("Change this handover")).toBeNull()
    );
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });
});
