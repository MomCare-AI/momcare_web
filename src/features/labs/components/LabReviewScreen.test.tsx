import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { DETAIL, RESULT } from "../testing/labs";
import { LabReviewScreen, nameNotice } from "./LabReviewScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

resetNgoTestState();

const GET = "GET /api/lab-reviews/r1/";
const PATCH = "PATCH /api/lab-reviews/r1/";
const VERIFY = "POST /api/lab-reviews/r1/verify/";
const REJECT = "POST /api/lab-reviews/r1/reject/";

const show = (canDecide = true) =>
  renderWithClient(<LabReviewScreen id="r1" canDecide={canDecide} />);

describe("name check", () => {
  it("speaks only while the report waits, and only when the name needs a look", () => {
    expect(nameNotice(DETAIL)).toBeNull();
    expect(
      nameNotice({ ...DETAIL, name_check: "unclear", name_on_report: "S?na" })
        ?.text
    ).toMatch(/could not be read with confidence/);
    expect(
      nameNotice({ ...DETAIL, name_check: "not_found", name_on_report: null })
        ?.text
    ).toMatch(/No patient name was found/);
    // Before the checks have run, or once decided, there is nothing to say.
    expect(
      nameNotice({ ...DETAIL, name_check: "not_found", checked_at: null })
    ).toBeNull();
    expect(
      nameNotice({ ...DETAIL, name_check: "mismatch", status: "rejected" })
    ).toBeNull();
  });
});

describe("reviewing a report", () => {
  it("puts the photo beside the values, with what was printed and what to double-check", async () => {
    stubNgoApi({ [GET]: { body: DETAIL } });
    show();

    const img = (await screen.findByAltText(
      "The lab report as uploaded"
    )) as HTMLImageElement;
    expect(img.src).toBe("https://files.example/lab.png?token=t");
    expect(screen.getByText(/The link works for 5 minutes/)).toBeTruthy();

    expect(
      (screen.getByLabelText(/Collected on/) as HTMLInputElement).value
    ).toBe("2026-12-05");
    expect(
      (
        screen.getByLabelText("Value", {
          selector: "#lab-v-0",
        }) as HTMLInputElement
      ).value
    ).toBe("10.2");
    expect(
      screen.getByText(/Check this one: unit not read; assumed mmol\/L\./)
    ).toBeTruthy();
    expect(screen.getByText(/printed as 5.2 mmol\/L/i)).toBeTruthy();
    expect(screen.queryByText(/does not match/)).toBeNull();
  });

  it("warns when the name on the report is not hers", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          name_on_report: "Sana Malik",
          name_check: "mismatch",
        },
      },
    });
    show();
    expect(
      await screen.findByText(
        /The name on the report \(Sana Malik\) does not match Ayesha Bibi/
      )
    ).toBeTruthy();
  });

  it("explains a report the checks sent back, and offers a new upload", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          status: "rejected",
          auto_check: "name_mismatch",
          reviewed_at: "2026-12-07T09:01:00Z",
          reject_reason:
            "The name on this report (Sana Malik) is not your name. Please upload your own report.",
        },
      },
    });
    show();
    expect(await screen.findByText("Sent back automatically")).toBeTruthy();
    expect(screen.getByText(/is not your name/)).toBeTruthy();
    expect(
      screen.getByText(/asked in her app to upload it again/)
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Upload a new report" })
    );
    expect(await screen.findByText("Upload a lab report")).toBeTruthy();
  });

  it("links a PDF instead of drawing it", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          file_link: {
            ...DETAIL.file_link!,
            mime_type: "application/pdf",
            filename: "lab.pdf",
          },
        },
      },
    });
    show();
    const link = await screen.findByRole("link", {
      name: "Open lab.pdf in a new tab",
    });
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.queryByAltText("The lab report as uploaded")).toBeNull();
  });

  it("tells her it is still being read, and when it could not be", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          // Just uploaded; an old report left queued reads differently (below).
          created_at: new Date().toISOString(),
          extraction_status: "queued",
          fields: { results: [] },
        },
      },
    });
    const first = show();
    expect(await screen.findByText(/still being read/)).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          extraction_status: "failed",
          fields: { results: [] },
          extraction: {
            ...DETAIL.extraction!,
            status: "failed",
            error: "The image is too blurry.",
          },
        },
      },
    });
    show();
    expect(
      await screen.findByText(
        /The image is too blurry\. Type the values from the photo\./
      )
    ).toBeTruthy();
  });

  it("says so when a report has waited too long to be read, instead of waiting forever", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          extraction_status: "queued",
          fields: { results: [] },
        },
      },
    });
    show();
    expect(
      await screen.findByText(/has waited 30 minutes to be read/)
    ).toBeTruthy();
    expect(screen.queryByText(/still being read/)).toBeNull();
  });

  it("says when the photo had no readable text", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          extraction_status: "ready",
          fields: { results: [] },
          extraction: {
            ...DETAIL.extraction!,
            error_code: "no_text",
            error: "No text could be found in this image.",
          },
        },
      },
    });
    show();
    expect(
      await screen.findByText(
        /No text could be found in this image\. Type the values from the photo, or ask for a clearer one\./
      )
    ).toBeTruthy();
  });

  it("says when the report was read but none of its tests are ones the system picks up", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          extraction_status: "ready",
          fields: { results: [] },
        },
      },
    });
    show();
    expect(
      await screen.findByText(/none of the tests this system picks up/)
    ).toBeTruthy();
  });

  it("stays quiet when values were found, or when a clinician has already edited the form", async () => {
    stubNgoApi({ [GET]: { body: DETAIL } });
    const first = show();
    await screen.findByAltText("The lab report as uploaded");
    expect(screen.queryByRole("status")).toBeNull();
    first.unmount();

    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          fields: { results: [] },
          edited_at: "2026-12-08T10:00:00Z",
        },
      },
    });
    show();
    await screen.findByAltText("The lab report as uploaded");
    expect(screen.queryByText(/none of the tests/)).toBeNull();
  });

  it("verifies exactly what is on the screen, corrections included", async () => {
    const { calls } = stubNgoApi({
      [GET]: { body: DETAIL },
      [VERIFY]: {
        body: {
          ...DETAIL,
          status: "verified",
          results: [RESULT],
          reading: {
            id: "v1",
            recorded_at: "2026-12-05T09:00:00Z",
            hemoglobin: "10.5",
            blood_glucose: null,
            glucose_context: "",
            risk_assessment_id: "ra1",
            final_risk_level: "Medium",
          },
          reading_note: "",
        },
      },
    });
    show();
    fireEvent.change(
      await screen.findByLabelText("Value", { selector: "#lab-v-0" }),
      { target: { value: "10.5" } }
    );
    fireEvent.change(screen.getByLabelText("Unit", { selector: "#lab-u-1" }), {
      target: { value: "mmol/L" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Verify and add to her record" })
    );

    expect(
      await screen.findByText("1 result is now on her record.")
    ).toBeTruthy();
    expect(screen.getByText(/risk is Medium/)).toBeTruthy();

    const body = calls.find((c) => c.method === "POST")?.body as {
      collected_on: string;
      results: {
        analyte: string;
        value: string;
        unit: string;
        reference_low: string | null;
        original_unit: string | null;
      }[];
    };
    expect(body.collected_on).toBe("2026-12-05");
    expect(body.results[0]).toMatchObject({
      analyte: "hemoglobin",
      value: "10.5",
      unit: "g/dL",
      reference_low: "11.5",
      original_unit: "g/dL",
    });
    expect(body.results[1]).toMatchObject({
      analyte: "fasting_glucose",
      unit: "mmol/L",
      reference_low: null,
    });
  });

  it("explains why a value was not added to her readings", async () => {
    stubNgoApi({
      [GET]: { body: DETAIL },
      [VERIFY]: {
        body: {
          ...DETAIL,
          status: "verified",
          results: [RESULT],
          reading: null,
          reading_note:
            "Collected before this pregnancy, so stored as results only.",
        },
      },
    });
    show();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verify and add to her record",
      })
    );
    expect(await screen.findByText(/stored as results only/)).toBeTruthy();
  });

  it("shows the server's complaint under the row it is about, and under the date", async () => {
    stubNgoApi({
      [GET]: { body: DETAIL },
      [VERIFY]: {
        status: 400,
        body: {
          "results[0].value":
            "Hemoglobin must be between 2 and 25 g/dL to be recorded.",
          collected_on: "The collection date cannot be in the future.",
        },
      },
    });
    show();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verify and add to her record",
      })
    );
    expect(
      await screen.findByText(
        "Hemoglobin must be between 2 and 25 g/dL to be recorded."
      )
    ).toBeTruthy();
    expect(
      screen.getByText("The collection date cannot be in the future.")
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Some values were not accepted. Check the fields marked below."
      )
    ).toBeTruthy();
    expect(screen.queryByText(/is now on her record/)).toBeNull();
  });

  it("will not send a result with no value", async () => {
    const { calls } = stubNgoApi({ [GET]: { body: DETAIL } });
    show();
    fireEvent.change(
      await screen.findByLabelText("Value", { selector: "#lab-v-1" }),
      { target: { value: "  " } }
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Verify and add to her record" })
    );
    expect(
      await screen.findByText("Enter a value for Fasting glucose.")
    ).toBeTruthy();
    expect(calls.filter((c) => c.method !== "GET")).toHaveLength(0);
  });

  it("adds and removes a result", async () => {
    stubNgoApi({ [GET]: { body: DETAIL } });
    show();
    await screen.findByLabelText("Value", { selector: "#lab-v-0" });
    fireEvent.change(screen.getByLabelText("Add a result"), {
      target: { value: "ferritin" },
    });
    expect(
      (
        screen.getByLabelText("Unit", {
          selector: "#lab-u-2",
        }) as HTMLInputElement
      ).value
    ).toBe("ng/mL");
    fireEvent.click(screen.getByRole("button", { name: "Remove Ferritin" }));
    expect(
      screen.queryByLabelText("Value", { selector: "#lab-v-2" })
    ).toBeNull();
  });

  it("offers the vital signs a report can print, in the platform's units", async () => {
    stubNgoApi({ [GET]: { body: DETAIL } });
    show();
    await screen.findByLabelText("Value", { selector: "#lab-v-0" });
    const units: Record<string, string> = {
      systolic_bp: "mmHg",
      diastolic_bp: "mmHg",
      heart_rate: "bpm",
      respiratory_rate: "/min",
      temperature: "°F",
      spo2: "%",
    };
    for (const [code, unit] of Object.entries(units)) {
      fireEvent.change(screen.getByLabelText("Add a result"), {
        target: { value: code },
      });
      const rows = screen.getAllByLabelText("Unit") as HTMLInputElement[];
      expect(rows[rows.length - 1].value).toBe(unit);
    }
  });

  it("saves a draft without verifying", async () => {
    const { calls } = stubNgoApi({
      [GET]: { body: DETAIL },
      [PATCH]: { body: { ...DETAIL, edited_at: "2026-12-07T10:00:00Z" } },
    });
    show();
    fireEvent.change(
      await screen.findByLabelText("Value", { selector: "#lab-v-0" }),
      { target: { value: "10.9" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText(/saved as a draft/)).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    expect(
      (
        calls.find((c) => c.method === "PATCH")?.body as {
          results: { value: string }[];
        }
      ).results[0].value
    ).toBe("10.9");
  });

  it("rejects only with a reason she can read", async () => {
    const { calls } = stubNgoApi({
      [GET]: { body: DETAIL },
      [REJECT]: {
        body: {
          ...DETAIL,
          status: "rejected",
          reject_reason: "Please send the whole page.",
        },
      },
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    const go = within(dialog).getByRole("button", {
      name: "Reject report",
    }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "ab" },
    });
    expect(go.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "  Please send the whole page.  " },
    });
    fireEvent.click(go);
    expect(await screen.findByText(/The report was rejected/)).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Please send the whole page.",
      wrong_patient: false,
    });
    // Her own upload: no "another woman's report" choice.
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("sends a staff-filed report back to its uploader, and can take it off her record (review batch 48)", async () => {
    const STAFF = { ...DETAIL, source: "staff" };
    const { calls } = stubNgoApi({
      [GET]: { body: STAFF },
      [REJECT]: {
        body: { ...STAFF, status: "rejected", reject_reason: "Sana's report." },
      },
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(/your reason goes to them, not to her/)
    ).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "This is Sana Malik's report." },
    });
    fireEvent.click(within(dialog).getByRole("checkbox"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Reject report" })
    );
    expect(
      await screen.findByText(/The person who uploaded it has been told/)
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "This is Sana Malik's report.",
      wrong_patient: true,
    });
  });

  it("lets someone who is not a clinician look but not decide", async () => {
    stubNgoApi({ [GET]: { body: DETAIL } });
    show(false);
    const value = (await screen.findByLabelText("Value", {
      selector: "#lab-v-0",
    })) as HTMLInputElement;
    expect(value.disabled).toBe(true);
    expect(
      screen.queryByRole("button", { name: "Verify and add to her record" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
    expect(
      screen.getByText(/Only a clinician or the hospital administrator/)
    ).toBeTruthy();
  });

  it("shows a verified report's results and a rejected report's reason, read-only", async () => {
    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          status: "verified",
          reviewed_by: { id: "u1", name: "Dr Sana" },
          reviewed_at: "2026-12-06T10:00:00Z",
          results: [RESULT],
        },
      },
    });
    const first = show();
    expect(await screen.findByText("Hemoglobin: 10.2 g/dL")).toBeTruthy();
    expect(screen.getByText("Outside the printed range")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
    first.unmount();

    stubNgoApi({
      [GET]: {
        body: {
          ...DETAIL,
          status: "rejected",
          reject_reason: "Not hers.",
          reviewed_by: { id: "u1", name: "Dr Sana" },
        },
      },
    });
    show();
    expect(await screen.findByText("Not hers.")).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Reject" })).toBeNull()
    );
  });

  it("says plainly when it cannot be opened", async () => {
    stubNgoApi({
      [GET]: { status: 404, body: { detail: "Lab review not found." } },
    });
    show();
    expect(await screen.findByText("Could not open this report")).toBeTruthy();
    expect(screen.getByText("Lab review not found.")).toBeTruthy();
  });
});
