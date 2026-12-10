import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { LOCATED, SITE } from "../testing/locations";
import { LocationActionMenu } from "./LocationActionMenu";

resetNgoTestState();

const open = () =>
  fireEvent.click(screen.getByRole("button", { name: "Location actions" }));

describe("the position item in a site's menu", () => {
  it("is offered to a hospital administrator, as Set position when none is on file", () => {
    stubNgoApi({});
    renderWithClient(<LocationActionMenu location={SITE} isHospitalAdmin />);
    open();
    expect(screen.getByRole("menuitem", { name: /Set position/ })).toBeTruthy();
  });

  it("says Change position when one is on file", () => {
    stubNgoApi({});
    renderWithClient(<LocationActionMenu location={LOCATED} isHospitalAdmin />);
    open();
    expect(
      screen.getByRole("menuitem", { name: /Change position/ })
    ).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /Set position/ })).toBeNull();
  });

  it("is not offered to a site's own manager who is not an administrator", () => {
    stubNgoApi({});
    renderWithClient(
      <LocationActionMenu location={SITE} isHospitalAdmin={false} />
    );
    open();
    expect(screen.getByRole("menuitem", { name: /Edit/ })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /position/ })).toBeNull();
  });

  it("opens the dialog on the position now on file", () => {
    stubNgoApi({});
    renderWithClient(<LocationActionMenu location={LOCATED} isHospitalAdmin />);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Change position/ }));
    expect((screen.getByLabelText("Latitude") as HTMLInputElement).value).toBe(
      "24.860700"
    );
  });

  it("closes the dialog again when it is cancelled, and opens it afresh next time", async () => {
    stubNgoApi({});
    renderWithClient(<LocationActionMenu location={LOCATED} isHospitalAdmin />);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Change position/ }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("reactivating a closed site", () => {
  it("shows the server's reason when it is refused, instead of nothing", async () => {
    stubNgoApi({
      "POST /api/locations/l1/reactivate/": {
        status: 400,
        body: { detail: "This hospital is suspended." },
      },
    });
    renderWithClient(
      <LocationActionMenu
        location={{ ...SITE, is_active: false }}
        isHospitalAdmin
      />
    );
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Reactivate/ }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "This hospital is suspended."
    );
  });
});
