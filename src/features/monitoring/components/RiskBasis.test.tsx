import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { RiskAssessment } from "../types";
import { RiskBasis } from "./RiskBasis";

const base = { final_risk_level: "high", risk_level: "low" } as RiskAssessment;

describe("RiskBasis", () => {
  afterEach(cleanup);

  it("shows nothing for an assessment scored before the safety net existed", () => {
    const { container } = render(<RiskBasis assessment={base} />);
    expect(container.textContent).toBe("");
  });

  it("names the model, the net, the source and each flagged measurement", () => {
    render(
      <RiskBasis
        assessment={{
          ...base,
          model_level: "low",
          safety_net_level: "high",
          final_source: "safety_net",
          completeness: "complete",
          safety_net_reasons: [
            {
              metric: "systolic_bp",
              label: "Systolic BP",
              value: 165,
              unit: "mmHg",
              band: "severe_high",
              level: "high",
              rule: "x",
              source: "s",
              bound_source: "patient",
              carried_forward: false,
              measured_at: null,
            },
          ],
        }}
      />
    );
    const text = screen.getByTestId("risk-basis").textContent ?? "";
    expect(text).toMatch(/Model:\s*Low/);
    expect(text).toMatch(/Safety net:\s*High/);
    expect(text).toMatch(/Decided by: safety net/);
    expect(text).toMatch(/Systolic BP 165 mmHg is severe high/);
    expect(text).toMatch(/this patient's own range/);
  });

  it("says a missing check is missing, never low", () => {
    render(
      <RiskBasis
        assessment={{
          ...base,
          model_level: "",
          safety_net_level: "",
          final_source: "model",
          completeness: "none",
        }}
      />
    );
    const text = screen.getByTestId("risk-basis").textContent ?? "";
    expect(text).toMatch(/could not score/);
    expect(text).toMatch(/nothing it could check/);
    expect(text).toMatch(/No measurement could be checked/);
  });
});
