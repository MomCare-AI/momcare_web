import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { DETAIL, ROW, RESULT } from "../testing/labs";
import { PatientLabsPanel } from "./PatientLabsPanel";
import { LabTrend } from "./LabTrend";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

resetNgoTestState();
beforeEach(() => push.mockClear());

const REVIEWS = "GET /api/lab-reviews/";
const RESULTS = "GET /api/lab-results/";
const TREND = "GET /api/lab-results/trend/";
const UPLOAD = "POST /api/lab-reviews/";

const base = {
  [REVIEWS]: { body: page([ROW]) },
  [RESULTS]: {
    body: page([
      RESULT,
      {
        ...RESULT,
        id: "lr2",
        analyte: "ferritin",
        analyte_label: "Ferritin",
        value: "30",
        unit: "ng/mL",
        out_of_reference: false,
      },
    ]),
  },
};

describe("a patient's lab history", () => {
  it("asks only for her reports and results, and lists them", async () => {
    const { calls } = stubNgoApi(base);
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload />);

    expect(await screen.findByText("Waiting for review")).toBeTruthy();
    expect(await screen.findByText("Hemoglobin: 10.2 g/dL")).toBeTruthy();
    expect(screen.getByText("Outside the printed range")).toBeTruthy();
    expect(screen.getAllByText(/verified by Dr Sana/)).toHaveLength(2);
    expect(
      calls
        .filter((c) => c.pathname.endsWith("/lab-reviews/"))
        .every((c) => c.search.get("patient") === "p1")
    ).toBe(true);
    expect(
      calls
        .filter((c) => c.pathname.endsWith("/lab-results/"))
        .every((c) => c.search.get("patient") === "p1")
    ).toBe(true);
  });

  it("says plainly when she has nothing yet", async () => {
    stubNgoApi({
      [REVIEWS]: { body: page([]) },
      [RESULTS]: { body: page([]) },
    });
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload />);
    expect(await screen.findByText("No lab reports yet")).toBeTruthy();
    expect(await screen.findByText("No verified results")).toBeTruthy();
  });

  it("uploads her report as a file for this patient, then opens its review", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [UPLOAD]: { status: 202, body: { ...DETAIL, id: "r9" } },
    });
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Upload a report" })
    );
    const dialog = await screen.findByRole("dialog");
    const go = within(dialog).getByRole("button", {
      name: "Upload",
    }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);

    const file = new File(["x"], "lab.png", { type: "image/png" });
    fireEvent.change(within(dialog).getByLabelText(/File/), {
      target: { files: [file] },
    });
    fireEvent.click(go);

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith("/dashboard/labs/r9")
    );
    const body = calls.find((c) => c.method === "POST")?.body as FormData;
    expect(body.get("patient")).toBe("p1");
    expect((body.get("file") as File).name).toBe("lab.png");
  });

  it("shows the server's reason when she has not agreed to keep documents", async () => {
    stubNgoApi({
      ...base,
      [UPLOAD]: {
        status: 409,
        body: {
          detail: "She has not agreed to keep her documents.",
          code: "consent_required",
        },
      },
    });
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Upload a report" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/File/), {
      target: {
        files: [new File(["x"], "lab.pdf", { type: "application/pdf" })],
      },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Upload" }));
    expect(
      await within(dialog).findByText(
        "She has not agreed to keep her documents."
      )
    ).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
  });

  it("offers no upload to someone who may not", async () => {
    stubNgoApi(base);
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload={false} />);
    await screen.findByText("Waiting for review");
    expect(
      screen.queryByRole("button", { name: "Upload a report" })
    ).toBeNull();
  });

  it("plots one test over time once she picks it", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [TREND]: {
        body: {
          analyte: "hemoglobin",
          label: "Hemoglobin",
          unit: "g/dL",
          count: 2,
          points: [
            {
              collected_on: "2026-10-01",
              value: "11.8",
              unit: "g/dL",
              out_of_reference: false,
              lab_result_id: "a",
            },
            {
              collected_on: "2026-12-05",
              value: "10.2",
              unit: "g/dL",
              out_of_reference: true,
              lab_result_id: "b",
            },
          ],
        },
      },
    });
    renderWithClient(<PatientLabsPanel patientId="p1" canUpload />);
    fireEvent.change(await screen.findByLabelText("Test"), {
      target: { value: "hemoglobin" },
    });
    expect(
      await screen.findByRole("img", {
        name: /Hemoglobin over time, 2 results from 2026-10-01 to 2026-12-05/,
      })
    ).toBeTruthy();
    const t = calls.find((c) => c.pathname.endsWith("/trend/"));
    expect(t?.search.get("patient")).toBe("p1");
    expect(t?.search.get("analyte")).toBe("hemoglobin");
  });
});

describe("trend line", () => {
  it("draws a point that is outside its range open, and says what it plots", () => {
    const { container } = renderWithClient(
      <LabTrend
        trend={{
          analyte: "hemoglobin",
          label: "Hemoglobin",
          unit: "g/dL",
          count: 1,
          points: [
            {
              collected_on: "2026-12-05",
              value: "10.2",
              unit: "g/dL",
              out_of_reference: true,
              lab_result_id: "b",
            },
          ],
        }}
      />
    );
    expect(container.querySelector("circle")?.getAttribute("fill")).toBe(
      "none"
    );
    expect(screen.getByText(/lowest 10.2 · highest 10.2/)).toBeTruthy();
  });
});
