import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi, type StubRoute } from "@/features/ngo/testing/stubNgoApi";

import NgoWizard from "./NgoWizard";

resetNgoTestState();

const area = (
  id: number,
  name: string,
  level: 1 | 2,
  parent: number | null
) => ({
  id,
  name,
  level,
  country_code: "PK",
  parent_id: parent,
});

/** The platform's own reference rows, as `/api/meta/admin-areas/` sends them. */
const AREAS: Record<string, unknown[]> = {
  "1:": [
    area(11, "Punjab", 1, null),
    area(12, "Islamabad Capital Territory", 1, null),
  ],
  "2:11": [area(112, "Lahore", 2, 11), area(113, "Multan", 2, 11)],
  "2:12": [area(121, "Islamabad", 2, 12)],
};

const SUBMIT = "POST /api/ngo-applications/";

function stubRegistration(submit?: StubRoute) {
  return stubNgoApi({
    "GET /api/meta/admin-areas/": (req) => ({
      body: {
        results:
          AREAS[
            `${req.search.get("level")}:${req.search.get("parent") ?? ""}`
          ] ?? [],
      },
    }),
    [SUBMIT]: submit ?? {
      status: 201,
      body: {
        id: "n1",
        status: "pending",
        name: "Helping Hands Foundation",
        email: "info@helpinghands.org",
        documents: ["registration_certificate", "authorization_letter"],
      },
    },
  });
}

/** The province list arrives from the server, so wait for it before choosing. */
async function chooseProvince(name: string) {
  const option = await screen.findByRole("option", { name });
  set(/province/i, (option as HTMLOptionElement).value);
}
async function chooseDistrict(name: string) {
  const option = await screen.findByRole("option", { name });
  set(/district/i, (option as HTMLOptionElement).value);
}

const byLabel = (re: RegExp) => screen.getByLabelText(re);
const set = (re: RegExp, value: string) =>
  fireEvent.change(byLabel(re), { target: { value } });
const next = () =>
  fireEvent.click(screen.getByRole("button", { name: /continue/i }));

const pdf = (name: string) =>
  new File(["%PDF-1.4 test"], name, { type: "application/pdf" });

/** The counter updates at once but the form fades in after; wait for the form. */
const onStep = async (n: number, firstField: RegExp) => {
  expect(await screen.findByText(`Step ${n} of 4`)).toBeTruthy();
  await screen.findByLabelText(firstField);
};

async function fillStep1() {
  set(/organization name/i, "Helping Hands Foundation");
  set(/official email/i, "info@helpinghands.org");
  set(/official phone/i, "+92 300 1234567");
  await chooseProvince("Punjab");
  await chooseDistrict("Lahore");
  set(/official address/i, "12 Canal Road, Lahore");
  fireEvent.click(await screen.findByRole("button", { name: "Punjab" }));
}

function fillStep2() {
  set(/registration authority/i, "Social Welfare Department");
  set(/registration type/i, "Voluntary Social Welfare Agency");
  set(/registration number/i, "SWD-1234");
  set(/registration date/i, "2020-01-15");
}

function fillStep3(container: HTMLElement) {
  set(/full name/i, "Sara Ali");
  set(/cnic/i, "3520212345671");
  set(/designation/i, "Director");
  fireEvent.change(document.getElementById("repEmail")!, {
    target: { value: "sara@helpinghands.org" },
  });
  set(/phone number/i, "03001234567");
  const inputs =
    container.querySelectorAll<HTMLInputElement>("input[type=file]");
  fireEvent.change(inputs[0], { target: { files: [pdf("registration.pdf")] } });
  fireEvent.change(inputs[1], {
    target: { files: [pdf("authorization.pdf")] },
  });
}

describe("NgoWizard", () => {
  it("uses the shared registration shell: four steps and a counter", () => {
    stubRegistration();
    renderWithClient(<NgoWizard />);
    for (const label of [
      "Organization",
      "Registration",
      "Representative",
      "Review",
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();
  });

  it("blocks step 1 until required fields validate", async () => {
    stubRegistration();
    renderWithClient(<NgoWizard />);
    next();
    expect(
      await screen.findByText("Organization name is required.")
    ).toBeTruthy();
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();
  });

  it("offers the server's provinces, and districts only for the one chosen", async () => {
    const { calls } = stubRegistration();
    renderWithClient(<NgoWizard />);
    const district = byLabel(/district/i) as HTMLSelectElement;
    expect(district.disabled).toBe(true);

    await chooseProvince("Islamabad Capital Territory");
    await waitFor(() => expect(district.disabled).toBe(false));
    expect(Array.from(district.options).map((o) => o.textContent)).toContain(
      "Islamabad"
    );
    expect(
      Array.from(district.options).map((o) => o.textContent)
    ).not.toContain("Lahore");
    const districtCall = calls.find((c) => c.search.get("level") === "2");
    expect(districtCall?.search.get("country")).toBe("PK");
    expect(districtCall?.search.get("parent")).toBe("12");
  });

  it("clears the district when the province changes", async () => {
    stubRegistration();
    renderWithClient(<NgoWizard />);
    await chooseProvince("Punjab");
    await chooseDistrict("Lahore");
    expect((byLabel(/district/i) as HTMLSelectElement).value).toBe("112");

    await chooseProvince("Islamabad Capital Territory");
    expect((byLabel(/district/i) as HTMLSelectElement).value).toBe("");
  });

  it("says so when the provinces cannot be loaded", async () => {
    stubNgoApi({
      "GET /api/meta/admin-areas/": { status: 500, body: {} },
    });
    renderWithClient(<NgoWizard />);
    expect(
      await screen.findByText(/provinces could not be loaded/i)
    ).toBeTruthy();
  });

  it("walks all four steps, requires documents and consent, then submits", async () => {
    const { calls } = stubRegistration();
    const { container } = renderWithClient(<NgoWizard />);

    await fillStep1();
    next();
    await onStep(2, /registration authority/i);

    fillStep2();
    next();
    await onStep(3, /full name/i);

    // Representative filled but no documents yet: cannot continue.
    set(/full name/i, "Sara Ali");
    set(/cnic/i, "3520212345671");
    set(/designation/i, "Director");
    fireEvent.change(document.getElementById("repEmail")!, {
      target: { value: "sara@helpinghands.org" },
    });
    set(/phone number/i, "03001234567");
    next();
    expect(
      await screen.findByText("Registration Certificate is required")
    ).toBeTruthy();
    expect(screen.getByText("Step 3 of 4")).toBeTruthy();

    fillStep3(container);
    next();
    expect(await screen.findByText("Step 4 of 4")).toBeTruthy();
    await screen.findByText("Check everything before you submit");

    // Review shows what was entered, with the formatted CNIC and file names.
    expect(screen.getByText("Helping Hands Foundation")).toBeTruthy();
    expect(screen.getByText("35202-1234567-1")).toBeTruthy();
    expect(screen.getByText(/registration\.pdf/)).toBeTruthy();

    // No consent, no submit.
    fireEvent.click(
      screen.getByRole("button", { name: /submit registration/i })
    );
    expect(
      await screen.findByText("Please confirm before submitting.")
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: /submit registration/i })
    );
    expect(
      await screen.findByText("Application submitted", {}, { timeout: 3000 })
    ).toBeTruthy();

    // What the server was sent: one multipart application, ids not names, one file per type.
    const sent = calls.filter((c) => c.method === "POST");
    expect(sent).toHaveLength(1);
    const form = sent[0].body as FormData;
    expect(form.get("name")).toBe("Helping Hands Foundation");
    expect(form.get("country_code")).toBe("PK");
    expect(form.get("admin1")).toBe("11");
    expect(form.get("admin2")).toBe("112");
    expect(form.get("rep_national_id")).toBe("35202-1234567-1");
    expect(form.get("declaration_accepted")).toBe("true");
    expect(JSON.parse(String(form.get("service_areas")))).toEqual([
      { admin1: 11, admin2: null },
    ]);
    expect((form.get("registration_certificate") as File).name).toBe(
      "registration.pdf"
    );
    expect((form.get("authorization_letter") as File).name).toBe(
      "authorization.pdf"
    );
    // No sign-in is involved: a public call with no credentials.
    expect(form.get("password")).toBeNull();
  }, 30_000);

  it("shows the server's refusal beside the field it is about, and lets her try again", async () => {
    stubRegistration({
      status: 400,
      body: { rep_email: ["That email already belongs to another account."] },
    });
    const { container } = renderWithClient(<NgoWizard />);
    await fillStep1();
    next();
    await onStep(2, /registration authority/i);
    fillStep2();
    next();
    await onStep(3, /full name/i);
    fillStep3(container);
    next();
    await screen.findByText("Check everything before you submit");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: /submit registration/i })
    );

    expect(
      await screen.findByText(
        "Representative email: That email already belongs to another account."
      )
    ).toBeTruthy();
    // Still on the review step with everything she entered.
    expect(screen.getByText("Step 4 of 4")).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /submit registration/i,
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
  }, 30_000);

  it("lets the reviewer go back to edit a section", async () => {
    stubRegistration();
    const { container } = renderWithClient(<NgoWizard />);
    await fillStep1();
    next();
    await onStep(2, /registration authority/i);
    fillStep2();
    next();
    await onStep(3, /full name/i);
    fillStep3(container);
    next();
    await screen.findByText("Check everything before you submit");

    fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await onStep(1, /organization name/i);
    expect((byLabel(/organization name/i) as HTMLInputElement).value).toBe(
      "Helping Hands Foundation"
    );
  }, 30_000);
});
