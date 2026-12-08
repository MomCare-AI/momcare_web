import { useQuery } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiRequest } from "@/core/api/request";
import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { useStaffList } from "@/features/staff/hooks/useStaff";

import type { ImportJob } from "../types";
import {
  BAD,
  CLEAN,
  CLEAN_PATIENTS,
  EXPIRED,
  RAN_PARTIAL,
  RAN_STAFF,
  TEMPLATES,
  ZONE,
} from "../testing/bulkImport";
import { BulkImportPage } from "./BulkImportPage";

resetNgoTestState();

const BASE = "/api/bulk-imports/";
const base = {
  [`GET ${BASE}templates/`]: { body: TEMPLATES },
  [`GET ${BASE}`]: { body: page([]) },
};

const view = (extra?: React.ReactNode) =>
  renderWithClient(
    <>
      <BulkImportPage zone={ZONE} />
      {extra}
    </>
  );
const dialog = () => within(screen.getByRole("dialog"));
const posts = (calls: { method: string; pathname: string; body: unknown }[]) =>
  calls.filter((c) => c.method === "POST");
const fileInput = () =>
  screen.getByLabelText(/The CSV file/) as HTMLInputElement;
const choose = (file: File) =>
  fireEvent.change(fileInput(), { target: { files: [file] } });
const csv = (name = "staff.csv", content = "email,role_code\n") =>
  new File([content], name, { type: "text/csv" });
const check = () =>
  fireEvent.click(screen.getByRole("button", { name: "Check the file" }));

/** Downloads: the browser's save is replaced by a record of what it was asked to save. */
let saved: string[] = [];
beforeEach(() => {
  saved = [];
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn(() => "blob:test"),
      revokeObjectURL: vi.fn(),
    })
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    saved.push(this.download);
  });
});
afterEach(() => vi.restoreAllMocks());

describe("the upload form", () => {
  it("lists the columns of the chosen kind, marks the required ones and says what each holds", async () => {
    stubNgoApi(base);
    view();
    const email = await screen.findByText("email");
    expect(email.closest("li")?.textContent).toBe(
      "email (required): Their work email: the invitation goes there, and it is their sign-in."
    );
    expect(screen.getByText("first_name").closest("li")?.textContent).toBe(
      "first_name (optional): First name."
    );
    expect(screen.queryByText("mrn")).toBeNull();
    fireEvent.change(screen.getByLabelText("What the file holds"), {
      target: { value: "patients" },
    });
    expect(screen.getByText("mrn").closest("li")?.textContent).toContain(
      "mrn (optional)"
    );
    expect(
      screen.getByText("country_code").closest("li")?.textContent
    ).toContain("country_code (required)");
    expect(screen.queryByText("role_code")).toBeNull();
  });

  it("says the limits and the server's standing notes, in its own words", async () => {
    stubNgoApi(base);
    view();
    expect(
      await screen.findByText(
        /A CSV file saved as UTF-8 \(a byte-order mark is fine\), at most 200 rows and 1 MB\./
      )
    ).toBeTruthy();
    expect(screen.getByText(/separate them with “;”/)).toBeTruthy();
    for (const n of TEMPLATES.notes) expect(screen.getByText(n)).toBeTruthy();
    expect(
      screen.getByText(
        "The file is checked first. Nothing is created until you run a file with no errors."
      )
    ).toBeTruthy();
  });

  it("downloads the template of the chosen kind", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}templates/staff/`]: { body: {} },
      [`GET ${BASE}templates/patients/`]: { body: {} },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Download the template" })
    );
    await waitFor(() => expect(saved).toEqual(["momcare-staff-template.csv"]));
    expect(calls.some((c) => c.pathname === `${BASE}templates/staff/`)).toBe(
      true
    );
    fireEvent.change(screen.getByLabelText("What the file holds"), {
      target: { value: "patients" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Download the template" })
    );
    await waitFor(() =>
      expect(saved).toEqual([
        "momcare-staff-template.csv",
        "momcare-patients-template.csv",
      ])
    );
    expect(calls.some((c) => c.pathname === `${BASE}templates/patients/`)).toBe(
      true
    );
  });

  it("says why the template could not be downloaded", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}templates/staff/`]: {
        status: 403,
        body: { detail: "Hospital administrators only." },
      },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Download the template" })
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Hospital administrators only."
    );
    expect(saved).toEqual([]);
  });

  it("refuses a missing, mis-named, empty or oversized file before sending anything", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await screen.findByText("email");
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Choose the CSV file."
    );
    choose(csv("staff.xlsx"));
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The file must be a CSV file (its name ends in .csv)."
    );
    choose(csv("staff.csv", ""));
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The file is empty."
    );
    const big = csv("big.csv");
    Object.defineProperty(big, "size", { value: 1024 * 1024 + 1 });
    choose(big);
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The file is larger than 1 MB; split it into smaller files."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("forgets a refusal as soon as another file is chosen", async () => {
    stubNgoApi(base);
    view();
    await screen.findByText("email");
    check();
    await screen.findByRole("alert");
    choose(csv());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sends the kind and the file, then opens what the check found", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: CLEAN },
      [`GET ${BASE}j1/`]: { body: CLEAN },
    });
    view();
    await screen.findByText("email");
    choose(csv("new-staff.csv"));
    check();
    expect(
      await screen.findByText("3 rows: every one without a problem.")
    ).toBeTruthy();
    const form = posts(calls)[0].body as FormData;
    expect(form.get("kind")).toBe("staff");
    expect((form.get("file") as File).name).toBe("new-staff.csv");
    expect(posts(calls)).toHaveLength(1);
    // The chosen file is let go once it is sent.
    expect(fileInput().value).toBe("");
  });

  it("sends the kind that is chosen, not always staff", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: CLEAN_PATIENTS },
      [`GET ${BASE}j6/`]: { body: CLEAN_PATIENTS },
    });
    view();
    await screen.findByText("email");
    fireEvent.change(screen.getByLabelText("What the file holds"), {
      target: { value: "patients" },
    });
    choose(csv("women.csv"));
    check();
    await screen.findByText("1 row: every one without a problem.");
    expect((posts(calls)[0].body as FormData).get("kind")).toBe("patients");
  });

  it("shows the server's sentence when it cannot read the file, and opens nothing", async () => {
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: {
        status: 400,
        body: {
          file: ["Missing required column(s): email."],
          code: "missing_columns",
        },
      },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Missing required column(s): email."
    );
    expect(screen.queryByText(/Result of the check/)).toBeNull();
  });

  it("holds the button while the file is being checked", async () => {
    stubNgoApi(base);
    view();
    await screen.findByText("email");
    choose(csv());
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    check();
    const busy = await screen.findByRole("button", { name: "Checking…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("a checked file", () => {
  const open = async (job = CLEAN, extra: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: job },
      [`GET ${BASE}${job.id}/`]: { body: job },
      ...extra,
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    await screen.findByText(/Result of the check/);
    return stub;
  };

  it("names the file, its kind, its stage and when it was uploaded on the hospital's clock", async () => {
    await open();
    expect(
      screen.getByRole("heading", { name: "Staff invitations · new-staff.csv" })
    ).toBeTruthy();
    expect(screen.getByText("Checked: ready to run")).toBeTruthy();
    expect(screen.getByText(/Uploaded Tue 8 Dec, 13:00/)).toBeTruthy();
  });

  it("says a clean file has no problem and offers to run it, saying how long the file is kept", async () => {
    await open();
    expect(screen.getByText("No row has a problem.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Run the import" })).toBeTruthy();
    expect(
      screen.getByText(
        /The checked file is kept until .+; after that it has to be uploaded again\./
      )
    ).toBeTruthy();
    expect(screen.queryByText(/Nothing was created\. Fix the rows/)).toBeNull();
  });

  it("lists only the rows with a problem, each message under its column, and offers no run", async () => {
    await open(BAD);
    expect(
      screen.getByText("3 rows: 1 without a problem, 2 to fix.")
    ).toBeTruthy();
    const r3 = screen.getByRole("article", { name: "Row 3" });
    expect(within(r3).getByText("Needs fixing")).toBeTruthy();
    expect(
      within(r3).getByText("email: Enter a valid email address.")
    ).toBeTruthy();
    expect(
      within(r3).getByText(
        "role_code: Choose one of: provider, nurse, care_manager, hospital_admin."
      )
    ).toBeTruthy();
    expect(
      within(screen.getByRole("article", { name: "Row 4" })).getByText(
        "This email already belongs to an account."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("article", { name: "Row 2" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Run the import" })).toBeNull();
    expect(
      screen.getByText(
        "Nothing was created. Fix the rows above in your file and upload it again."
      )
    ).toBeTruthy();
  });

  it("shows the rows without a problem too, when asked", async () => {
    await open(BAD);
    fireEvent.click(
      screen.getByLabelText("Show the rows without a problem too")
    );
    const r2 = screen.getByRole("article", { name: "Row 2" });
    expect(within(r2).getByText("No problem")).toBeTruthy();
    fireEvent.click(
      screen.getByLabelText("Show the rows without a problem too")
    );
    expect(screen.queryByRole("article", { name: "Row 2" })).toBeNull();
  });

  it("says plainly that the report holds no values from the file", async () => {
    await open(BAD);
    expect(
      screen.getByText(
        "The report holds row numbers and messages only, never a name, number or address from your file."
      )
    ).toBeTruthy();
  });

  it("will not run a file whose kept copy has expired, and says to upload it again", async () => {
    await open(EXPIRED);
    expect(
      screen.getByText(
        "The checked file has expired. Upload it again to run it."
      )
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Run the import",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.queryByText(/is kept until/)).toBeNull();
  });

  it("downloads the report of this import", async () => {
    const { calls } = await open(BAD, {
      [`GET ${BASE}j2/report/`]: { body: {} },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Download the report" })
    );
    await waitFor(() =>
      expect(saved).toEqual(["momcare-import-j2-report.csv"])
    );
    expect(calls.some((c) => c.pathname === `${BASE}j2/report/`)).toBe(true);
  });

  it("says why the report could not be downloaded", async () => {
    await open(BAD, {
      [`GET ${BASE}j2/report/`]: {
        status: 404,
        body: { detail: "Import not found." },
      },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Download the report" })
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Import not found."
    );
  });

  it("closes the panel without losing the import from the list", async () => {
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText(/Result of the check/)).toBeNull();
  });

  it("says why an import could not be read", async () => {
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: CLEAN },
      [`GET ${BASE}j1/`]: {
        status: 404,
        body: { detail: "Import not found." },
      },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("alert")
          .some((a) => a.textContent === "Import not found.")
      ).toBe(true)
    );
  });
});

describe("running a checked file", () => {
  const run = async (
    job = CLEAN,
    result = RAN_STAFF,
    extra: Record<string, unknown> = {},
    probe?: React.ReactNode
  ) => {
    // The run answers with the same import, now run: the same id.
    const ran = { ...result, id: job.id };
    let current = job;
    const stub = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: job },
      [`GET ${BASE}${job.id}/`]: () => ({ body: current }),
      [`POST ${BASE}${job.id}/run/`]: () => {
        current = ran;
        return { body: ran };
      },
      ...extra,
    });
    view(probe);
    await screen.findByText("email");
    choose(csv());
    check();
    fireEvent.click(
      await screen.findByRole("button", { name: "Run the import" })
    );
    await dialog().findByText(/now\?/);
    return stub;
  };

  it("asks first, for staff in the words of an invitation, and sends nothing until she says so", async () => {
    const { calls } = await run();
    expect(
      dialog().getByText(
        "Invite 3 people now? Each gets an email with a link to set their own password. Nobody is given a password."
      )
    ).toBeTruthy();
    expect(
      dialog().getByText(
        /A row can still be refused if something changed since the check/
      )
    ).toBeTruthy();
    expect(
      posts(calls).filter((c) => c.pathname.endsWith("/run/"))
    ).toHaveLength(0);
  });

  it("asks patients in the words of a registration, and says consent is not in the file", async () => {
    await run(CLEAN_PATIENTS, { ...RAN_PARTIAL, id: "j6" });
    expect(
      dialog().getByText(
        /Register 1 patient now\? Each is added to your patient list, one by one\. Consents are not part of the file/
      )
    ).toBeTruthy();
  });

  it("can be put off without running anything", async () => {
    const { calls } = await run();
    fireEvent.click(dialog().getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      posts(calls).filter((c) => c.pathname.endsWith("/run/"))
    ).toHaveLength(0);
    expect(screen.getByRole("button", { name: "Run the import" })).toBeTruthy();
  });

  it("runs the file, says all were made, and then shows how each invitation fared", async () => {
    const { calls } = await run();
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    expect(
      await screen.findByText("The import ran: all 3 created.")
    ).toBeTruthy();
    expect(
      posts(calls).filter((c) => c.pathname === `${BASE}j1/run/`)
    ).toHaveLength(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Imported")).toBeTruthy();
    expect(screen.getByText("3 rows: all invited.")).toBeTruthy();
    expect(screen.getByText(/Ran Tue 8 Dec, 14:00/)).toBeTruthy();
    // Nothing to fix, so the rows wait behind the toggle: this is where a failed invitation email shows.
    expect(screen.queryByRole("button", { name: "Run the import" })).toBeNull();
    fireEvent.click(screen.getByLabelText("Show every row"));
    expect(
      within(screen.getByRole("article", { name: "Row 2" })).getByText(
        "Invitation sent."
      )
    ).toBeTruthy();
    expect(
      within(screen.getByRole("article", { name: "Row 3" })).getByText(
        "Invitation queued to be sent."
      )
    ).toBeTruthy();
    expect(
      within(screen.getByRole("article", { name: "Row 4" })).getByText(
        "The account was made, but the invitation email did not go out. Resend it from the staff list."
      )
    ).toBeTruthy();
  });

  it("says how many were not imported, and lists those rows with why", async () => {
    await run(CLEAN_PATIENTS, { ...RAN_PARTIAL, id: "j6" });
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    expect(
      await screen.findByText(
        "The import ran: 1 created, 1 not imported. The rows that were refused are listed below."
      )
    ).toBeTruthy();
    expect(
      screen.getByText("2 rows: 1 registered, 1 not imported.")
    ).toBeTruthy();
    const r3 = screen.getByRole("article", { name: "Row 3" });
    expect(within(r3).getByText("Not imported")).toBeTruthy();
    expect(
      within(r3).getByText(
        "mrn: This record number is already in use at your hospital."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("article", { name: "Row 2" })).toBeNull();
  });

  it("shows the server's sentence when it refuses to run, and keeps the question open", async () => {
    await run(CLEAN, RAN_STAFF, {
      [`POST ${BASE}j1/run/`]: {
        status: 409,
        body: {
          detail: "The uploaded file has expired; upload it again.",
          code: "file_expired",
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "The uploaded file has expired; upload it again."
    );
    expect(screen.queryByText(/The import ran/)).toBeNull();
  });

  it("holds both buttons while it runs", async () => {
    await run();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    const busy = await dialog().findByRole("button", { name: "Importing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(
      (dialog().getByRole("button", { name: "Not yet" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("refreshes the staff list after staff were invited, and the patient list after patients were registered", async () => {
    let staffCalls = 0;
    let patientCalls = 0;
    const Probe = () => {
      useStaffList();
      useQuery({
        queryKey: ["patients", "probe"],
        queryFn: () => apiRequest("/api/patients/"),
      });
      return null;
    };
    await run(
      CLEAN,
      RAN_STAFF,
      {
        "GET /api/staff/": () => {
          staffCalls += 1;
          return { body: page([]) };
        },
        "GET /api/patients/": () => {
          patientCalls += 1;
          return { body: page([]) };
        },
      },
      <Probe />
    );
    await waitFor(() => expect(staffCalls).toBe(1));
    await waitFor(() => expect(patientCalls).toBe(1));
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    await screen.findByText("The import ran: all 3 created.");
    await waitFor(() => expect(staffCalls).toBe(2));
    // Staff were invited: the patient list has nothing new to show.
    expect(patientCalls).toBe(1);
  });

  it("refreshes the patient list, and not the staff list, after patients were registered", async () => {
    let staffCalls = 0;
    let patientCalls = 0;
    const Probe = () => {
      useStaffList();
      useQuery({
        queryKey: ["patients", "probe"],
        queryFn: () => apiRequest("/api/patients/"),
      });
      return null;
    };
    await run(
      CLEAN_PATIENTS,
      { ...RAN_PARTIAL, id: "j6" },
      {
        "GET /api/staff/": () => {
          staffCalls += 1;
          return { body: page([]) };
        },
        "GET /api/patients/": () => {
          patientCalls += 1;
          return { body: page([]) };
        },
      },
      <Probe />
    );
    await waitFor(() => expect(patientCalls).toBe(1));
    fireEvent.click(dialog().getByRole("button", { name: "Run the import" }));
    await screen.findByText(/The import ran: 1 created/);
    await waitFor(() => expect(patientCalls).toBe(2));
    expect(staffCalls).toBe(1);
  });
});

describe("earlier imports", () => {
  it("lists each file with its kind, stage and counts, newest first as the server sent them", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: { body: page([RAN_PARTIAL, BAD, CLEAN]) },
    });
    view();
    const r = await screen.findByRole("article", {
      name: "Import patients.csv",
    });
    expect(within(r).getByText("Imported with errors")).toBeTruthy();
    expect(
      within(r).getByText("Patients · uploaded Tue 8 Dec, 13:00")
    ).toBeTruthy();
    expect(
      within(r).getByText("2 rows: 1 registered, 1 not imported.")
    ).toBeTruthy();
    expect(
      within(
        screen.getByRole("article", { name: "Import bad-staff.csv" })
      ).getByText("3 rows: 1 without a problem, 2 to fix.")
    ).toBeTruthy();
    expect(
      screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))
    ).toEqual([
      "Import patients.csv",
      "Import bad-staff.csv",
      "Import new-staff.csv",
    ]);
  });

  it("opens one to read its report again", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}`]: { body: page([BAD, CLEAN]) },
      [`GET ${BASE}j2/`]: { body: BAD },
    });
    view();
    const r = await screen.findByRole("article", {
      name: "Import bad-staff.csv",
    });
    expect(screen.queryByText(/Result of the check/)).toBeNull();
    fireEvent.click(within(r).getByRole("button", { name: "Open" }));
    expect(await screen.findByText("Result of the check")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Staff invitations · bad-staff.csv" })
    ).toBeTruthy();
    expect(calls.some((c) => c.pathname === `${BASE}j2/`)).toBe(true);
    expect(
      within(r)
        .getByRole("button", { name: "Open" })
        .getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("says when there are none", async () => {
    stubNgoApi(base);
    view();
    expect(await screen.findByText("No imports yet")).toBeTruthy();
  });

  it("pages through them", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${BASE}`]: (c) =>
        c.search.get("page") === "2"
          ? { body: { ...page([CLEAN]), page: 2, count: 2, total_pages: 2 } }
          : { body: { ...page([BAD]), count: 2, total_pages: 2 } },
    });
    view();
    await screen.findByRole("article", { name: "Import bad-staff.csv" });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("article", { name: "Import new-staff.csv" })
    ).toBeTruthy();
    expect(
      calls
        .filter((c) => c.pathname === BASE && c.method === "GET")
        .map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });

  it("says why the list could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    view();
    expect(
      (await screen.findByText("The server could not answer.")).getAttribute(
        "role"
      )
    ).toBe("alert");
  });
});

describe("a hospital without the feature, or a page that cannot load", () => {
  it("says bulk onboarding is switched off, and shows no upload form", async () => {
    stubNgoApi({
      [`GET ${BASE}templates/`]: {
        status: 403,
        body: {
          detail: "This feature is switched off.",
          code: "feature_disabled",
        },
      },
    });
    view();
    expect(
      await screen.findByText("Bulk onboarding is switched off")
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Bulk onboarding is switched off for this hospital. Ask your platform administrator if this is not expected."
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText(/The CSV file/)).toBeNull();
    expect(screen.queryByText("Earlier imports")).toBeNull();
  });

  it("shows any other refusal and still lets her upload", async () => {
    stubNgoApi({
      [`GET ${BASE}templates/`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
      [`GET ${BASE}`]: { body: page([]) },
    });
    view();
    expect((await screen.findAllByRole("alert"))[0].textContent).toBe(
      "The server could not answer."
    );
    expect(screen.getByLabelText(/The CSV file/)).toBeTruthy();
    expect(screen.queryByText("Bulk onboarding is switched off")).toBeNull();
  });
});

describe("what the page keeps in step with the server", () => {
  const pendingFetch = () =>
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
  const viewIn = (zone: string) =>
    renderWithClient(<BulkImportPage zone={zone} />);
  const ranAs = (id: string): ImportJob => ({ ...RAN_STAFF, id });

  it("shows a checked file at once and lists it, without waiting to read it back", async () => {
    let items: ImportJob[] = [];
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: () => ({ body: page(items) }),
      [`POST ${BASE}`]: () => {
        items = [CLEAN];
        return { status: 202, body: CLEAN };
      },
    });
    view();
    await screen.findByText("email");
    // From here the second read of the file never answers: what is on screen came with the upload's own reply.
    const answer = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn((input: string, init?: RequestInit) =>
        String(input).includes(`${BASE}j1/`)
          ? new Promise<Response>(() => undefined)
          : answer(input, init)
      )
    );
    choose(csv("new-staff.csv"));
    check();
    expect(await screen.findByText(/Result of the check/)).toBeTruthy();
    expect(
      await screen.findByRole("article", { name: "Import new-staff.csv" })
    ).toBeTruthy();
  });

  it("lists the file as imported once it ran, and asks the bell again", async () => {
    let items: ImportJob[] = [];
    let current: ImportJob = CLEAN;
    let bell = 0;
    const Bell = () => {
      useQuery({
        queryKey: ["notifications", "probe"],
        queryFn: () => apiRequest("/api/notifications/"),
      });
      return null;
    };
    stubNgoApi({
      ...base,
      "GET /api/notifications/": () => {
        bell += 1;
        return { body: page([]) };
      },
      [`GET ${BASE}`]: () => ({ body: page(items) }),
      [`POST ${BASE}`]: () => {
        items = [CLEAN];
        return { status: 202, body: CLEAN };
      },
      [`GET ${BASE}j1/`]: () => ({ body: current }),
      [`POST ${BASE}j1/run/`]: () => {
        current = ranAs("j1");
        items = [current];
        return { body: current };
      },
    });
    view(<Bell />);
    await screen.findByText("email");
    await waitFor(() => expect(bell).toBe(1));
    choose(csv());
    check();
    fireEvent.click(
      await screen.findByRole("button", { name: "Run the import" })
    );
    fireEvent.click(
      await dialog().findByRole("button", { name: "Run the import" })
    );
    await screen.findByText("The import ran: all 3 created.");
    const row = await screen.findByRole("article", {
      name: "Import ran-staff.csv",
    });
    expect(within(row).getByText("Imported")).toBeTruthy();
    await waitFor(() => expect(bell).toBe(2));
  });

  it("lets the chosen file go once it is sent, so it cannot be sent twice by accident", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: CLEAN },
      [`GET ${BASE}j1/`]: { body: CLEAN },
    });
    view();
    await screen.findByText("email");
    let cleared = false;
    Object.defineProperty(fileInput(), "value", {
      configurable: true,
      get: () => "",
      set: (v: string) => {
        if (v === "") cleared = true;
      },
    });
    choose(csv());
    check();
    await screen.findByText(/Result of the check/);
    expect(cleared).toBe(true);
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Choose the CSV file."
    );
    expect(posts(calls)).toHaveLength(1);
  });

  it("holds a file to the size the server names, not to a fixed one", async () => {
    const templates = {
      ...TEMPLATES,
      limits: { ...TEMPLATES.limits, max_bytes: 2 * 1024 * 1024 },
    };
    const { calls } = stubNgoApi({
      [`GET ${BASE}templates/`]: { body: templates },
      [`GET ${BASE}`]: { body: page([]) },
      [`POST ${BASE}`]: { status: 202, body: CLEAN },
      [`GET ${BASE}j1/`]: { body: CLEAN },
    });
    view();
    await screen.findByText("email");
    const mid = csv("mid.csv");
    Object.defineProperty(mid, "size", { value: 1.5 * 1024 * 1024 });
    choose(mid);
    check();
    await screen.findByText(/Result of the check/);
    expect(posts(calls)).toHaveLength(1);
    const big = csv("big.csv");
    Object.defineProperty(big, "size", { value: 2 * 1024 * 1024 + 1 });
    choose(big);
    check();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The file is larger than 2 MB; split it into smaller files."
    );
    expect(posts(calls)).toHaveLength(1);
  });

  it("holds the template button while the template is being prepared", async () => {
    stubNgoApi(base);
    view();
    await screen.findByText("email");
    pendingFetch();
    fireEvent.click(
      screen.getByRole("button", { name: "Download the template" })
    );
    const busy = await screen.findByRole("button", { name: "Preparing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it("holds the report button while the report is being prepared", async () => {
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: BAD },
      [`GET ${BASE}j2/`]: { body: BAD },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    await screen.findByText(/Result of the check/);
    pendingFetch();
    fireEvent.click(
      screen.getByRole("button", { name: "Download the report" })
    );
    const busy = await screen.findByRole("button", { name: "Preparing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it("names the stage after a run, and puts the rows away again", async () => {
    let current: ImportJob = CLEAN;
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: CLEAN },
      [`GET ${BASE}j1/`]: () => ({ body: current }),
      [`POST ${BASE}j1/run/`]: () => {
        current = ranAs("j1");
        return { body: current };
      },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    await screen.findByText("Result of the check");
    fireEvent.click(screen.getByLabelText("Show every row"));
    expect(screen.getByRole("article", { name: "Row 2" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Run the import" }));
    fireEvent.click(
      await dialog().findByRole("button", { name: "Run the import" })
    );
    expect(await screen.findByText("Result of the import")).toBeTruthy();
    expect(screen.queryByText("Result of the check")).toBeNull();
    expect(screen.queryByRole("article", { name: "Row 2" })).toBeNull();
    expect(
      (screen.getByLabelText("Show every row") as HTMLInputElement).checked
    ).toBe(false);
  });

  it("says so when the report holds no rows, and offers no toggle", async () => {
    const empty: ImportJob = {
      ...CLEAN,
      row_count: 0,
      valid_count: 0,
      report: { stage: "dry_run", rows: [] },
    };
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: empty },
      [`GET ${BASE}j1/`]: { body: empty },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    expect(await screen.findByText("The report holds no rows.")).toBeTruthy();
    expect(screen.queryByText("No row has a problem.")).toBeNull();
    expect(screen.queryByLabelText("Show every row")).toBeNull();
    expect(
      screen.queryByLabelText("Show the rows without a problem too")
    ).toBeNull();
  });

  it("offers the rows without a problem only when there are some to add", async () => {
    const allBad: ImportJob = {
      ...BAD,
      row_count: 2,
      valid_count: 0,
      report: {
        stage: "dry_run",
        rows: [
          {
            row: 2,
            status: "error",
            errors: { email: ["Enter a valid email address."] },
          },
          {
            row: 3,
            status: "error",
            errors: { email: ["Enter a valid email address."] },
          },
        ],
      },
    };
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: allBad },
      [`GET ${BASE}j2/`]: { body: allBad },
    });
    view();
    await screen.findByText("email");
    choose(csv());
    check();
    expect(await screen.findByRole("article", { name: "Row 3" })).toBeTruthy();
    expect(
      screen.queryByLabelText("Show the rows without a problem too")
    ).toBeNull();
    expect(screen.queryByLabelText("Show every row")).toBeNull();
  });

  it("reads every time on the hospital's clock, not the viewer's", async () => {
    const kept: ImportJob = {
      ...CLEAN,
      file_expires_at: "2099-06-15T08:00:00Z",
    };
    stubNgoApi({
      ...base,
      [`POST ${BASE}`]: { status: 202, body: kept },
      [`GET ${BASE}j1/`]: { body: kept },
      [`GET ${BASE}`]: { body: page([kept, ranAs("j3")]) },
    });
    viewIn("Pacific/Auckland");
    await screen.findByText("email");
    choose(csv());
    check();
    // 08:00 UTC is 21:00 in Auckland in December; 09:00 UTC is 22:00; mid-June it is 20:00.
    expect(await screen.findByText(/Uploaded Tue 8 Dec, 21:00/)).toBeTruthy();
    expect(
      screen.getByText(/The checked file is kept until Mon 15 Jun, 20:00;/)
    ).toBeTruthy();
    const listed = await screen.findByRole("article", {
      name: "Import ran-staff.csv",
    });
    expect(
      within(listed).getByText("Staff invitations · uploaded Tue 8 Dec, 21:00")
    ).toBeTruthy();
  });

  it("reads the time a file ran on the hospital's clock too", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: { body: page([ranAs("j3")]) },
      [`GET ${BASE}j3/`]: { body: ranAs("j3") },
    });
    viewIn("Pacific/Auckland");
    const listed = await screen.findByRole("article", {
      name: "Import ran-staff.csv",
    });
    fireEvent.click(within(listed).getByRole("button", { name: "Open" }));
    expect(await screen.findByText(/Ran Tue 8 Dec, 22:00/)).toBeTruthy();
  });

  it("starts each opened import fresh, with nothing carried over from the one before", async () => {
    stubNgoApi({
      ...base,
      [`GET ${BASE}`]: { body: page([BAD, CLEAN]) },
      [`GET ${BASE}j2/`]: { body: BAD },
      [`GET ${BASE}j1/`]: { body: CLEAN },
    });
    view();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Import bad-staff.csv" })
      ).getByRole("button", { name: "Open" })
    );
    fireEvent.click(
      await screen.findByLabelText("Show the rows without a problem too")
    );
    expect(screen.getByRole("article", { name: "Row 2" })).toBeTruthy();
    fireEvent.click(
      within(
        screen.getByRole("article", { name: "Import new-staff.csv" })
      ).getByRole("button", { name: "Open" })
    );
    expect(
      await screen.findByRole("heading", {
        name: "Staff invitations · new-staff.csv",
      })
    ).toBeTruthy();
    expect(screen.queryByRole("article", { name: "Row 2" })).toBeNull();
  });
});
