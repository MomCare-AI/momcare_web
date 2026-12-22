import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoSupportPage from "./page";

resetNgoTestState();

const NOTICE =
  "Never put patient details in a support request: no names, ID numbers, MRNs, phone numbers or dates of birth.";

const TICKET = {
  id: "t1",
  reference: "SUP-0001",
  subject: "Cannot invite a field worker",
  category: "account",
  category_display: "Account or sign-in",
  priority: "normal",
  priority_display: "Normal",
  status: "waiting_on_customer",
  status_display: "Waiting on you",
  requester: { name: "Nadia Rauf", email: "nadia@ngo.org", is_me: true },
  tenant: { kind: "ngo", name: "Sehat Trust" },
  assigned: true,
  created_at: "2026-12-01T09:00:00Z",
  updated_at: "2026-12-02T09:00:00Z",
  last_message_at: "2026-12-02T09:00:00Z",
  resolved_at: null,
  closed_at: null,
  notice: NOTICE,
};
const OTHER = {
  ...TICKET,
  id: "t2",
  reference: "SUP-0002",
  subject: "Report will not download",
  category: "bug",
  category_display: "Something is not working",
  priority: "urgent",
  priority_display: "Urgent",
  status: "open",
  status_display: "Open",
  requester: { name: "Bilal Ahmed", email: "bilal@ngo.org", is_me: false },
};
const DETAIL = {
  ...TICKET,
  messages: [
    {
      id: "m1",
      from_platform: false,
      author_name: "Nadia Rauf",
      body: "The invite button does nothing.",
      redacted: false,
      created_at: "2026-12-01T09:00:00Z",
    },
    {
      id: "m2",
      from_platform: true,
      author_name: "MomCare support",
      body: "Which email address did you use?",
      redacted: false,
      created_at: "2026-12-02T09:00:00Z",
    },
    {
      id: "m3",
      from_platform: false,
      author_name: "Nadia Rauf",
      body: "[Message removed by the MomCare team]",
      redacted: true,
      created_at: "2026-12-02T10:00:00Z",
    },
  ],
};

const ROUTES = {
  "GET /api/support/tickets/": {
    body: { ...page([TICKET, OTHER]), notice: NOTICE },
  },
  "GET /api/support/tickets/t1/": { body: DETAIL },
};

describe("NGO support page", () => {
  it("lists the requests with status, who opened them and the no-patient-details reminder", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoSupportPage />);
    const row = (
      await screen.findByText("Cannot invite a field worker")
    ).closest("li")!;
    expect(within(row).getByText("SUP-0001")).toBeTruthy();
    expect(within(row).getByText("Waiting on you")).toBeTruthy();
    expect(within(row).getByText("You")).toBeTruthy();
    const other = screen.getByText("Report will not download").closest("li")!;
    expect(within(other).getByText("Bilal Ahmed")).toBeTruthy();
    expect(within(other).getByText("Urgent")).toBeTruthy();
    expect(screen.getByText(NOTICE)).toBeTruthy();
    // Open ones by default.
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/support/tickets/" &&
          c.search.get("status") ===
            "open,waiting_on_customer,waiting_on_platform"
      )
    ).toBe(true);
  });

  it("asks the server for ended requests and for only the ones the caller opened", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoSupportPage />);
    await screen.findByText("Cannot invite a field worker");
    fireEvent.change(screen.getByLabelText("Filter by state"), {
      target: { value: "ended" },
    });
    fireEvent.click(screen.getByLabelText("Only the ones I opened"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/support/tickets/" &&
            c.search.get("status") === "resolved,closed" &&
            c.search.get("mine") === "true"
        )
      ).toBe(true)
    );
  });

  it("will not send a new request until it is confirmed to hold no patient details", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/support/tickets/": {
        status: 201,
        body: { ...DETAIL, id: "t1" },
      },
    });
    renderWithClient(<NgoSupportPage />);
    await screen.findByText("Cannot invite a field worker");
    fireEvent.click(screen.getByRole("button", { name: "New request" }));
    fireEvent.change(screen.getByLabelText("Subject (one line)"), {
      target: { value: "  Need a new admin " },
    });
    fireEvent.change(screen.getByLabelText("What is it about"), {
      target: { value: "account" },
    });
    fireEvent.change(screen.getByLabelText("How urgent"), {
      target: { value: "high" },
    });
    fireEvent.change(screen.getByLabelText("Tell us what happened"), {
      target: { value: " Our admin left. " },
    });
    const send = screen.getByRole("button", {
      name: "Send request",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.click(
      screen.getByLabelText(/has no patient or beneficiary details/)
    );
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      subject: "Need a new admin",
      category: "account",
      priority: "high",
      body: "Our admin left.",
      confirm_no_patient_details: true,
    });
    // The new request opens beside the list so its thread can be followed.
    expect(
      await screen.findByRole("region", { name: "Support request" })
    ).toBeTruthy();
  });

  it("shows the server's refusal when it spots patient details", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/support/tickets/": {
        status: 400,
        body: {
          detail:
            "This looks like it contains patient details (an ID number). Remove them and send again.",
          code: "possible_patient_details",
          found: ["national_id_number"],
        },
      },
    });
    renderWithClient(<NgoSupportPage />);
    await screen.findByText("Cannot invite a field worker");
    fireEvent.click(screen.getByRole("button", { name: "New request" }));
    fireEvent.change(screen.getByLabelText("Subject (one line)"), {
      target: { value: "Help" },
    });
    fireEvent.change(screen.getByLabelText("Tell us what happened"), {
      target: { value: "Her ID is 35202-1234567-1" },
    });
    fireEvent.click(
      screen.getByLabelText(/has no patient or beneficiary details/)
    );
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect(
      await screen.findByText(/This looks like it contains patient details/)
    ).toBeTruthy();
  });

  it("shows the thread with the team's answer and a removed message marked as removed", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoSupportPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    const dialog = await screen.findByRole("region", {
      name: "Support request",
    });
    expect(
      await within(dialog).findByText("Which email address did you use?")
    ).toBeTruthy();
    // The team answers as one voice; no person's name.
    expect(within(dialog).getByText("MomCare support")).toBeTruthy();
    const removed = within(dialog).getByText(
      "[Message removed by the MomCare team]"
    );
    expect(removed.className).toMatch(/italic/);
  });

  it("sends a reply and clears the box", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/support/tickets/t1/messages/": { status: 201, body: DETAIL },
    });
    renderWithClient(<NgoSupportPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    const dialog = await screen.findByRole("region", {
      name: "Support request",
    });
    const box = (await within(dialog).findByLabelText(
      "Add a message"
    )) as HTMLTextAreaElement;
    const send = within(dialog).getByRole("button", {
      name: "Send",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.change(box, { target: { value: "  admin@ngo.org " } });
    fireEvent.click(send);
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/messages/"))).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/messages/"))!.body).toEqual({
      body: "admin@ngo.org",
    });
    await waitFor(() => expect(box.value).toBe(""));
  });

  it("closes a request only after a second confirmation", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/support/tickets/t1/close/": {
        body: { ...TICKET, status: "closed", status_display: "Closed" },
      },
    });
    renderWithClient(<NgoSupportPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    const dialog = await screen.findByRole("region", {
      name: "Support request",
    });
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Close this request" })
    );
    expect(calls.some((c) => c.path.endsWith("/close/"))).toBe(false);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Yes, close it" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/close/"))).toBe(true)
    );
  });

  it("offers no reply or close on a closed request", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/support/tickets/t1/": {
        body: { ...DETAIL, status: "closed", status_display: "Closed" },
      },
    });
    renderWithClient(<NgoSupportPage />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    const dialog = await screen.findByRole("region", {
      name: "Support request",
    });
    expect(
      await within(dialog).findByText(/This request is closed/)
    ).toBeTruthy();
    expect(within(dialog).queryByLabelText("Add a message")).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Close this request" })
    ).toBeNull();
  });
});
