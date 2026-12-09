import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { HubAside, HubAsideContext } from "./HubAside";

afterEach(cleanup);

describe("HubAside", () => {
  it("shows its content where it stands when there is no hub tab row", () => {
    render(
      <div data-testid="page">
        <HubAside>
          <span>Active Patients</span>
        </HubAside>
      </div>
    );
    expect(screen.getByTestId("page").textContent).toBe("Active Patients");
  });

  it("moves its content into the spot beside the hub's tabs", () => {
    const spot = document.createElement("div");
    document.body.appendChild(spot);
    render(
      <HubAsideContext.Provider value={{ present: true, node: spot }}>
        <div data-testid="page">
          <HubAside>
            <span>Active Patients</span>
          </HubAside>
        </div>
      </HubAsideContext.Provider>
    );
    expect(spot.textContent).toBe("Active Patients");
    expect(screen.getByTestId("page").textContent).toBe("");
    spot.remove();
  });

  it("shows nothing until the row's spot is attached, never twice", () => {
    render(
      <HubAsideContext.Provider value={{ present: true, node: null }}>
        <div data-testid="page">
          <HubAside>
            <span>Active Patients</span>
          </HubAside>
        </div>
      </HubAsideContext.Provider>
    );
    expect(screen.queryByText("Active Patients")).toBeNull();
  });
});
