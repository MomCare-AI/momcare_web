import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { HOSPITALS, INCOMING } from "../testing/transfers";
import { RequestTransferModal } from "./TransferModals";

resetNgoTestState();

const DIRECTORY = "GET /api/hospitals/";
const CREATE = "POST /api/patient-transfers/";

const open = () => {
  const onClose = vi.fn();
  renderWithClient(
    <RequestTransferModal
      patient={{ id: "p1", name: "Ayesha Bibi" }}
      ownOrganizationId="o1"
      onClose={onClose}
    />
  );
  return onClose;
};

describe("asking another hospital to take a patient", () => {
  it("never offers her own hospital, and searches the directory by what is typed", async () => {
    const { calls } = stubNgoApi({ [DIRECTORY]: { body: page(HOSPITALS) } });
    open();
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("City Hospital")).toBeTruthy();
    expect(within(dialog).queryByText("Our Hospital")).toBeNull();
    fireEvent.change(
      within(dialog).getByPlaceholderText(/Search by hospital/),
      { target: { value: "city" } }
    );
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("search") === "city")).toBe(true)
    );
  });

  it("needs a hospital and a reason before it can be sent", async () => {
    stubNgoApi({ [DIRECTORY]: { body: page(HOSPITALS) } });
    open();
    const dialog = await screen.findByRole("dialog");
    const send = within(dialog).getByRole("button", {
      name: "Send request",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.click(await within(dialog).findByText("City Hospital"));
    expect(send.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Why/), {
      target: { value: "relocation" },
    });
    expect(send.disabled).toBe(false);
  });

  it("sends the hospital, branch, reason and a trimmed note, then says what happens next", async () => {
    const { calls } = stubNgoApi({
      [DIRECTORY]: { body: page(HOSPITALS) },
      [CREATE]: { status: 201, body: { ...INCOMING, direction: "outgoing" } },
    });
    open();
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByText("City Hospital"));
    fireEvent.change(within(dialog).getByLabelText(/Branch/), {
      target: { value: "l9" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Why/), {
      target: { value: "relocation" },
    });
    fireEvent.change(
      within(dialog).getByLabelText(/Note for the other hospital/),
      {
        target: { value: "  Moving to Rawalpindi.  " },
      }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send request" })
    );
    expect(await screen.findByText("Request sent")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      patient: "p1",
      to_organization: "o2",
      to_location: "l9",
      reason: "relocation",
      note: "Moving to Rawalpindi.",
    });
    expect(
      screen.getByText(
        /They see only her name, date of birth, a masked ID number and city/
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "See transfers" }).getAttribute("href")
    ).toBe("/dashboard/transfers");
  });

  it("leaves the branch out when the other hospital is to choose", async () => {
    const { calls } = stubNgoApi({
      [DIRECTORY]: { body: page(HOSPITALS) },
      [CREATE]: { status: 201, body: INCOMING },
    });
    open();
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByText("City Hospital"));
    fireEvent.change(within(dialog).getByLabelText(/Why/), {
      target: { value: "capacity" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send request" })
    );
    await screen.findByText("Request sent");
    expect(
      Object.keys(calls.find((c) => c.method === "POST")?.body as object)
    ).not.toContain("to_location");
  });

  it("shows the server's reason when she already has an open transfer", async () => {
    stubNgoApi({
      [DIRECTORY]: { body: page(HOSPITALS) },
      [CREATE]: {
        status: 409,
        body: {
          detail: "She already has an open transfer.",
          code: "already_open",
        },
      },
    });
    const onClose = open();
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByText("City Hospital"));
    fireEvent.change(within(dialog).getByLabelText(/Why/), {
      target: { value: "other" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send request" })
    );
    expect(
      await within(dialog).findByText("She already has an open transfer.")
    ).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});
