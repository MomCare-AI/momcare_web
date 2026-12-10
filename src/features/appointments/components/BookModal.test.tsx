import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { APPT, LOCATION, SLOT, ZONE } from "../testing/appointments";
import { BookModal } from "./BookModal";

resetNgoTestState();

const SLOTS = "GET /api/availability-slots/";
const PATIENTS = "GET /api/patients/";
const BOOK = "POST /api/appointments/";

const PATIENT_ROW = {
  id: "p1",
  full_name: "Ayesha Bibi",
  mrn: "MRN-100",
  phone: "+923001234567",
};

const open = (props: Partial<Parameters<typeof BookModal>[0]> = {}) => {
  const onClose = vi.fn();
  renderWithClient(
    <BookModal
      hospitalZone={ZONE}
      locations={[LOCATION]}
      onClose={onClose}
      {...props}
    />
  );
  return onClose;
};

describe("booking an appointment", () => {
  it("finds the patient, picks a slot and books it", async () => {
    const { calls } = stubNgoApi({
      [PATIENTS]: { body: page([PATIENT_ROW]) },
      [SLOTS]: { body: page([{ ...SLOT, appointment_type: "anc_visit" }]) },
      [BOOK]: { status: 201, body: APPT },
    });
    const onClose = open();
    const dialog = await screen.findByRole("dialog");
    const book = within(dialog).getByRole("button", {
      name: "Book appointment",
    }) as HTMLButtonElement;
    expect(book.disabled).toBe(true);

    fireEvent.change(within(dialog).getByPlaceholderText(/Search by name/), {
      target: { value: "ayesha" },
    });
    fireEvent.click(await within(dialog).findByText("Ayesha Bibi"));
    fireEvent.click(await within(dialog).findByRole("radio"));
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "  Routine check  " },
    });
    expect(book.disabled).toBe(false);
    fireEvent.click(book);

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      slot: "s1",
      patient: "p1",
      reason: "Routine check",
    });
  });

  it("lists the hospital's active patients before anything is typed", async () => {
    const { calls } = stubNgoApi({
      [PATIENTS]: {
        body: page([
          PATIENT_ROW,
          { ...PATIENT_ROW, id: "p2", full_name: "Sana Riaz", mrn: null },
        ]),
      },
      [SLOTS]: { body: page([]) },
    });
    open();
    const dialog = await screen.findByRole("dialog");
    const list = await within(dialog).findByRole("list", { name: "Patients" });
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((b) => b.textContent)
    ).toEqual([
      "Ayesha BibiMRN MRN-100 · +923001234567",
      "Sana Riaz+923001234567",
    ]);
    expect(
      within(dialog).getByText("Active patients at every branch.")
    ).toBeTruthy();
    const listCall = calls.find((c) => c.pathname === "/api/patients/");
    expect(listCall?.search.get("is_active")).toBe("true");
    expect(listCall?.search.get("search") ?? "").toBe("");
    fireEvent.click(within(list).getByText("Sana Riaz"));
    expect(within(dialog).getByRole("button", { name: "Change" })).toBeTruthy();
  });

  it("asks what kind of visit it is when the slot is open to any kind", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([SLOT]) },
      [BOOK]: { status: 201, body: APPT },
    });
    open({ patient: { id: "p1", name: "Ayesha Bibi" } });
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("radio"));
    const book = within(dialog).getByRole("button", {
      name: "Book appointment",
    }) as HTMLButtonElement;
    expect(book.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Type of visit/), {
      target: { value: "ultrasound" },
    });
    expect(book.disabled).toBe(false);
    fireEvent.click(book);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      slot: "s1",
      patient: "p1",
      appointment_type: "ultrasound",
    });
  });

  it("needs the video agreement for a video slot and sends it", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: {
        body: page([{ ...SLOT, appointment_type: "review", mode: "video" }]),
      },
      [BOOK]: { status: 201, body: APPT },
    });
    open({ patient: { id: "p1", name: "Ayesha Bibi" } });
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("radio"));
    const book = within(dialog).getByRole("button", {
      name: "Book appointment",
    }) as HTMLButtonElement;
    expect(book.disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole("checkbox"));
    expect(book.disabled).toBe(false);
    fireEvent.click(book);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(
      (calls.find((c) => c.method === "POST")?.body as Record<string, unknown>)
        .video_terms_acknowledged
    ).toBe(true);
  });

  it("keeps the dialog open and says why when the slot was just taken", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([{ ...SLOT, appointment_type: "review" }]) },
      [BOOK]: {
        status: 409,
        body: {
          detail:
            "This slot has just been booked by someone else. Please choose another.",
        },
      },
    });
    const onClose = open({ patient: { id: "p1", name: "Ayesha Bibi" } });
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("radio"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Book appointment" })
    );
    expect(
      await within(dialog).findByText(/just been booked by someone else/)
    ).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("books for the patient whose page it was opened from, with no search", async () => {
    stubNgoApi({ [SLOTS]: { body: page([]) } });
    open({ patient: { id: "p1", name: "Ayesha Bibi" } });
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Ayesha Bibi")).toBeTruthy();
    expect(within(dialog).queryByPlaceholderText(/Search by name/)).toBeNull();
    expect(
      await within(dialog).findByText("No free slots in the next two weeks")
    ).toBeTruthy();
  });
});
