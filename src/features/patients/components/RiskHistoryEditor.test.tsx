import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import { RiskHistoryEditor } from "./RiskHistoryEditor";
import { RISK_FACTORS, type Pregnancy } from "../types";

const mutate = vi.fn();
vi.mock("../hooks/usePatients", () => ({
  useUpdatePregnancy: () => ({
    mutate,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

function makePregnancy(overrides: Partial<Pregnancy> = {}): Pregnancy {
  const answers = Object.fromEntries(
    RISK_FACTORS.map(({ field }) => [field, "unknown"])
  );
  return {
    id: "preg1",
    updated_at: "t0",
    ...answers,
    ...overrides,
  } as Pregnancy;
}

function group(label: string) {
  return screen.getByRole("group", { name: label });
}

afterEach(cleanup);

describe("RiskHistoryEditor", () => {
  beforeEach(() => mutate.mockClear());

  it("shows unanswered factors as Unknown, never No", () => {
    render(
      <RiskHistoryEditor patientId="p1" pregnancy={makePregnancy()} canWrite />
    );
    for (const { label } of RISK_FACTORS) {
      const unknown = group(label).querySelector('[aria-pressed="true"]');
      expect(unknown?.textContent).toBe("Unknown");
    }
    expect(
      screen.getByText(`${RISK_FACTORS.length} not answered`)
    ).toBeTruthy();
  });

  it("keeps Save disabled until an answer changes, then sends every answer", () => {
    render(
      <RiskHistoryEditor patientId="p1" pregnancy={makePregnancy()} canWrite />
    );
    const save = screen.getByRole("button", {
      name: "Save obstetric history",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);

    fireEvent.click(
      group("Diabetes").querySelectorAll("button")[0] as HTMLButtonElement
    );
    expect(save.disabled).toBe(false);
    fireEvent.click(save);

    const sent = mutate.mock.calls[0][0];
    expect(sent.diabetes).toBe("yes");
    for (const { field } of RISK_FACTORS) expect(sent).toHaveProperty(field);
  });

  it("renders no Save button and disables the answers without write access", () => {
    render(
      <RiskHistoryEditor
        patientId="p1"
        pregnancy={makePregnancy()}
        canWrite={false}
      />
    );
    expect(screen.queryByRole("button", { name: /Save/ })).toBeNull();
    const first = group("Diabetes").querySelector(
      "button"
    ) as HTMLButtonElement;
    expect(first.disabled).toBe(true);
  });

  it("offers the four Phase 16 answers no screen could set before (review batch 42)", () => {
    render(
      <RiskHistoryEditor patientId="p1" pregnancy={makePregnancy()} canWrite />
    );
    for (const label of [
      "Previous postpartum haemorrhage",
      "Previous stillbirth",
      "Chronic kidney disease",
      "Autoimmune disease (e.g. lupus)",
    ])
      expect(group(label)).toBeTruthy();
  });

  it("saves height, pre-pregnancy weight and the last birth's date (review batch 42)", () => {
    render(
      <RiskHistoryEditor
        patientId="p1"
        pregnancy={makePregnancy({ height_cm: "158.0" })}
        canWrite
      />
    );
    const save = screen.getByRole("button", {
      name: "Save obstetric history",
    }) as HTMLButtonElement;
    // "158" is the stored "158.0": nothing changed yet.
    fireEvent.change(screen.getByLabelText("Height (cm)"), {
      target: { value: "158" },
    });
    expect(save.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Weight before pregnancy (kg)"), {
      target: { value: "54.5" },
    });
    fireEvent.change(screen.getByLabelText("Where that weight came from"), {
      target: { value: "self_reported" },
    });
    fireEvent.change(screen.getByLabelText("Date of her last birth"), {
      target: { value: "2025-03-14" },
    });
    expect(save.disabled).toBe(false);
    fireEvent.click(save);

    const sent = mutate.mock.calls[0][0];
    expect(sent.pre_pregnancy_weight_kg).toBe("54.5");
    expect(sent.pre_pregnancy_weight_source).toBe("self_reported");
    expect(sent.previous_birth_date).toBe("2025-03-14");
    expect(sent.height_cm).toBe("158");
  });
});
