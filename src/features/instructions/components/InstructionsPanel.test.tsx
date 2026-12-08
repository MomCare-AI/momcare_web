import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { READ, SENT, WITHDRAWN } from "../testing/instructions";
import { InstructionsPanel } from "./InstructionsPanel";

resetNgoTestState();

const LIST = "GET /api/pregnancies/pg1/instructions/";
const CREATE = "POST /api/pregnancies/pg1/instructions/";

const panel = (canWrite = true) =>
  renderWithClient(<InstructionsPanel pregnancyId="pg1" canWrite={canWrite} />);

describe("instructions to her", () => {
  it("shows whether she has opened each one, and which were withdrawn", async () => {
    stubNgoApi({ [LIST]: { body: page([SENT, READ, WITHDRAWN]) } });
    panel();
    expect(await screen.findByText(SENT.text)).toBeTruthy();
    expect(screen.getByText(/Not opened yet/)).toBeTruthy();
    expect(screen.getByText(/She opened it/)).toBeTruthy();
    expect(screen.getAllByText(/Withdrawn/).length).toBeGreaterThanOrEqual(2);
    // Only a live one can be withdrawn.
    expect(screen.getAllByRole("button", { name: "Withdraw" })).toHaveLength(2);
  });

  it("tells the writer that she cannot reply", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No instructions yet")).toBeTruthy();
    expect(screen.getByText(/cannot reply/)).toBeTruthy();
  });

  it("writes one: needs a few words, sends the kind and the trimmed text", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: { status: 201, body: SENT },
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Write an instruction" })
    );
    const dialog = await screen.findByRole("dialog");
    const send = within(dialog).getByRole("button", {
      name: "Send to her",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/What she should know/), {
      target: { value: "ab" },
    });
    expect(send.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Kind"), {
      target: { value: "diet_note" },
    });
    fireEvent.change(within(dialog).getByLabelText(/What she should know/), {
      target: { value: "  Drink more water.  " },
    });
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      category: "diet_note",
      text: "Drink more water.",
    });
  });

  it("keeps the dialog open and shows the server's reason when it is refused", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: {
        status: 403,
        body: { detail: "Only a clinician can write an instruction." },
      },
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Write an instruction" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/What she should know/), {
      target: { value: "Rest more." },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send to her" })
    );
    expect(
      await within(dialog).findByText(
        "Only a clinician can write an instruction."
      )
    ).toBeTruthy();
  });

  it("withdraws one with an optional reason", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([SENT]) },
      "DELETE /api/pregnancies/pg1/instructions/i1/": { status: 204 },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Withdraw" }));
    const dialog = await screen.findByRole("dialog");
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "Plan changed" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Withdraw" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "DELETE")).toBe(true)
    );
    expect(calls.find((c) => c.method === "DELETE")?.body).toEqual({
      reason: "Plan changed",
    });
  });

  it("gives someone who may not write no way to write or withdraw", async () => {
    stubNgoApi({ [LIST]: { body: page([SENT]) } });
    panel(false);
    await screen.findByText(SENT.text);
    expect(
      screen.queryByRole("button", { name: "Write an instruction" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Withdraw" })).toBeNull();
  });

  it("says when the list cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Server trouble." } },
    });
    panel();
    expect(
      await screen.findByText("Could not load the instructions")
    ).toBeTruthy();
    expect(screen.getByText("Server trouble.")).toBeTruthy();
  });
});
