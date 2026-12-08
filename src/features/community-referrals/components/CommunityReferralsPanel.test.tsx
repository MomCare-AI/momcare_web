import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  CHOICES,
  ENROLLED,
  NOT_ENROLLED,
  RECEIVED,
  SENT,
  ZONE,
  detail,
} from "../testing/referrals";
import { CommunityReferralsPanel } from "./CommunityReferralsPanel";

resetNgoTestState();

const LIST = "/api/community-referrals/";

const base = {
  [`GET ${LIST}`]: { body: page([SENT, RECEIVED, ENROLLED, NOT_ENROLLED]) },
  [`GET ${LIST}r1/`]: { body: detail() },
};

const panel = (canWork = true) =>
  renderWithClient(<CommunityReferralsPanel zone={ZONE} canWork={canWork} />);

const dialog = () => within(screen.getByRole("dialog"));
const openFirst = async () => {
  const row = await screen.findByRole("article", {
    name: "Referral for Amna Bibi",
  });
  fireEvent.click(within(row).getByRole("button", { name: "Open" }));
  await screen.findByRole("dialog");
  await dialog().findByText("Her details");
};
const posts = (calls: { method: string; pathname: string; body: unknown }[]) =>
  calls.filter((c) => c.method === "POST");

describe("the referral list", () => {
  it("shows who sent it, when on the hospital's clock, for which branch and what was found", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Amna Bibi",
    });
    expect(within(row).getByText("Emergency")).toBeTruthy();
    expect(within(row).getByText("Sent")).toBeTruthy();
    expect(
      within(row).getByText(
        "From Hope Health Trust · sent Mon 7 Dec, 11:00 · for Main Branch"
      )
    ).toBeTruthy();
    expect(
      within(row).getByText("Chak 12 GB, Faisalabad, Punjab · due Feb 2027")
    ).toBeTruthy();
    expect(within(row).getByText("Severe headache")).toBeTruthy();
  });

  it("says that the NGO's screening is attached and must be measured again", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Amna Bibi",
    });
    expect(
      within(row).getByText(/screening is attached: measure her again/)
    ).toBeTruthy();
    const other = await screen.findByRole("article", {
      name: "Referral for Sana Parveen",
    });
    expect(within(other).queryByText(/screening is attached/)).toBeNull();
  });

  it("shows no branch and no due month when the NGO did not know them", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Sana Parveen",
    });
    expect(
      within(row).getByText("From Hope Health Trust · sent Mon 7 Dec, 11:00")
    ).toBeTruthy();
    expect(
      within(row).getByText("Chak 12 GB, Faisalabad, Punjab")
    ).toBeTruthy();
  });

  it("shows the category a closed referral was given, in plain words", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Nazia Akhtar",
    });
    expect(within(row).getByText("Not pregnant")).toBeTruthy();
    expect(within(row).getByText("Not enrolled")).toBeTruthy();
  });

  it("links an enrolled referral to the patient she became, and no other row", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Rukhsana Kausar",
    });
    expect(
      within(row).getByRole("link", { name: "Her record" }).getAttribute("href")
    ).toBe("/dashboard/patients/p9");
    expect(screen.getAllByRole("link", { name: "Her record" })).toHaveLength(1);
  });

  it("names a woman whose name was not given, instead of leaving a blank", async () => {
    stubNgoApi({ [`GET ${LIST}`]: { body: page([{ ...SENT, name: null }]) } });
    panel();
    expect(
      await screen.findByRole("article", { name: "Referral for a woman" })
    ).toBeTruthy();
    expect(screen.getByText("Name not given")).toBeTruthy();
  });

  it("says so when nothing matches", async () => {
    stubNgoApi({ [`GET ${LIST}`]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No referrals")).toBeTruthy();
  });

  it("shows the server's sentence when the list cannot load", async () => {
    stubNgoApi({
      [`GET ${LIST}`]: {
        status: 500,
        body: { detail: "The list is not available right now." },
      },
    });
    panel();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "The list is not available right now."
    );
  });

  it("says the feature is switched off, without an error", async () => {
    stubNgoApi({
      [`GET ${LIST}`]: {
        status: 403,
        body: { detail: "Switched off.", code: "feature_disabled" },
      },
    });
    panel();
    expect(
      await screen.findByText(
        /Community referrals are switched off for this hospital/
      )
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("the filters and pages", () => {
  it("asks for the open ones first", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Referral for Amna Bibi" });
    expect(calls[0].search.get("status")).toBe("open");
    expect(calls[0].search.get("urgency")).toBeNull();
    expect(calls[0].search.get("page")).toBeNull();
  });

  it("asks for another status, and for 'All' by sending none", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Referral for Amna Bibi" });
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "enrolled" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "enrolled")).toBe(
        true
      )
    );
    fireEvent.change(screen.getByLabelText("Show"), { target: { value: "" } });
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.pathname === LIST && c.search.get("status") === null
        )
      ).toBe(true)
    );
  });

  it("asks for one urgency", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Referral for Amna Bibi" });
    fireEvent.change(screen.getByLabelText("Urgency"), {
      target: { value: "urgent" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("urgency") === "urgent")).toBe(true)
    );
  });

  it("goes to the next page, and back to the first when a filter changes", async () => {
    const { calls } = stubNgoApi({
      [`GET ${LIST}`]: {
        body: { ...page([SENT]), count: 45, page_size: 20, total_pages: 3 },
      },
    });
    panel();
    await screen.findByRole("article", { name: "Referral for Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: /next/i }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Urgency"), {
      target: { value: "routine" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("urgency") === "routine" &&
            c.search.get("page") === null
        )
      ).toBe(true)
    );
  });
});

describe("opening a referral", () => {
  it("shows what she agreed to, who sent it and her details", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    const d = dialog();
    expect(d.getByText("From Hope Health Trust")).toBeTruthy();
    expect(
      d.getByText(
        "Sent Mon 7 Dec, 11:00 by Fatima Noor · Hope Health Trust · +92 300 1234567 · for Main Branch"
      )
    ).toBeTruthy();
    expect(
      d.getByText("+92 301 7654321 · 24 years · born 4 Mar 2002")
    ).toBeTruthy();
    expect(
      d.getByText("Chak 12 GB, Faisalabad, Punjab · due Feb 2027")
    ).toBeTruthy();
    expect(
      d.getByText(
        /agreed out loud, Mon 7 Dec, 10:50\)\. Wording version 2026-12-04\./
      )
    ).toBeTruthy();
    expect(
      d.getByText("Headache for two days, she has not eaten well.")
    ).toBeTruthy();
  });

  it("lists the danger signs with how serious each is", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    const d = dialog();
    expect(d.getByText("Danger signs the NGO found")).toBeTruthy();
    expect(d.getByText("Severe headache")).toBeTruthy();
    expect(d.getByText("(emergency)")).toBeTruthy();
  });

  it("shows the NGO's screening as the NGO's, with the sentence to measure her again", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    const d = dialog();
    expect(
      d.getByText(
        "Measured by Hope Health Trust on 6 Dec 2026. Not a hospital reading: please measure again."
      )
    ).toBeTruthy();
    expect(d.getByText("Blood pressure 152/98 mmHg")).toBeTruthy();
    expect(d.getByText("Heart rate 88 bpm")).toBeTruthy();
    expect(d.getByText("Hemoglobin 9.4 g/dL")).toBeTruthy();
    expect(d.getByText(/The NGO’s screening level: High/)).toBeTruthy();
    expect(d.getByText("Systolic BP 152 mmHg: 150 mmHg or more")).toBeTruthy();
  });

  it("shows no screening block when the NGO measured nothing", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({ summary: { ...detail().summary, screening: null } }),
      },
    });
    panel();
    await openFirst();
    expect(dialog().queryByText("The NGO's screening")).toBeNull();
    expect(dialog().queryByText(/Not a hospital reading/)).toBeNull();
  });

  it("shows the history of the referral on the hospital's clock", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({
          events: [
            {
              type: "sent",
              label: "Sent by the NGO",
              side: "ngo",
              reason: null,
              reason_label: null,
              by: "Fatima Noor",
              at: "2026-12-07T06:00:00Z",
            },
            {
              type: "received",
              label: "Received by the hospital",
              side: "hospital",
              reason: null,
              reason_label: null,
              by: "Dr Sana Malik",
              at: "2026-12-07T07:30:00Z",
            },
          ],
        }),
      },
    });
    panel();
    await openFirst();
    const d = dialog();
    expect(d.getByText("NGO: Sent by the NGO · Fatima Noor")).toBeTruthy();
    expect(
      d.getByText("Hospital: Received by the hospital · Dr Sana Malik")
    ).toBeTruthy();
    expect(d.getByText("Mon 7 Dec, 12:30")).toBeTruthy();
  });

  it("says the referral cannot be opened when the server refuses", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: { status: 404, body: { detail: "Not found." } },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Referral for Amna Bibi",
    });
    fireEvent.click(within(row).getByRole("button", { name: "Open" }));
    expect((await dialog().findByRole("alert")).textContent).toContain(
      "Not found."
    );
  });
});

describe("working a referral", () => {
  it("offers 'Mark as received', 'Enrol her' and the answers to a hospital admin or care manager", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    const d = dialog();
    expect(d.getByRole("button", { name: "Mark as received" })).toBeTruthy();
    expect(
      d.getByRole("link", { name: "Enrol her" }).getAttribute("href")
    ).toBe("/dashboard/patients/new?referral=r1");
    expect(d.getByLabelText("Or tell the NGO what happened")).toBeTruthy();
  });

  it("offers nothing to change to anyone else on staff, only the summary", async () => {
    stubNgoApi(base);
    panel(false);
    await openFirst();
    const d = dialog();
    expect(d.queryByRole("button", { name: "Mark as received" })).toBeNull();
    expect(d.queryByRole("link", { name: "Enrol her" })).toBeNull();
    expect(d.queryByLabelText("Or tell the NGO what happened")).toBeNull();
    expect(d.getByText("Her details")).toBeTruthy();
  });

  it("marks it received, tells her team the NGO can see that, and stops offering it", async () => {
    let received = false;
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: () => ({
        body: detail(
          received ? { status: "received", status_label: "Received" } : {}
        ),
      }),
      [`POST ${LIST}r1/acknowledge/`]: () => {
        received = true;
        return {
          body: detail({ status: "received", status_label: "Received" }),
        };
      },
    });
    panel();
    await openFirst();
    fireEvent.click(dialog().getByRole("button", { name: "Mark as received" }));
    expect((await dialog().findByRole("status")).textContent).toBe(
      "Marked as received. The NGO can see it."
    );
    expect(posts(calls)).toHaveLength(1);
    expect(posts(calls)[0].body).toBeNull();
    await waitFor(() =>
      expect(
        dialog().queryByRole("button", { name: "Mark as received" })
      ).toBeNull()
    );
  });

  it("does not offer 'Mark as received' on one already received", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({ status: "received", status_label: "Received" }),
      },
    });
    panel();
    await openFirst();
    expect(
      dialog().queryByRole("button", { name: "Mark as received" })
    ).toBeNull();
    expect(dialog().getByRole("link", { name: "Enrol her" })).toBeTruthy();
  });

  it("shows the server's sentence when it was already received", async () => {
    stubNgoApi({
      ...base,
      [`POST ${LIST}r1/acknowledge/`]: {
        status: 409,
        body: {
          detail: "This referral was already received.",
          code: "already_received",
        },
      },
    });
    panel();
    await openFirst();
    fireEvent.click(dialog().getByRole("button", { name: "Mark as received" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "This referral was already received."
    );
  });

  it("offers no actions once she is enrolled, and links to her record", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({
          status: "enrolled",
          status_label: "Enrolled",
          patient_id: "p9",
        }),
      },
    });
    panel();
    await openFirst();
    const d = dialog();
    expect(d.queryByRole("link", { name: "Enrol her" })).toBeNull();
    expect(d.queryByRole("button", { name: "Mark as received" })).toBeNull();
    expect(d.queryByLabelText("Or tell the NGO what happened")).toBeNull();
    expect(
      d.getByRole("link", { name: "Open her record" }).getAttribute("href")
    ).toBe("/dashboard/patients/p9");
  });

  it("offers no actions on a cancelled referral", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({
          status: "cancelled",
          status_label: "Cancelled by the NGO",
        }),
      },
    });
    panel();
    await openFirst();
    expect(dialog().queryByRole("link", { name: "Enrol her" })).toBeNull();
    expect(
      dialog().queryByLabelText("Or tell the NGO what happened")
    ).toBeNull();
  });
});

describe("telling the NGO what happened", () => {
  const choose = (value: string) =>
    fireEvent.change(dialog().getByLabelText("Or tell the NGO what happened"), {
      target: { value },
    });
  const send = () =>
    fireEvent.click(dialog().getByRole("button", { name: "Send the answer" }));

  it("lists the four answers before it was contacted", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    const options = within(
      dialog().getByLabelText("Or tell the NGO what happened")
    )
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual([
      "Choose…",
      "We contacted her",
      "She was not enrolled",
      "She did not attend",
      "Close this referral",
    ]);
  });

  it("does not offer 'We contacted her' again once it was contacted", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({ status: "contacted", status_label: "Contacted" }),
      },
    });
    panel();
    await openFirst();
    const options = within(
      dialog().getByLabelText("Or tell the NGO what happened")
    )
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).not.toContain("We contacted her");
    expect(options).toContain("She was not enrolled");
  });

  it("asks what happened before sending anything", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await openFirst();
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Choose what happened."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("sends 'We contacted her' with no reason and shows no reason field", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}r1/outcome/`]: {
        body: detail({ status: "contacted", status_label: "Contacted" }),
      },
    });
    panel();
    await openFirst();
    choose("contacted");
    expect(dialog().queryByLabelText(/Reason/)).toBeNull();
    send();
    expect((await dialog().findByRole("status")).textContent).toBe(
      "The answer was sent to the NGO as a category only."
    );
    expect(posts(calls)[0].pathname).toBe(`${LIST}r1/outcome/`);
    expect(posts(calls)[0].body).toEqual({ outcome: "contacted" });
  });

  it("lists only the reasons the server allows for that answer, in plain words", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    choose("did_not_attend");
    const options = within(dialog().getByLabelText(/Reason/))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual([
      "Choose…",
      "The hospital could not reach her",
      "She did not come",
    ]);
  });

  it("asks for the reason, and sends nothing until it is chosen", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await openFirst();
    choose("not_enrolled");
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Choose the reason."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("sends the answer and the reason, and clears the form", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}r1/outcome/`]: {
        body: detail({ status: "not_enrolled", status_label: "Not enrolled" }),
      },
    });
    panel();
    await openFirst();
    choose("not_enrolled");
    fireEvent.change(dialog().getByLabelText(/Reason/), {
      target: { value: "not_pregnant" },
    });
    send();
    await dialog().findByRole("status");
    expect(posts(calls)[0].body).toEqual({
      outcome: "not_enrolled",
      reason: "not_pregnant",
    });
    expect(
      (
        dialog().getByLabelText(
          "Or tell the NGO what happened"
        ) as HTMLSelectElement
      ).value
    ).toBe("");
  });

  it("forgets the reason when the answer is changed", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}r1/outcome/`]: { body: detail() },
    });
    panel();
    await openFirst();
    choose("not_enrolled");
    fireEvent.change(dialog().getByLabelText(/Reason/), {
      target: { value: "not_pregnant" },
    });
    choose("closed");
    expect((dialog().getByLabelText(/Reason/) as HTMLSelectElement).value).toBe(
      ""
    );
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Choose the reason."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("tells her team the NGO reads a category only, and offers no free text", async () => {
    stubNgoApi(base);
    panel();
    await openFirst();
    expect(dialog().getByText(/The NGO reads a category only/)).toBeTruthy();
    expect(dialog().queryByRole("textbox")).toBeNull();
  });

  it("shows the server's sentence when it refuses the answer", async () => {
    stubNgoApi({
      ...base,
      [`POST ${LIST}r1/outcome/`]: {
        status: 409,
        body: {
          detail: "The referral was cancelled by the NGO.",
          code: "referral_closed",
        },
      },
    });
    panel();
    await openFirst();
    choose("closed");
    fireEvent.change(dialog().getByLabelText(/Reason/), {
      target: { value: "duplicate" },
    });
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "The referral was cancelled by the NGO."
    );
  });

  it("keeps the choices the server sent, even if they change", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}r1/`]: {
        body: detail({ outcome_choices: { ...CHOICES, closed: ["other"] } }),
      },
    });
    panel();
    await openFirst();
    choose("closed");
    const options = within(dialog().getByLabelText(/Reason/))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual(["Choose…", "Other"]);
  });
});
