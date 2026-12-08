import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { COVERAGE, FAULTY, IN_STOCK, NGO_BAND, WORN } from "../testing/devices";
import { DeviceActions } from "./DeviceActions";

resetNgoTestState();

const dialog = () => within(screen.getByRole("dialog"));

describe("what can be done with a band", () => {
  it("offers a status change and the days with data for the hospital's own band", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={IN_STOCK} />);
    expect(screen.getByRole("button", { name: "Change status" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Days with data" })).toBeTruthy();
  });

  it("offers no status change for an NGO's band, but still the days with data", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={NGO_BAND} />);
    expect(screen.queryByRole("button", { name: "Change status" })).toBeNull();
    expect(screen.getByRole("button", { name: "Days with data" })).toBeTruthy();
  });
});

describe("changing a band's status", () => {
  it("offers only the statuses it may have, with the first chosen", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    const labels = dialog()
      .getAllByRole("radio")
      .map((r) => (r.parentElement?.textContent ?? "").trim());
    expect(labels).toEqual(["Returned", "Faulty", "Lost"]);
    expect(
      (dialog().getByRole("radio", { name: "Returned" }) as HTMLInputElement)
        .checked
    ).toBe(true);
  });

  it("says a worn band comes off her at once", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    expect(dialog().getByTestId("consequence").textContent).toMatch(
      /Ayesha Khan will stop being monitored/
    );
  });

  it("changes what it says with the choice", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={FAULTY} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.click(dialog().getByRole("radio", { name: "Back in stock" }));
    expect(dialog().getByTestId("consequence").textContent).toBe(
      "The band can be given to another woman."
    );
    fireEvent.click(dialog().getByRole("radio", { name: "Lost" }));
    expect(dialog().getByTestId("consequence").textContent).toMatch(
      /stays out of the stock list/
    );
  });

  it("sends the status and the trimmed reason, then closes", async () => {
    const { calls } = stubNgoApi({
      "POST /api/devices/d2/status/": {
        body: { ...WORN, status: "faulty", status_display: "Faulty" },
      },
    });
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.click(dialog().getByRole("radio", { name: "Faulty" }));
    fireEvent.change(dialog().getByLabelText(/Why\?/), {
      target: { value: "  screen is cracked  " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      status: "faulty",
      reason: "screen is cracked",
    });
  });

  it("refuses a reason that is too long without sending it", () => {
    const { calls } = stubNgoApi({});
    renderWithClient(<DeviceActions device={IN_STOCK} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.change(dialog().getByLabelText(/Why\?/), {
      target: { value: "a".repeat(501) },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Save" }));
    expect(
      screen.getByText("The reason must be 500 characters or fewer.")
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("keeps the dialog and shows the server's words when it refuses", async () => {
    stubNgoApi({
      "POST /api/devices/d1/status/": {
        status: 400,
        body: {
          detail:
            "This band is being worn. Unassign it, or mark it returned, faulty or lost.",
        },
      },
    });
    renderWithClient(<DeviceActions device={IN_STOCK} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.click(dialog().getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/This band is being worn/)).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("reads the stock list and the patients again after a change", async () => {
    const { calls } = stubNgoApi({
      "POST /api/devices/d2/status/": { body: { ...WORN, status: "lost" } },
      "GET /api/devices/": { body: { results: [] } },
    });
    function Watch() {
      useDevices();
      return null;
    }
    renderWithClient(
      <>
        <Watch />
        <DeviceActions device={WORN} />
      </>
    );
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET")).toHaveLength(1)
    );
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    fireEvent.click(dialog().getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET")).toHaveLength(2)
    );
  });

  it("offers back in stock for a faulty band", () => {
    stubNgoApi({});
    renderWithClient(<DeviceActions device={FAULTY} />);
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    expect(dialog().getByRole("radio", { name: "Back in stock" })).toBeTruthy();
  });
});

describe("a band's days with data", () => {
  it("lists the months, newest first, in words and bars", async () => {
    stubNgoApi({ "GET /api/devices/d2/coverage/": { body: COVERAGE } });
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Days with data" }));
    expect(await dialog().findByText("December 2026")).toBeTruthy();
    expect(dialog().getByText("7 days with data, 310 windows")).toBeTruthy();
    expect(dialog().getByText("30 days with data, 1900 windows")).toBeTruthy();
    expect(dialog().getByText("No data")).toBeTruthy();
    const order = dialog()
      .getAllByText(/^(December|November|October) 2026$/)
      .map((e) => e.textContent);
    expect(order).toEqual(["December 2026", "November 2026", "October 2026"]);
    expect(dialog().getByRole("img", { name: "23% of the days" })).toBeTruthy();
    expect(
      dialog().getByRole("img", { name: "100% of the days" })
    ).toBeTruthy();
    expect(
      dialog().getByText(/counted on the clock of Asia\/Karachi/)
    ).toBeTruthy();
  });

  it("asks for six months first and reads again for another choice", async () => {
    const { calls } = stubNgoApi({
      "GET /api/devices/d2/coverage/": { body: COVERAGE },
    });
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Days with data" }));
    await dialog().findByText("December 2026");
    expect(calls.at(-1)!.search.get("months")).toBe("6");
    fireEvent.change(dialog().getByLabelText("Show"), {
      target: { value: "12" },
    });
    await waitFor(() => expect(calls.at(-1)!.search.get("months")).toBe("12"));
  });

  it("says when the coverage cannot be loaded", async () => {
    stubNgoApi({
      "GET /api/devices/d2/coverage/": {
        status: 404,
        body: { detail: "Device not found." },
      },
    });
    renderWithClient(<DeviceActions device={WORN} />);
    fireEvent.click(screen.getByRole("button", { name: "Days with data" }));
    expect(await screen.findByText("Device not found.")).toBeTruthy();
  });
});
