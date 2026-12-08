import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { VitalReading } from "../types";
import { BandWindowNote } from "./BandWindowNote";

const reading = (over: Partial<VitalReading>): VitalReading =>
  ({ id: "r", source: "device", ...over }) as VitalReading;

describe("BandWindowNote", () => {
  afterEach(cleanup);

  it("describes a complete band window with SpO2, breathing and steps", () => {
    render(
      <BandWindowNote
        reading={reading({
          window_start: "2026-12-07T09:00:00Z",
          window_end: "2026-12-07T09:05:00Z",
          window_quality: "complete",
          spo2: "97.0",
          respiratory_rate: "16.0",
          steps: 120,
        })}
      />
    );
    const text = screen.getByTestId("band-window-note").textContent ?? "";
    expect(text).toMatch(/Window /);
    expect(text).toMatch(/Complete window/);
    expect(text).toMatch(/SpO2 97%/);
    expect(text).toMatch(/Breathing 16\/min/);
    expect(text).toMatch(/not used for risk/);
  });

  it("shows an insufficient window without inventing values", () => {
    render(
      <BandWindowNote
        reading={reading({
          window_quality: "insufficient",
          unverified_device: true,
        })}
      />
    );
    const text = screen.getByTestId("band-window-note").textContent ?? "";
    expect(text).toMatch(/Insufficient window/);
    expect(text).toMatch(/Unverified band/);
    expect(text).not.toMatch(/SpO2/);
  });

  it("renders nothing for a manual reading", () => {
    const { container } = render(
      <BandWindowNote reading={reading({ source: "manual" })} />
    );
    expect(container.textContent).toBe("");
  });
});
