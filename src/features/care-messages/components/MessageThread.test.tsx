import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  DANGER_MESSAGE,
  NOW,
  SELF_HARM_MESSAGE,
  TEAM_REPLY,
  ZONE,
  message,
  thread,
} from "../testing/messages";
import { DANGER_SIGN_TEXT, EXPECTATION_TEXT } from "../words";
import { MessageThread } from "./MessageThread";

resetNgoTestState();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const URL = "/api/patients/p1/messages/";
const HANDLED = "/api/patients/p1/messages/handled/";
const HERS = message();

const show = (props: Partial<Parameters<typeof MessageThread>[0]> = {}) =>
  renderWithClient(<MessageThread patientId="p1" zone={ZONE} {...props} />);

const gets = (calls: { method: string; pathname: string }[], path: string) =>
  calls.filter((c) => c.method === "GET" && c.pathname === path).length;

describe("her conversation", () => {
  it("shows her messages on the left and the team's on the right, oldest at the top", async () => {
    // Newest first from the server.
    stubNgoApi({ [`GET ${URL}`]: { body: thread([HERS, TEAM_REPLY]) } });
    show();
    const log = await screen.findByRole("log", { name: "Conversation" });
    const bubbles = within(log).getAllByRole("article");
    expect(bubbles.map((b) => b.getAttribute("aria-label"))).toEqual([
      "Care team message",
      "Her message",
    ]);
    expect(within(bubbles[0]).getByText("Ayesha Khan · Doctor")).toBeTruthy();
    expect(within(bubbles[0]).getByText(/read by her/)).toBeTruthy();
    // 05:00 UTC is 10:00 in Karachi.
    expect(within(bubbles[1]).getByText(/Mon 21 Dec, 10:00/)).toBeTruthy();
  });

  it("says what is waiting, when it is due and who owns it", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: thread([HERS]) } });
    show();
    expect(await screen.findByText(/1 waiting for an answer/)).toBeTruthy();
    expect(screen.getByText("Due in 19 h")).toBeTruthy();
    expect(screen.getByText(/Owner: Ayesha Khan \(task\)/)).toBeTruthy();
    expect(screen.getByText(EXPECTATION_TEXT)).toBeTruthy();
  });

  it("offers her phone, from the thread itself, as a call link", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: thread([HERS]) } });
    show();
    const call = await screen.findByRole("link", { name: /Call/ });
    expect(call.getAttribute("href")).toBe("tel:+92 300 1112223");
  });

  it("highlights a danger-sign message with its signs and says it raised no alert", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: thread([DANGER_MESSAGE]) } });
    show();
    const log = await screen.findByRole("log");
    const bubble = within(log).getByRole("article");
    expect(bubble.getAttribute("data-urgent")).toBe("true");
    expect(within(bubble).getByText("Severe headache")).toBeTruthy();
    expect(within(bubble).getByText("Blurred vision")).toBeTruthy();
    expect(within(bubble).getByText(DANGER_SIGN_TEXT)).toBeTruthy();
    expect(screen.queryByText(/self-harm/)).toBeNull();
  });

  it("puts a red 'contact her now' banner over a possible self-harm message", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: thread([SELF_HARM_MESSAGE]) } });
    show();
    const banner = await screen.findByText(
      "Possible self-harm wording; contact her now: +92 300 1112223"
    );
    expect(banner.className).toContain("mc-alert-error");
    const bubble = within(screen.getByRole("log")).getByRole("article");
    expect(
      within(bubble).getByText("Possible self-harm wording; contact her now")
    ).toBeTruthy();
    expect(screen.queryByText(DANGER_SIGN_TEXT)).toBeNull();
  });

  it("sends a reply, then reloads the conversation", async () => {
    const answered = message({
      is_open: false,
      handled_at: "2026-12-21T10:00:00Z",
      handled_how: "reply",
      handled_by: {
        id: "u1",
        name: "Ayesha Khan",
        role: "provider",
        role_label: "Doctor",
      },
    });
    const reply = message({
      id: "m9",
      direction: "from_team",
      author: {
        id: "u1",
        name: "Ayesha Khan",
        role: "provider",
        role_label: "Doctor",
      },
      text: "Yes, rest after lunch and drink water.",
      created_at: "2026-12-21T10:00:00Z",
      due_at: null,
      is_open: false,
      task_id: null,
    });
    let sent = false;
    const { calls } = stubNgoApi({
      [`GET ${URL}`]: () => ({
        body: sent ? thread([reply, answered]) : thread([HERS]),
      }),
      [`POST ${URL}`]: () => {
        sent = true;
        return { status: 201, body: { message: reply, handled: 1 } };
      },
    });
    show();
    const box = await screen.findByLabelText("Reply to her");
    const send = screen.getByRole("button", { name: "Send" });
    expect((send as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(box, {
      target: { value: "  Yes, rest after lunch and drink water. " },
    });
    expect(screen.getByText("41/1000")).toBeTruthy();
    fireEvent.click(send);
    expect(
      await screen.findByText("Yes, rest after lunch and drink water.")
    ).toBeTruthy();
    const post = calls.find((c) => c.method === "POST");
    expect(post?.body).toEqual({
      text: "Yes, rest after lunch and drink water.",
    });
    expect(gets(calls, URL)).toBeGreaterThanOrEqual(2);
    expect(await screen.findByText("Answered by Ayesha Khan")).toBeTruthy();
    expect((box as HTMLTextAreaElement).value).toBe("");
    // Nothing waits any more, so there is nothing to mark handled.
    expect(screen.queryByRole("button", { name: /Mark handled/ })).toBeNull();
  });

  it("limits a reply to 1000 characters", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: thread([HERS]) } });
    show();
    const box = (await screen.findByLabelText(
      "Reply to her"
    )) as HTMLTextAreaElement;
    expect(box.maxLength).toBe(1000);
  });

  it("marks her messages handled without a reply, with a note", async () => {
    let handled = false;
    const { calls } = stubNgoApi({
      [`GET ${URL}`]: () => ({
        body: handled
          ? thread([
              message({
                is_open: false,
                handled_at: "2026-12-21T10:00:00Z",
                handled_how: "marked",
                handled_by: {
                  id: "u1",
                  name: "Ayesha Khan",
                  role: "provider",
                  role_label: "Doctor",
                },
                handled_note: "Called her, she is fine.",
              }),
            ])
          : thread([HERS]),
      }),
      [`POST ${HANDLED}`]: () => {
        handled = true;
        return { body: { handled: 1 } };
      },
    });
    show();
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark handled without reply" })
    );
    fireEvent.change(screen.getByLabelText("Note (optional)"), {
      target: { value: "Called her, she is fine." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Mark handled" }));
    expect(
      await screen.findByText(
        "Handled without a reply by Ayesha Khan: Called her, she is fine."
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.pathname === HANDLED)?.body).toEqual({
      note: "Called her, she is fine.",
    });
  });

  it("says so when someone else answered first (409 nothing_open), and reloads", async () => {
    let refused = false;
    const { calls } = stubNgoApi({
      [`GET ${URL}`]: () => ({
        body: refused
          ? thread([
              message({
                is_open: false,
                handled_at: NOW.toISOString(),
                handled_how: "reply",
              }),
            ])
          : thread([HERS]),
      }),
      [`POST ${HANDLED}`]: () => {
        refused = true;
        return {
          status: 409,
          body: {
            detail: "She has no message waiting for an answer.",
            code: "nothing_open",
          },
        };
      },
    });
    show();
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark handled without reply" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark handled" }));
    expect(
      await screen.findByText(/someone has already answered her/)
    ).toBeTruthy();
    expect(calls.find((c) => c.pathname === HANDLED)?.body).toEqual({});
    await waitFor(() => expect(gets(calls, URL)).toBeGreaterThanOrEqual(2));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says the switch is off, and who can turn it on", async () => {
    stubNgoApi({
      [`GET ${URL}`]: {
        status: 403,
        body: { detail: "Switched off.", code: "feature_disabled" },
      },
    });
    show();
    expect(
      await screen.findByText(/Care messages are switched off/)
    ).toBeTruthy();
    expect(screen.queryByLabelText("Reply to her")).toBeNull();
  });
});

describe("the Messages section of her record", () => {
  it("renders her conversation with the reply box, and warns when she has no app to read it", async () => {
    const base = thread([]);
    stubNgoApi({
      [`GET ${URL}`]: {
        body: {
          ...base,
          patient: { ...base.patient!, phone: null, has_app_account: false },
        },
      },
    });
    show();
    expect(
      await screen.findByRole("heading", { name: "Messages" })
    ).toBeTruthy();
    expect(await screen.findByText("No messages yet")).toBeTruthy();
    expect(screen.getByText(/She has no app account/)).toBeTruthy();
    expect(screen.getByLabelText("Reply to her")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Call/ })).toBeNull();
  });
});
