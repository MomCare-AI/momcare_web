import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { PregnancyDatingForm, termOf } from "./PregnancyDatingForm";
import type { Pregnancy } from "../types";

const create = vi.fn();
const update = vi.fn();
const idle = { isPending: false, isError: false, error: null };
vi.mock("../hooks/usePatients", () => ({
  useCreatePregnancy: () => ({ ...idle, mutate: create }),
  useUpdatePregnancy: () => ({ ...idle, mutate: update }),
}));

const PREGNANCY = {
  id: "preg1",
  lmp: "2026-06-01",
  edd: "2027-03-08",
  edd_source: "lmp",
  gravida: 2,
  para: 1,
  gestational_age_display: "28w 2d",
  updated_at: "t0",
} as Pregnancy;

afterEach(cleanup);

describe("PregnancyDatingForm (review batch 42)", () => {
  beforeEach(() => {
    create.mockClear();
    update.mockClear();
  });

  it("opens a pregnancy dated from her LMP, the due date left to the server", () => {
    render(<PregnancyDatingForm patientId="p1" pregnancy={null} canWrite />);
    const open = screen.getByRole("button", {
      name: "Open pregnancy",
    }) as HTMLButtonElement;
    expect(open.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("First day of her last period"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.change(screen.getByLabelText("Gravida"), {
      target: { value: "1" },
    });
    expect(open.disabled).toBe(false);
    fireEvent.click(open);
    expect(create.mock.calls[0][0]).toEqual({
      lmp: "2026-10-01",
      edd_source: "lmp",
      gravida: 1,
      para: null,
    });
  });

  it("corrects a mistyped LMP on the current pregnancy", () => {
    render(
      <PregnancyDatingForm patientId="p1" pregnancy={PREGNANCY} canWrite />
    );
    const save = screen.getByRole("button", {
      name: "Save dates",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("First day of her last period"), {
      target: { value: "2026-05-18" },
    });
    fireEvent.click(save);
    expect(update.mock.calls[0][0]).toMatchObject({
      lmp: "2026-05-18",
      edd_source: "lmp",
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("sends the due date itself when it came from an ultrasound", () => {
    render(
      <PregnancyDatingForm patientId="p1" pregnancy={PREGNANCY} canWrite />
    );
    fireEvent.change(screen.getByLabelText("How the due date was worked out"), {
      target: { value: "ultrasound" },
    });
    fireEvent.change(screen.getByLabelText("Due date"), {
      target: { value: "2027-03-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save dates" }));
    expect(update.mock.calls[0][0]).toMatchObject({
      edd: "2027-03-01",
      edd_source: "ultrasound",
    });
  });

  it("offers no way to open a pregnancy without write access", () => {
    const { container } = render(
      <PregnancyDatingForm patientId="p1" pregnancy={null} canWrite={false} />
    );
    expect(container.innerHTML).toBe("");
  });
});

describe("termOf", () => {
  it("counts the days done and left of the 40 weeks, and where today sits", () => {
    expect(termOf(31, 5)).toEqual({
      done: 222,
      left: 58,
      at: (222 / 280) * 100,
    });
    expect(termOf(20, 0)?.at).toBe(50);
  });

  it("goes below nought after the due date and keeps today at the end", () => {
    expect(termOf(41, 2)).toMatchObject({ left: -9, at: 100 });
  });

  it("says nothing without a due date", () => {
    expect(termOf(null, null)).toBeNull();
    expect(termOf(undefined, undefined)).toBeNull();
  });
});
