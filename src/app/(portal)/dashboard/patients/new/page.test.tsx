/**
 * Enrolment: the one screen where a wrong default can quietly hide risk.
 * "Unknown if it wasn't asked" is a named rule on the form itself — a
 * checkbox that turns "nobody asked" into "no" is exactly the failure
 * mode this project's own conventions call out. Consent is recorded as a
 * date but is no longer a hard gate on submission — the backend made it
 * optional at onboarding (patients/migrations/0012).
 */

import { RISK_FACTORS } from "@/features/patients/types";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import EnrolPatientPage from "./page";
import { usePortal } from "../../portal";
import {
  useClinicians,
  useEnrolPatient,
} from "@/features/patients/hooks/usePatients";
import { SessionExpiredError } from "@/core/api/authFetch";
import type { OrgSummary } from "@/features/portal/hooks/usePortalData";

const push = vi.fn();
const replace = vi.fn();
let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
  useSearchParams: () => searchParams,
}));
const joinRequestData = vi.fn();
vi.mock("@/features/join-requests/hooks/useJoinRequests", () => ({
  useJoinRequest: () => ({ data: joinRequestData() }),
}));
const referralData = vi.fn();
const referralAskedFor = vi.fn();
vi.mock("@/features/community-referrals/hooks", () => ({
  useReferral: (id: string | null) => {
    referralAskedFor(id);
    return {
      data: id ? referralData() : undefined,
      isPending: false,
      isError: false,
    };
  },
}));
// The panel has its own tests; here it is a stub whose buttons make the page do what the real one would.
const prefill = vi.hoisted(() => ({ patch: {} as Record<string, unknown> }));
vi.mock("@/features/document-prefill/components/PrefillPanel", () => ({
  PrefillPanel: (props: {
    purpose: string;
    current: Record<string, string>;
    keep: boolean;
    onApply: (patch: unknown) => void;
    onKeep: (keep: boolean) => void;
    onDocument: (id: string) => void;
  }) => (
    <section data-testid={`prefill-${props.purpose}`}>
      <span data-testid={`current-${props.purpose}`}>
        {JSON.stringify(props.current)}
      </span>
      <button type="button" onClick={() => props.onApply(prefill.patch)}>
        {`apply ${props.purpose}`}
      </button>
      <button type="button" onClick={() => props.onKeep(!props.keep)}>
        {`keep ${props.purpose}: ${props.keep ? "on" : "off"}`}
      </button>
      <button
        type="button"
        onClick={() => props.onDocument(`doc-${props.purpose}`)}
      >
        {`document ${props.purpose}`}
      </button>
    </section>
  ),
}));
vi.mock("../../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/features/patients/hooks/usePatients", () => ({
  useClinicians: vi.fn(),
  useEnrolPatient: vi.fn(),
}));

const mockedUsePortal = vi.mocked(usePortal);
const mockedUseClinicians = vi.mocked(useClinicians);
const mockedUseEnrolPatient = vi.mocked(useEnrolPatient);

afterEach(() => {
  prefill.patch = {};
  searchParams = new URLSearchParams();
  joinRequestData.mockReset();
  referralData.mockReset();
  referralAskedFor.mockReset();
  cleanup();
  vi.clearAllMocks();
});

function setup({
  clinicians = [
    { id: "c1", full_name: "Dr. Sana Iqbal", role_code: "provider" },
  ],
  mutateAsync = vi.fn().mockResolvedValue({ id: "p1" }),
}: {
  clinicians?: { id: string; full_name: string; role_code: string }[];
  mutateAsync?: ReturnType<typeof vi.fn>;
} = {}) {
  mockedUsePortal.mockReturnValue({
    org: { name: "Nur Care Maternity" } as OrgSummary,
  } as unknown as ReturnType<typeof usePortal>);
  mockedUseClinicians.mockReturnValue({
    data: clinicians,
  } as unknown as ReturnType<typeof useClinicians>);
  mockedUseEnrolPatient.mockReturnValue({
    mutateAsync,
    isPending: false,
  } as unknown as ReturnType<typeof useEnrolPatient>);
  return { mutateAsync };
}

/**
 * The generic Field wrapper renders its label as a plain sibling of the
 * input, not an associated <label for>, so getByLabelText can't reach
 * these — a real accessibility gap, flagged separately rather than fixed
 * here. This walks from the label text to the control beside it instead.
 *
 * Scoped to the form panel (data-testid="enroll-form-panel"), not the whole
 * page: the live preview beside the form repeats the same label text
 * ("First name", "Last name", ...) next to its own read-only values, so an
 * unscoped query matches both and throws on ambiguity.
 */
function fieldInput(labelPattern: RegExp): HTMLElement {
  const panel = screen.getByTestId("enroll-form-panel");
  const label = within(panel).getByText(labelPattern);
  const control = label.parentElement?.querySelector("input, select, textarea");
  if (!control)
    throw new Error(`No control found next to label ${labelPattern}`);
  return control as HTMLElement;
}

const ADDRESS = {
  address_line1: "House 12, Street 4",
  address_line2: "F-7",
  city: "Islamabad",
  state: "ICT",
  postal_code: "44000",
  country: "Pakistan",
};

function fillAddress() {
  fireEvent.change(fieldInput(/^Address line 1/), {
    target: { value: ADDRESS.address_line1 },
  });
  fireEvent.change(fieldInput(/^Address line 2/), {
    target: { value: ADDRESS.address_line2 },
  });
  fireEvent.change(fieldInput(/^City/), { target: { value: ADDRESS.city } });
  fireEvent.change(fieldInput(/^State/), { target: { value: ADDRESS.state } });
  fireEvent.change(fieldInput(/^Postal code/), {
    target: { value: ADDRESS.postal_code },
  });
  fireEvent.change(fieldInput(/^Country/), {
    target: { value: ADDRESS.country },
  });
}

function fillRequired() {
  fireEvent.change(fieldInput(/^First name/), {
    target: { value: "Ayesha" },
  });
  // Strict onboarding: the backend requires a date of birth and one
  // emergency contact (name and phone) once its flag is on.
  fireEvent.change(fieldInput(/^Date of birth/), {
    target: { value: "1996-03-14" },
  });
  fireEvent.change(fieldInput(/^Emergency contact/), {
    target: { value: "Sana Khan" },
  });
  fireEvent.change(fieldInput(/^Their phone/), {
    target: { value: "03001234567" },
  });
  fillAddress();
}

/** The booking-visit labs on the Pregnancy step (required with a pregnancy). */
function fillLabs() {
  fireEvent.change(fieldInput(/^Hemoglobin \(g\/dL\)/), {
    target: { value: "11.5" },
  });
  fireEvent.change(fieldInput(/^Blood glucose \(mg\/dL\)/), {
    target: { value: "92" },
  });
}

function checkConsent() {
  fireEvent.click(screen.getByLabelText(/has consented to MomCare/));
}

/** Steps through the wizard — Identity & Contact is step one, so each call
 *  advances one step past it. Navigation itself is never gated on a step's
 *  own fields being filled; only the final submit validates. */
function clickContinue() {
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
}

describe("EnrolPatientPage", () => {
  it("defaults every risk factor to Unknown, never No — nobody asked is not the same as no", () => {
    setup();
    render(<EnrolPatientPage />);
    clickContinue(); // Identity & Contact -> Pregnancy & Care Team

    const unknownButtons = screen
      .getAllByRole("button", { pressed: true })
      .filter((b) => b.textContent === "Unknown");
    // Every risk factor (11 since review batch 42), all on the pressed "Unknown" segment.
    expect(unknownButtons.length).toBe(RISK_FACTORS.length);
  });

  it("submits without consent being checked — it's optional, not a gate, since the backend rebuild", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue(); // Identity & Contact -> Pregnancy & Care Team
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue(); // -> Consent
    const submit = screen.getByRole("button", {
      name: /Enrol patient/,
    }) as HTMLButtonElement;
    expect(submit.disabled).toBe(false);

    fireEvent.click(submit);

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    expect(mutateAsync.mock.calls[0][0].consent_date).toBeNull();
  });

  it("sends today's date when consent is checked", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    checkConsent();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    // The hospital's own calendar, not UTC's: before 5 AM in Pakistan the UTC
    // date is still yesterday, and her consent was stored a day early (11 Dec 2026).
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    expect(mutateAsync.mock.calls[0][0].consent_date).toBe(today);
  });

  it("sends the six address fields with the patient", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    expect(mutateAsync.mock.calls[0][0]).toMatchObject(ADDRESS);
  });

  it("refuses to submit with any address field empty, and goes back to that step", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    fireEvent.change(fieldInput(/^City/), { target: { value: "" } });
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await screen.findByText(/City is required/);
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("does not let digits into a name, and refuses a name that is only digits", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    fireEvent.change(fieldInput(/^First name/), { target: { value: "123" } });
    // Digits never reach the field in the first place.
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe("");

    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await screen.findByText(/First name is required/);
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("strips letters from phone numbers and digits from names as they are typed", () => {
    setup();
    render(<EnrolPatientPage />);

    fireEvent.change(fieldInput(/^First name/), {
      target: { value: "Ay3sha#" },
    });
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe("Aysha");

    fireEvent.change(fieldInput(/^Phone/), { target: { value: "03a00-12b" } });
    expect((fieldInput(/^Phone/) as HTMLInputElement).value).toBe("0300-12");
  });

  it("flags a mistake as soon as the user leaves the field", async () => {
    setup();
    render(<EnrolPatientPage />);

    // Looked up once: an error message that starts with "Phone" would
    // otherwise match the label query too.
    const phone = fieldInput(/^Phone/);
    const first = fieldInput(/^First name/);

    fireEvent.change(phone, { target: { value: "123" } });
    expect(screen.queryByText(/7 to 15 digits/)).toBeNull();
    fireEvent.blur(phone);
    expect(await screen.findByText(/7 to 15 digits/)).toBeTruthy();

    // A required field left empty
    fireEvent.blur(first);
    expect(await screen.findByText(/First name is required/)).toBeTruthy();
  });

  it("opens pre-filled from a join request and sends it so saving approves it", async () => {
    searchParams = new URLSearchParams("request=req-1");
    joinRequestData.mockReturnValue({
      id: "req-1",
      profile: {
        first_name: "Mariam",
        last_name: "Bibi",
        phone: "03001234567",
        date_of_birth: "1996-03-14",
        emergency_contact_name: "Sana Khan",
        emergency_contact_phone: "03007654321",
        national_id: "61101-1234567-8",
        address_line1: "House 12, Street 4",
        address_line2: "F-7",
        city: "Islamabad",
        state: "ICT",
        postal_code: "44000",
        country: "Pakistan",
      },
    });
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe(
      "Mariam"
    );
    expect((fieldInput(/^City/) as HTMLInputElement).value).toBe("Islamabad");

    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    expect(mutateAsync.mock.calls[0][0]).toMatchObject({
      join_request: "req-1",
      first_name: "Mariam",
      national_id: "61101-1234567-8",
    });
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty("gender");
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty("cnic");
  });

  const REFERRAL = {
    id: "ref-1",
    status: "sent",
    status_label: "Sent",
    ngo: { name: "Hope Health Trust", phone: null },
    prefill: {
      first_name: "Amna",
      last_name: "Bibi",
      phone: "03017654321",
      date_of_birth: "2002-03-04",
      community_referral: "ref-1",
    },
  };

  /** Everything the form still needs once a referral has filled in her name, phone and birth date. */
  function fillTheRest() {
    fireEvent.change(fieldInput(/^Emergency contact/), {
      target: { value: "Sana Khan" },
    });
    fireEvent.change(fieldInput(/^Their phone/), {
      target: { value: "03001234567" },
    });
    fillAddress();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
  }

  it("opens pre-filled from a community referral and sends it so saving tells the NGO", async () => {
    searchParams = new URLSearchParams("referral=ref-1");
    referralData.mockReturnValue(REFERRAL);
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    expect(referralAskedFor).toHaveBeenCalledWith("ref-1");
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe("Amna");
    expect((fieldInput(/^Last name/) as HTMLInputElement).value).toBe("Bibi");
    expect((fieldInput(/^Date of birth/) as HTMLInputElement).value).toBe(
      "2002-03-04"
    );
    expect(
      screen.getByText(/This woman was referred by Hope Health Trust/)
    ).toBeTruthy();

    fillTheRest();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const sent = mutateAsync.mock.calls[0][0];
    expect(sent).toMatchObject({
      community_referral: "ref-1",
      first_name: "Amna",
      date_of_birth: "2002-03-04",
    });
    expect(sent).not.toHaveProperty("join_request");
  });

  it("never copies the NGO's own measurements into the first visit", () => {
    searchParams = new URLSearchParams("referral=ref-1");
    referralData.mockReturnValue({
      ...REFERRAL,
      summary: {
        screening: {
          values: { systolic_bp: 152, hemoglobin: 9.4, blood_glucose: 140 },
        },
      },
    });
    setup();
    render(<EnrolPatientPage />);

    expect(
      screen.getByText(/What the NGO measured is not copied in/)
    ).toBeTruthy();
    clickContinue(); // -> Pregnancy & Care Team, where the first-visit labs are
    expect(
      (fieldInput(/^Hemoglobin \(g\/dL\)/) as HTMLInputElement).value
    ).toBe("");
    expect(
      (fieldInput(/^Blood glucose \(mg\/dL\)/) as HTMLInputElement).value
    ).toBe("");
  });

  it("does not link a referral that is no longer open, and says so", async () => {
    searchParams = new URLSearchParams("referral=ref-1");
    referralData.mockReturnValue({
      ...REFERRAL,
      status: "enrolled",
      status_label: "Enrolled",
    });
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    expect(
      screen.getByText(/already enrolled, so it will not be linked/)
    ).toBeTruthy();
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe("");
    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    expect(mutateAsync.mock.calls[0][0]).not.toHaveProperty(
      "community_referral"
    );
  });

  it("lets a join request win over a referral in the same address, and never asks for the referral", () => {
    searchParams = new URLSearchParams("request=req-1&referral=ref-1");
    joinRequestData.mockReturnValue({
      id: "req-1",
      profile: { first_name: "Mariam" },
    });
    referralData.mockReturnValue(REFERRAL);
    setup();
    render(<EnrolPatientPage />);

    expect(referralAskedFor).toHaveBeenCalledWith(null);
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe(
      "Mariam"
    );
    expect(screen.queryByText(/This woman was referred by/)).toBeNull();
  });

  it("refuses to submit without a dating source when recording a pregnancy", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue(); // Pregnancy & Care Team — leave dates blank
    fillLabs();
    clickContinue(); // Consent — the only step the submit button renders on
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await screen.findByText(
      /last menstrual period or an estimated delivery date/
    );
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("skips the dating requirement entirely when not recording a pregnancy now", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const payload = mutateAsync.mock.calls[0][0];
    expect(payload.pregnancy).toBeUndefined();
  });

  it("sends the first-visit labs with the pregnancy", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.change(fieldInput(/^Last menstrual period/), {
      target: { value: "2026-06-01" },
    });
    fillLabs();
    fireEvent.change(fieldInput(/^When was the glucose taken/), {
      target: { value: "fasting" },
    });
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const payload = mutateAsync.mock.calls[0][0];
    expect(payload.first_visit_labs).toEqual({
      hemoglobin: 11.5,
      blood_glucose: 92,
      glucose_context: "fasting",
    });
    expect(payload.date_of_birth).toBe("1996-03-14");
  });

  it("refuses a pregnancy without the first-visit labs, and shows why", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.change(fieldInput(/^Last menstrual period/), {
      target: { value: "2026-06-01" },
    });
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await screen.findByText(/Please correct the highlighted fields/);
    expect(screen.getByText(/Hemoglobin is required/)).toBeTruthy();
    expect(screen.getByText(/Blood glucose is required/)).toBeTruthy();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("refuses to submit without a date of birth or an emergency contact", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fireEvent.change(fieldInput(/^First name/), {
      target: { value: "Ayesha" },
    });
    fillAddress();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await screen.findByText(/Please correct the highlighted fields/);
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("only sends an EDD the user actually typed, letting the server derive it otherwise", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.change(fieldInput(/^Last menstrual period/), {
      target: { value: "2026-06-01" },
    });
    fillLabs();
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const payload = mutateAsync.mock.calls[0][0];
    expect(payload.pregnancy.lmp).toBe("2026-06-01");
    expect(payload.pregnancy.edd).toBeNull();
  });

  it("sends the risk factors flat on the pregnancy object, unknown included", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.change(fieldInput(/^Last menstrual period/), {
      target: { value: "2026-06-01" },
    });

    fillLabs();
    const group = screen.getByRole("group", { name: "Chronic hypertension" });
    const yesInGroup = group.querySelector(
      "button[aria-pressed]:first-child"
    ) as HTMLElement;
    fireEvent.click(yesInGroup);

    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    const payload = mutateAsync.mock.calls[0][0];
    // Flat on `pregnancy` itself — no nested `risk_factors` object any more.
    expect(payload.pregnancy.risk_factors).toBeUndefined();
    expect(payload.pregnancy.chronic_hypertension).toBe("yes");
    expect(payload.pregnancy.diabetes).toBe("unknown");
  });

  it("warns when no provider is assigned, since nobody would be the accountable lead", () => {
    setup();
    render(<EnrolPatientPage />);
    clickContinue();
    screen.getByText(/Without a provider, nobody is the accountable lead/);
  });

  it("clears the no-provider warning once one is selected", () => {
    setup();
    render(<EnrolPatientPage />);
    clickContinue();

    fireEvent.change(screen.getByLabelText("Provider"), {
      target: { value: "c1" },
    });
    expect(
      screen.queryByText(/Without a provider, nobody is the accountable lead/)
    ).toBeNull();
  });

  it("only lists staff whose role matches each care-team slot", () => {
    setup({
      clinicians: [
        { id: "c1", full_name: "Dr. Sana Iqbal", role_code: "provider" },
        { id: "c2", full_name: "Nurse Bilal", role_code: "nurse" },
      ],
    });
    render(<EnrolPatientPage />);
    clickContinue();

    const providerSelect = screen.getByLabelText(
      "Provider"
    ) as HTMLSelectElement;
    const nurseSelect = screen.getByLabelText("Nurse") as HTMLSelectElement;
    expect(
      Array.from(providerSelect.options).map((o) => o.textContent)
    ).toEqual(["Not assigned yet", "Dr. Sana Iqbal"]);
    expect(Array.from(nurseSelect.options).map((o) => o.textContent)).toEqual([
      "Not assigned yet",
      "Nurse Bilal",
    ]);
  });

  it("tells the hospital to add staff first when none exist yet", () => {
    setup({ clinicians: [] });
    render(<EnrolPatientPage />);
    clickContinue();
    screen.getByText(/No clinical staff have joined yet/);
  });

  it("navigates to the new patient's page on success", async () => {
    setup();
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() =>
      expect(push).toHaveBeenCalledWith("/dashboard/patients/p1?enrolled=1")
    );
  });

  it("sends an expired session to login rather than showing a generic error", async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new SessionExpiredError());
    setup({ mutateAsync });
    render(<EnrolPatientPage />);

    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));

    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/login?expired=1")
    );
  });
});

describe("EnrolPatientPage: pre-fill from a photo of her documents", () => {
  const panel = (purpose: string) => screen.getByTestId(`prefill-${purpose}`);
  const press = (purpose: string, name: RegExp | string) =>
    fireEvent.click(within(panel(purpose)).getByText(name));
  const noPatch = { form: {}, pregnancy: {}, labs: {}, risk: {} };

  it("shows the ID panel on the identity step and the record panel on the pregnancy step, both kept mounted", () => {
    setup();
    render(<EnrolPatientPage />);
    expect(panel("id_document").parentElement?.hidden).toBe(false);
    expect(panel("pregnancy_record").parentElement?.hidden).toBe(true);
    clickContinue();
    expect(panel("id_document").parentElement?.hidden).toBe(true);
    expect(panel("pregnancy_record").parentElement?.hidden).toBe(false);
  });

  it("tells the panel what the form holds now, by the reader's own keys", () => {
    setup();
    render(<EnrolPatientPage />);
    fireEvent.change(fieldInput(/^First name/), {
      target: { value: "Ayesha" },
    });
    fireEvent.change(fieldInput(/^Date of birth/), {
      target: { value: "1996-03-14" },
    });
    const current = JSON.parse(
      screen.getByTestId("current-id_document").textContent ?? "{}"
    );
    expect(current.first_name).toBe("Ayesha");
    expect(current.date_of_birth).toBe("1996-03-14");
  });

  it("puts the ticked identity values on the form through the same filters as typing", () => {
    setup();
    prefill.patch = {
      ...noPatch,
      form: {
        first_name: "Ay3sha",
        date_of_birth: "1994-04-12",
        blood_group: "O+",
        address_line1: "House 4, Gulshan",
      },
    };
    render(<EnrolPatientPage />);
    press("id_document", "apply id_document");
    expect((fieldInput(/^First name/) as HTMLInputElement).value).toBe("Aysha");
    expect((fieldInput(/^Date of birth/) as HTMLInputElement).value).toBe(
      "1994-04-12"
    );
    expect((fieldInput(/^Blood group/) as HTMLSelectElement).value).toBe("O+");
    expect((fieldInput(/^Address line 1/) as HTMLInputElement).value).toBe(
      "House 4, Gulshan"
    );
  });

  it("clears a complaint about a field once a value arrives for it", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);
    fillRequired();
    fireEvent.change(fieldInput(/^City/), { target: { value: "" } });
    fireEvent.blur(fieldInput(/^City/));
    await screen.findByText(/City is required/);
    prefill.patch = { ...noPatch, form: { city: "Lahore" } };
    press("id_document", "apply id_document");
    expect(screen.queryByText(/City is required/)).toBeNull();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("clears a complaint about a first-visit value once a value arrives for it", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);
    fillRequired();
    clickContinue();
    fireEvent.change(fieldInput(/^Last menstrual period/), {
      target: { value: "2026-06-01" },
    });
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));
    await screen.findByText(/Hemoglobin is required/);
    expect(screen.getByText(/Blood glucose is required/)).toBeTruthy();
    prefill.patch = {
      ...noPatch,
      labs: { hemoglobin: "10.8", blood_glucose: "92" },
    };
    press("pregnancy_record", "apply pregnancy_record");
    expect(screen.queryByText(/Hemoglobin is required/)).toBeNull();
    expect(screen.queryByText(/Blood glucose is required/)).toBeNull();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("puts record values in the pregnancy section and turns it on if it was off", () => {
    setup();
    prefill.patch = {
      form: { blood_group: "A-" },
      pregnancy: {
        lmp: "2026-09-01",
        edd: "2027-06-08",
        edd_source: "ultrasound",
        gravida: "3",
        para: "2",
      },
      labs: {
        hemoglobin: "10.8",
        blood_glucose: "92",
        glucose_context: "fasting",
      },
      risk: { previous_c_section: "yes", diabetes: "no" },
    };
    render(<EnrolPatientPage />);
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    expect(
      (screen.getByLabelText("Record a pregnancy now") as HTMLInputElement)
        .checked
    ).toBe(false);
    press("pregnancy_record", "apply pregnancy_record");

    expect(
      (screen.getByLabelText("Record a pregnancy now") as HTMLInputElement)
        .checked
    ).toBe(true);
    const lmpLabel = within(
      screen.getByTestId("enroll-form-panel")
    ).getAllByText(/^Last menstrual period$/)[0];
    expect(
      (lmpLabel.parentElement?.querySelector("input") as HTMLInputElement).value
    ).toBe("2026-09-01");
    expect(
      (fieldInput(/^How was this date determined/) as HTMLSelectElement).value
    ).toBe("ultrasound");
    expect(
      (fieldInput(/^Estimated delivery date/) as HTMLInputElement).value
    ).toBe("2027-06-08");
    expect((fieldInput(/^Gravida/) as HTMLInputElement).value).toBe("3");
    expect((fieldInput(/^Para/) as HTMLInputElement).value).toBe("2");
    expect(
      (fieldInput(/^Hemoglobin \(g\/dL\)/) as HTMLInputElement).value
    ).toBe("10.8");
    expect(
      (fieldInput(/^Blood glucose \(mg\/dL\)/) as HTMLInputElement).value
    ).toBe("92");
    expect(
      (fieldInput(/^When was the glucose taken/) as HTMLSelectElement).value
    ).toBe("fasting");
    const answer = (group: string) =>
      within(screen.getByRole("group", { name: group }))
        .getAllByRole("button", { pressed: true })
        .map((b) => b.textContent);
    expect(answer("Previous C-section")).toEqual(["Yes"]);
    expect(answer("Diabetes")).toEqual(["No"]);
    // A history item the record did not mention stays Unknown, never No.
    expect(answer("Chronic hypertension")).toEqual(["Unknown"]);
  });

  it("does not switch the pregnancy section on for identity values alone", () => {
    setup();
    prefill.patch = { ...noPatch, form: { first_name: "Ayesha" } };
    render(<EnrolPatientPage />);
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    press("pregnancy_record", "apply pregnancy_record");
    expect(
      (screen.getByLabelText("Record a pregnancy now") as HTMLInputElement)
        .checked
    ).toBe(false);
  });

  async function enrolWith(mutateAsync: ReturnType<typeof vi.fn>) {
    fillRequired();
    clickContinue();
    fireEvent.click(screen.getByLabelText("Record a pregnancy now")); // off
    clickContinue();
    fireEvent.click(screen.getByRole("button", { name: /Enrol patient/ }));
    await vi.waitFor(() => expect(mutateAsync).toHaveBeenCalled());
    return mutateAsync.mock.calls[0][0];
  }

  it("sends the stored files with the enrolment, and her answer about keeping a copy", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);
    press("id_document", "document id_document");
    press("pregnancy_record", "document pregnancy_record");
    press("id_document", /keep id_document/);
    const payload = await enrolWith(mutateAsync);
    expect(payload.documents).toEqual([
      "doc-id_document",
      "doc-pregnancy_record",
    ]);
    expect(payload.document_storage_consent).toBe(true);
  });

  it("sends keep-a-copy as false unless it was ticked, so the server deletes the files", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);
    press("id_document", "document id_document");
    const payload = await enrolWith(mutateAsync);
    expect(payload.documents).toEqual(["doc-id_document"]);
    expect(payload.document_storage_consent).toBe(false);
  });

  it("sends neither key when no document was read", async () => {
    const { mutateAsync } = setup();
    render(<EnrolPatientPage />);
    const payload = await enrolWith(mutateAsync);
    expect("documents" in payload).toBe(false);
    expect("document_storage_consent" in payload).toBe(false);
  });

  it("keeps one answer about keeping a copy for both panels", () => {
    setup();
    render(<EnrolPatientPage />);
    press("pregnancy_record", /keep pregnancy_record/);
    expect(
      within(panel("id_document")).getByText("keep id_document: on")
    ).toBeTruthy();
  });
});
