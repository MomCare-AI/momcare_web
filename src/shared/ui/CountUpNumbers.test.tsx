import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CountUpNumbers } from "./CountUpNumbers";

describe("CountUpNumbers", () => {
  it("shows the real figure straight away where animation is skipped", () => {
    render(
      <CountUpNumbers>
        <span className="mc-kpi-value">1,284</span>
        <span className="mc-kpi-value">—</span>
      </CountUpNumbers>
    );
    expect(screen.getByText("1,284")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
  });

  it("wraps the page in the entrance animation", () => {
    const { container } = render(
      <CountUpNumbers>
        <p>Page</p>
      </CountUpNumbers>
    );
    expect(
      container.firstElementChild?.classList.contains("mc-page-enter")
    ).toBe(true);
  });
});
