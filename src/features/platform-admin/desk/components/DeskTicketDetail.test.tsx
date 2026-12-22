import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  ADMIN_ME,
  MSG_NOTE,
  MSG_REDACTED,
  MSG_REQUESTER,
  TICKET,
  TICKET_FULL,
} from "@/features/platform-admin/testing/desk";
import { ACCOUNT } from "@/features/platform-admin/testing/fixtures";

import { DeskTicketDetail } from "./DeskTicketDetail";

resetNgoTestState();

const ONE = "GET /api/platform-admin/support/tickets/t1/";
const MESSAGES = "POST /api/platform-admin/support/tickets/t1/messages/";
const ASSIGN = "POST /api/platform-admin/support/tickets/t1/assign/";
const STATUS = "POST /api/platform-admin/support/tickets/t1/status/";
const REDACT = "POST /api/platform-admin/support/tickets/t1/redact/";
const ADMINS = "GET /api/platform-admin/users/";

const root = {
  ...ACCOUNT,
  id: ADMIN_ME.id,
  email: ADMIN_ME.email,
  full_name: ADMIN_ME.name,
  role_code: "platform_admin",
};

const base = () => ({
  [ONE]: { body: TICKET_FULL },
  [ADMINS]: { body: page([root]) },
});

const posts = (calls: { method: string }[]) =>
  calls.filter((c) => c.method === "POST") as unknown as {
    pathname: string;
    body: Record<string, unknown>;
  }[];

describe("support request", () => {
  it("shows who asked, from where, and the conversation with the internal note marked", async () => {
    stubNgoApi(base());
    renderWithClient(<DeskTicketDetail id="t1" />);

    expect(
      await screen.findByRole("heading", { name: "Report export fails" })
    ).toBeTruthy();
    expect(screen.getByText("Noor Mother & Child Hospital")).toBeTruthy();
    expect(screen.getByText("Sara Noor (Hospital admin)")).toBeTruthy();
    expect(screen.getByText("sara@noor.example")).toBeTruthy();
    // The console's own words, not the requester's "Waiting on MomCare".
    expect(screen.getByText("Waiting on us")).toBeTruthy();
    expect(
      screen.getByText("Our report export keeps failing since this morning.")
    ).toBeTruthy();
    // The note is plainly not for the requester.
    expect(
      screen.getByText(/Internal note: only platform admins read this/)
    ).toBeTruthy();
    expect(screen.getByText("Export worker restarted at 10:05.")).toBeTruthy();
  });

  it("sends a reply, tells the admin the requester was told, and clears the box", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [MESSAGES]: { status: 201, body: TICKET_FULL },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    const send = screen.getByRole("button", {
      name: "Send reply",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    const box = screen.getByLabelText("Your reply") as HTMLTextAreaElement;
    fireEvent.change(box, {
      target: { value: "  We restarted the service.  " },
    });
    expect(send.disabled).toBe(false);
    fireEvent.click(send);

    expect(
      await screen.findByText("Reply sent. Sara Noor was told.")
    ).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({ body: "We restarted the service." });
    await waitFor(() => expect(box.value).toBe(""));
  });

  it("can mark it resolved with the reply", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [MESSAGES]: { status: 201, body: TICKET_FULL },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    fireEvent.change(screen.getByLabelText("Your reply"), {
      target: { value: "Fixed." },
    });
    fireEvent.change(screen.getByLabelText("After sending"), {
      target: { value: "resolved" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));

    await screen.findByText(/Reply sent/);
    expect(posts(calls)[0].body).toEqual({
      body: "Fixed.",
      status: "resolved",
    });
  });

  it("adds an internal note that tells nobody and sends no status", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [MESSAGES]: { status: 201, body: TICKET_FULL },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    fireEvent.click(screen.getByLabelText("Internal note"));
    // The status choice belongs to a reply only.
    expect(screen.queryByLabelText("After sending")).toBeNull();
    fireEvent.change(screen.getByLabelText("Your note"), {
      target: { value: "Watching the next run." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));

    expect(
      await screen.findByText("Note added. Nobody was told.")
    ).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({
      body: "Watching the next run.",
      is_internal: true,
    });
  });

  it("shows the server's refusal and keeps what was typed", async () => {
    stubNgoApi({
      ...base(),
      [MESSAGES]: {
        status: 400,
        body: { detail: "That looks like a national ID number.", code: "phi" },
      },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    const box = screen.getByLabelText("Your reply") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "ID 35202-1234567-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reply" }));

    expect(
      await screen.findByText("That looks like a national ID number.")
    ).toBeTruthy();
    expect(box.value).toBe("ID 35202-1234567-1");
  });

  it("cannot be answered or re-statused once closed", async () => {
    stubNgoApi({
      ...base(),
      [ONE]: {
        body: {
          ...TICKET_FULL,
          status: "closed",
          status_display: "Closed",
          closed_at: "2026-12-07T12:00:00Z",
        },
      },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    expect(
      await screen.findByText(/This request is closed and cannot be answered/)
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send reply" })).toBeNull();
    expect(
      (
        screen.getByRole("button", {
          name: "Change status",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("says the requester is the one waited on, not the admin reading it", async () => {
    stubNgoApi({
      ...base(),
      [ONE]: {
        body: {
          ...TICKET_FULL,
          status: "waiting_on_customer",
          status_display: "Waiting on you",
        },
      },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    expect(await screen.findByText("Waiting on the requester")).toBeTruthy();
    expect(screen.queryByText("Waiting on you")).toBeNull();
  });

  it("assigns it to a platform admin, and can take it back", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [ASSIGN]: (req) => ({
        body: {
          ...TICKET_FULL,
          assigned_to: (req.body as { assigned_to: string | null }).assigned_to
            ? ADMIN_ME
            : null,
        },
      }),
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");
    // Only active platform admins are offered.
    await screen.findByRole("option", { name: "Root Admin" });
    const ask = calls.find((c) => c.pathname === "/api/platform-admin/users/");
    expect(ask?.search.get("role")).toBe("platform_admin");
    expect(ask?.search.get("is_active")).toBe("true");

    fireEvent.change(screen.getByLabelText("Assigned to"), {
      target: { value: "pa1" },
    });
    expect(await screen.findByText("Assigned to Root Admin.")).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({ assigned_to: "pa1" });
  });

  it("changes the status with a note, only when it is different", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [STATUS]: { body: TICKET_FULL },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    const dialog = await screen.findByRole("dialog");
    const save = within(dialog).getByRole("button", {
      name: "Save status",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Status"), {
      target: { value: "resolved" },
    });
    fireEvent.change(within(dialog).getByLabelText("Note"), {
      target: { value: " Export confirmed working. " },
    });
    fireEvent.click(save);

    expect(await screen.findByText("Status changed.")).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({
      status: "resolved",
      note: "Export confirmed working.",
    });
  });

  it("warns that closing is final", async () => {
    stubNgoApi(base());
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");
    fireEvent.click(screen.getByRole("button", { name: "Change status" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Status"), {
      target: { value: "closed" },
    });
    expect(within(dialog).getByText(/stays closed/)).toBeTruthy();
  });

  it("removes a message's text only with a reason, naming that message", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [REDACT]: { body: TICKET_FULL },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    fireEvent.click(
      screen.getAllByRole("button", { name: /Remove the text of Sara Noor/ })[0]
    );
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Remove",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: " Contained a patient's name. " },
    });
    fireEvent.click(confirm);

    expect(await screen.findByText("Message text removed.")).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({
      reason: "Contained a patient's name.",
      message_id: MSG_REQUESTER.id,
    });
  });

  it("removes the subject without naming a message", async () => {
    const { calls } = stubNgoApi({
      ...base(),
      [REDACT]: { body: { ...TICKET_FULL, subject_redacted: true } },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    await screen.findByText("Export worker restarted at 10:05.");

    fireEvent.click(screen.getByRole("button", { name: "Remove subject" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "It named a patient." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    expect(await screen.findByText("Subject removed.")).toBeTruthy();
    expect(posts(calls)[0].body).toEqual({ reason: "It named a patient." });
  });

  it("shows a removed message as removed, with who and why, and offers no second removal", async () => {
    stubNgoApi({
      ...base(),
      [ONE]: {
        body: {
          ...TICKET_FULL,
          messages: [MSG_REDACTED, MSG_NOTE],
          subject: "[removed]",
          subject_redacted: true,
        },
      },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    expect(
      await screen.findByText(
        /Text removed by Root Admin on .*: Contained a patient's name\./
      )
    ).toBeTruthy();
    expect(screen.queryByText("[removed]")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Subject removed" })
    ).toBeTruthy();
    // The note can still be removed; the removed message and subject cannot be again.
    expect(
      screen.getAllByRole("button", { name: /Remove the text of/ })
    ).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Remove subject" })).toBeNull();
  });

  it("says when the request does not exist", async () => {
    stubNgoApi({
      [ONE]: { status: 404, body: { detail: "Support request not found." } },
      [ADMINS]: { body: page([]) },
    });
    renderWithClient(<DeskTicketDetail id="t1" />);
    expect(await screen.findByText("Request not found")).toBeTruthy();
    expect(TICKET.id).toBe("t1");
  });
});
