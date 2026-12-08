import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  COMPLETED_IN,
  COMPLETED_OUT,
  INCOMING,
  OUT_ROW,
  OUTGOING,
  WITH_EVENTS,
} from "../testing/transfers";
import { TransfersBoard } from "./TransfersBoard";

resetNgoTestState();

const IN = "GET /api/patient-transfers/incoming/";
const OUT = "GET /api/patient-transfers/outgoing/";
const HIST = "GET /api/transferred-patients/";
const LOCS = "GET /api/locations/";

const locations = {
  body: page([
    {
      id: "l1",
      name: "Main Branch",
      timezone: "Asia/Karachi",
      is_active: true,
    },
  ]),
};

describe("transfers asked of us", () => {
  it("shows the receiver only what the server lets it see, and asks for the waiting ones first", async () => {
    const { calls } = stubNgoApi({ [IN]: { body: page([INCOMING]) } });
    renderWithClient(<TransfersBoard canManage />);
    expect(await screen.findByText("Ayesha Bibi")).toBeTruthy();
    expect(
      screen.getByText(/Born 12 Apr 1996 · ID \*\*\*\*\*\*\*\*\*4567 · Lahore/)
    ).toBeTruthy();
    expect(
      screen.getByText(
        /From City Hospital · Relocation · asked by Dr Sana Malik/
      )
    ).toBeTruthy();
    expect(
      screen.getByText(/Referral note: “Family moving next week/)
    ).toBeTruthy();
    // Her record is not ours yet: no link to a patient.
    expect(screen.queryByRole("link", { name: "Ayesha Bibi" })).toBeNull();
    expect(calls[0].search.get("status")).toBe("requested");
  });

  it("does not link to her while she is still another hospital's patient, whatever an id says", async () => {
    stubNgoApi({ [IN]: { body: page([{ ...INCOMING, patient_id: "p9" }]) } });
    renderWithClient(<TransfersBoard canManage />);
    await screen.findByText("Ayesha Bibi");
    expect(screen.queryByRole("link", { name: "Ayesha Bibi" })).toBeNull();
  });

  it("accepts into a chosen branch with our own record number", async () => {
    const { calls } = stubNgoApi({
      [IN]: { body: page([INCOMING]) },
      [LOCS]: locations,
      "POST /api/patient-transfers/t1/accept/": {
        body: { ...INCOMING, status: "completed" },
      },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText(
        /The branch they asked for \(Rawalpindi Branch\)/
      )
    ).toBeTruthy();
    await within(dialog).findByRole("option", { name: "Main Branch" });
    fireEvent.change(within(dialog).getByLabelText("Branch"), {
      target: { value: "l1" },
    });
    fireEvent.change(within(dialog).getByLabelText(/record number/), {
      target: { value: " RWP-2026-0042 " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Accept and move her record" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      location: "l1",
      mrn: "RWP-2026-0042",
    });
  });

  it("sends nothing extra when the defaults are fine", async () => {
    const { calls } = stubNgoApi({
      [IN]: { body: page([INCOMING]) },
      [LOCS]: locations,
      "POST /api/patient-transfers/t1/accept/": { body: INCOMING },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Accept and move her record" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({});
  });

  it("keeps the dialog open and says why when she is already registered here", async () => {
    stubNgoApi({
      [IN]: { body: page([INCOMING]) },
      [LOCS]: locations,
      "POST /api/patient-transfers/t1/accept/": {
        status: 409,
        body: {
          detail: "A patient with her national ID is already registered here.",
          code: "national_id_conflict",
        },
      },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Accept" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Accept and move her record" })
    );
    expect(
      await within(dialog).findByText(/already registered here/)
    ).toBeTruthy();
  });

  it("will not decline without a reason, and sends the trimmed one", async () => {
    const { calls } = stubNgoApi({
      [IN]: { body: page([INCOMING]) },
      "POST /api/patient-transfers/t1/decline/": {
        body: { ...INCOMING, status: "declined" },
      },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Decline" }));
    const dialog = await screen.findByRole("dialog");
    const go = within(dialog).getByRole("button", {
      name: "Decline transfer",
    }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "   " },
    });
    expect(go.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "  No obstetric bed this month.  " },
    });
    fireEvent.click(go);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "No obstetric bed this month.",
    });
  });

  it("offers accept and decline only when the server says the caller can", async () => {
    stubNgoApi({
      [IN]: {
        body: page([{ ...INCOMING, can_accept: false, can_decline: false }]),
      },
    });
    renderWithClient(<TransfersBoard canManage />);
    await screen.findByText("Ayesha Bibi");
    expect(screen.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Decline" })).toBeNull();
  });

  it("links a completed one to the patient, who is now ours", async () => {
    stubNgoApi({ [IN]: { body: page([COMPLETED_IN]) } });
    renderWithClient(<TransfersBoard canManage />);
    const link = await screen.findByRole("link", { name: "Ayesha Bibi" });
    expect(link.getAttribute("href")).toBe("/dashboard/patients/p7");
    expect(screen.getByText(/to Main Branch/)).toBeTruthy();
  });
});

describe("transfers we asked for", () => {
  it("withdraws a waiting request with an optional reason", async () => {
    const { calls } = stubNgoApi({
      [IN]: { body: page([]) },
      [OUT]: { body: page([OUTGOING]) },
      "POST /api/patient-transfers/t2/cancel/": {
        body: { ...OUTGOING, status: "cancelled" },
      },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "We asked" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Withdraw request" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "They stay in Karachi." },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Withdraw request" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "They stay in Karachi.",
    });
  });

  it("points a completed one at the read-only copy we keep", async () => {
    stubNgoApi({
      [IN]: { body: page([]) },
      [OUT]: { body: page([COMPLETED_OUT]) },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "We asked" }));
    const link = await screen.findByRole("link", {
      name: "Your read-only copy",
    });
    expect(link.getAttribute("href")).toBe("/dashboard/transfers/history/s1");
    expect(
      screen.queryByRole("button", { name: "Withdraw request" })
    ).toBeNull();
  });

  it("shows every step and what moved in the history", async () => {
    stubNgoApi({
      [IN]: { body: page([]) },
      [OUT]: { body: page([COMPLETED_OUT]) },
      "GET /api/patient-transfers/t3/": { body: WITH_EVENTS },
    });
    renderWithClient(<TransfersBoard canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "We asked" }));
    fireEvent.click(await screen.findByRole("button", { name: "History" }));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText("Transfer requested")).toBeTruthy();
    expect(within(dialog).getByText("Accepted")).toBeTruthy();
    expect(
      within(dialog).getByText("42 records moved to the new hospital")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("1 future appointments cancelled")
    ).toBeTruthy();
    expect(
      within(dialog).getByText(/Receiving hospital · Admin Adnan/)
    ).toBeTruthy();
  });
});

describe("transferred out", () => {
  it("lists the copies we keep, each read-only, and searches by name", async () => {
    const { calls } = stubNgoApi({ [HIST]: { body: page([OUT_ROW]) } });
    renderWithClient(<TransfersBoard canManage={false} />);
    const row = await screen.findByRole("link", { name: /Ayesha Bibi/ });
    expect(row.getAttribute("href")).toBe("/dashboard/transfers/history/s1");
    expect(
      screen.getByText("Transferred out", { selector: ".mc-badge" })
    ).toBeTruthy();
    expect(screen.getByText(/40 readings kept/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Search by name"), {
      target: { value: "ayesha" },
    });
    await waitFor(() =>
      expect(calls[calls.length - 1].search.get("search")).toBe("ayesha")
    );
  });

  it("gives someone who cannot manage transfers only their copies, and never asks for the rest", async () => {
    const { calls } = stubNgoApi({ [HIST]: { body: page([OUT_ROW]) } });
    renderWithClient(<TransfersBoard canManage={false} />);
    await screen.findByText("Ayesha Bibi");
    expect(screen.queryByRole("button", { name: "Asked of us" })).toBeNull();
    expect(screen.queryByRole("button", { name: "We asked" })).toBeNull();
    expect(
      calls.every((c) => c.pathname === "/api/transferred-patients/")
    ).toBe(true);
  });
});
