import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { portalKeys } from "@/features/portal/hooks/usePortalData";
import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  APPROVED,
  DISMISSED,
  NO_SCAN,
  PENDING,
  SCAN_ON_FILE,
} from "../testing/hospitalAccount";
import { AccountTab } from "./AccountTab";

resetNgoTestState();

const ME = "/api/organization/me";
const NONE = {
  status: 404,
  body: { detail: "No deactivation request has been made for this hospital." },
};
const view = () => renderWithClient(<AccountTab zone="Asia/Karachi" />);
/** A clock far from this computer's own (UTC+14), so a time shown on the wrong clock cannot pass. */
const FAR_ZONE = "Pacific/Kiritimati";
const pause = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));
/** Every write stays on its way for ever; reads are answered as before. Returns the writes that were sent. */
const holdWrites = () => {
  const real = globalThis.fetch;
  const sent: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) => {
      if (init?.method && init.method !== "GET") {
        sent.push(init.method);
        return new Promise<Response>(() => undefined);
      }
      return real(url, init);
    })
  );
  return sent;
};
const pdf = (name = "licence.pdf", type = "application/pdf") =>
  new File(["%PDF-1.4 x"], name, { type });
const choose = (file: File) =>
  fireEvent.change(screen.getByLabelText(/Replace the scan|Upload the scan/), {
    target: { files: [file] },
  });

describe("the licence scan", () => {
  it("shows when it came and a link that works for a few minutes", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: SCAN_ON_FILE },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    expect(
      await screen.findByText("On file since Mon 2 Nov, 14:30.")
    ).toBeTruthy();
    const link = screen.getByRole("link", { name: "Open licence.pdf" });
    expect(link.getAttribute("href")).toBe(SCAN_ON_FILE.link!.url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("link works for 5 min")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Replace" })).toBeTruthy();
    expect(screen.getByLabelText("Replace the scan")).toBeTruthy();
  });

  it("offers an upload, and no link, when nothing is on file", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    expect(await screen.findByText("No scan is on file.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Open/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Upload" })).toBeTruthy();
    expect(screen.getByLabelText("Upload the scan")).toBeTruthy();
  });

  it("says when the scan cannot be loaded, and does not offer an upload it cannot place", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: {
        status: 500,
        body: { detail: "The server is busy." },
      },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    expect(await screen.findByText("The server is busy.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Upload|Replace/ })).toBeNull();
  });

  it("sends the file as the field 'file' and shows the new scan", async () => {
    let on = false;
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: () => ({
        body: on ? SCAN_ON_FILE : NO_SCAN,
      }),
      [`POST ${ME}/license-image/`]: () => {
        on = true;
        return { status: 201, body: SCAN_ON_FILE };
      },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    expect(await screen.findByText("The scan was saved.")).toBeTruthy();
    expect(
      await screen.findByText("On file since Mon 2 Nov, 14:30.")
    ).toBeTruthy();
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.body).toBeInstanceOf(FormData);
    expect((post.body as FormData).get("file")).toBeInstanceOf(File);
    expect(((post.body as FormData).get("file") as File).name).toBe(
      "licence.pdf"
    );
  });

  it("checks the file before sending and sends nothing when it is wrong", async () => {
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");

    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(
      screen.getByText("Choose the scan of your licence first.")
    ).toBeTruthy();

    choose(pdf("notes.txt", "text/plain"));
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(screen.getByText("Use a JPEG, PNG, WebP or PDF file.")).toBeTruthy();

    // A write starts a moment after the click, so give a wrongly sent one time to show.
    await pause();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("forgets its own complaint about a file as soon as another is chosen", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf("notes.txt", "text/plain"));
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(screen.getByText("Use a JPEG, PNG, WebP or PDF file.")).toBeTruthy();
    choose(pdf());
    expect(screen.queryByText("Use a JPEG, PNG, WebP or PDF file.")).toBeNull();
  });

  it("starts again with no file chosen once a scan is saved", async () => {
    let on = false;
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: () => ({
        body: on ? SCAN_ON_FILE : NO_SCAN,
      }),
      [`POST ${ME}/license-image/`]: () => {
        on = true;
        return { status: 201, body: SCAN_ON_FILE };
      },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    await screen.findByText("The scan was saved.");

    // The saved file is not still chosen: pressing the button again asks for one.
    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(
      screen.getByText("Choose the scan of your licence first.")
    ).toBeTruthy();
    await pause();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  });

  it("holds the button while the scan is on its way, so it cannot go twice", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    const sent = holdWrites();
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    const busy = (await screen.findByRole("button", {
      name: "Uploading…",
    })) as HTMLButtonElement;
    expect(busy.disabled).toBe(true);
    fireEvent.click(busy);
    await pause();
    expect(sent).toEqual(["POST"]);
  });

  it("asks the hospital's own record to be read again once a scan is saved", async () => {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`POST ${ME}/license-image/`]: { status: 201, body: SCAN_ON_FILE },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    client.setQueryData(portalKeys.organization, { name: "Noor Hospital" });
    render(
      <QueryClientProvider client={client}>
        <AccountTab zone="Asia/Karachi" />
      </QueryClientProvider>
    );
    await screen.findByText("No scan is on file.");
    expect(client.getQueryState(portalKeys.organization)?.isInvalidated).toBe(
      false
    );
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    await screen.findByText("The scan was saved.");
    expect(client.getQueryState(portalKeys.organization)?.isInvalidated).toBe(
      true
    );
  });

  it("shows when the scan came on the hospital's clock, not this computer's", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: SCAN_ON_FILE },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    renderWithClient(<AccountTab zone={FAR_ZONE} />);
    expect(
      await screen.findByText("On file since Mon 2 Nov, 23:30.")
    ).toBeTruthy();
  });

  it("shows the server's own words when it refuses the file", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`POST ${ME}/license-image/`]: {
        status: 400,
        body: { file: ["That is not a real PDF."], code: "bad_pdf" },
      },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    expect(await screen.findByText("That is not a real PDF.")).toBeTruthy();
    expect(screen.queryByText("The scan was saved.")).toBeNull();
  });

  it("clears an old refusal when another file is chosen", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`POST ${ME}/license-image/`]: {
        status: 400,
        body: { file: ["That is not a real PDF."] },
      },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    await screen.findByText("No scan is on file.");
    choose(pdf());
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    await screen.findByText("That is not a real PDF.");
    choose(pdf("other.pdf"));
    expect(screen.queryByText("That is not a real PDF.")).toBeNull();
  });
});

describe("closing the account", () => {
  it("says so when the hospital has never asked", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    expect(
      await screen.findByText("You have never asked to close this account.")
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Ask to close this account" })
    ).toBeTruthy();
  });

  it("explains what asking does before it sends anything", async () => {
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    const d = within(screen.getByRole("dialog"));
    expect(
      d.getByText(/nobody at your hospital will be able to sign in/)
    ).toBeTruthy();
    expect(d.getByText(/Records are kept, not deleted/)).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("sends the reason, trimmed, and then shows the request waiting", async () => {
    let asked = false;
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: () =>
        asked ? { body: PENDING } : NONE,
      [`POST ${ME}/deactivation-request/`]: () => {
        asked = true;
        return { status: 201, body: PENDING };
      },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.change(screen.getByLabelText(/Why are you closing it/), {
      target: { value: "  We are merging.  " },
    });
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );

    expect(await screen.findByText("Waiting for a decision")).toBeTruthy();
    expect(
      screen.getByText(/A MomCare administrator has not decided yet/)
    ).toBeTruthy();
    expect(
      screen.getByText("Your reason: We are merging with another hospital.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      reason: "We are merging.",
    });
    // The dialog closed, and no second request can be made while one waits.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(
      screen.queryByRole("button", { name: "Ask to close this account" })
    ).toBeNull();
    expect(screen.getByText(/already waiting for a decision/)).toBeTruthy();
  });

  it("can be sent with no reason at all", async () => {
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
      [`POST ${ME}/deactivation-request/`]: {
        status: 201,
        body: { ...PENDING, reason: "" },
      },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        reason: "",
      })
    );
    expect(await screen.findByText("Waiting for a decision")).toBeTruthy();
    expect(screen.queryByText(/Your reason/)).toBeNull();
  });

  it("refuses a reason that is too long without sending it", async () => {
    const { calls } = stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.change(screen.getByLabelText(/Why are you closing it/), {
      target: { value: "a".repeat(1001) },
    });
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    expect(
      screen.getByText("The reason must be 1000 characters or fewer.")
    ).toBeTruthy();
    await pause();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("forgets its own complaint about the reason when the dialog is cancelled", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.change(screen.getByLabelText(/Why are you closing it/), {
      target: { value: "a".repeat(1001) },
    });
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    expect(
      screen.getByText("The reason must be 1000 characters or fewer.")
    ).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" })
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(
      screen.getByRole("button", { name: "Ask to close this account" })
    );
    expect(
      screen.queryByText("The reason must be 1000 characters or fewer.")
    ).toBeNull();
  });

  it("holds both buttons while the request is on its way, so it cannot go twice", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
    });
    const sent = holdWrites();
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    const busy = (await within(screen.getByRole("dialog")).findByRole(
      "button",
      { name: "Sending…" }
    )) as HTMLButtonElement;
    expect(busy.disabled).toBe(true);
    const cancel = within(screen.getByRole("dialog")).getByRole("button", {
      name: "Cancel",
    }) as HTMLButtonElement;
    expect(cancel.disabled).toBe(true);
    fireEvent.click(busy);
    fireEvent.click(cancel);
    await pause();
    expect(sent).toEqual(["POST"]);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("keeps the dialog and shows the server's words when it refuses", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
      [`POST ${ME}/deactivation-request/`]: {
        status: 400,
        body: {
          detail:
            "A deactivation request for this hospital is already pending review.",
        },
      },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    expect(
      await screen.findByText(
        "A deactivation request for this hospital is already pending review."
      )
    ).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("forgets the draft and the refusal when the dialog is cancelled", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: NONE,
      [`POST ${ME}/deactivation-request/`]: {
        status: 400,
        body: { detail: "Not now." },
      },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Ask to close this account" })
    );
    fireEvent.change(screen.getByLabelText(/Why are you closing it/), {
      target: { value: "draft" },
    });
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Send the request",
      })
    );
    await screen.findByText("Not now.");
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" })
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(
      screen.getByRole("button", { name: "Ask to close this account" })
    );
    expect(
      (screen.getByLabelText(/Why are you closing it/) as HTMLTextAreaElement)
        .value
    ).toBe("");
    expect(screen.queryByText("Not now.")).toBeNull();
  });

  it("shows a declined request with their note, and lets the hospital ask again", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: { body: DISMISSED },
    });
    view();
    expect(await screen.findByText("Not approved")).toBeTruthy();
    expect(screen.getByText(/Your hospital stays as it was/)).toBeTruthy();
    expect(
      screen.getByText("Their note: Please talk to us first.")
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Ask to close this account" })
    ).toBeTruthy();
  });

  it("shows an approved request", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: { body: APPROVED },
    });
    view();
    expect(await screen.findByText("Approved")).toBeTruthy();
    expect(
      screen.getByText(/Approved by Omar Raza on Wed 2 Dec, 15:00/)
    ).toBeTruthy();
  });

  it.each([
    [PENDING, "Waiting for a decision", "mc-badge-medium"],
    [APPROVED, "Approved", "mc-badge-high"],
    [DISMISSED, "Not approved", "mc-badge-neutral"],
  ])(
    "colours the answer %# by what it means for the hospital",
    async (request, label, tone) => {
      stubNgoApi({
        [`GET ${ME}/license-image/`]: { body: NO_SCAN },
        [`GET ${ME}/deactivation-request/`]: { body: request },
      });
      view();
      const badge = await screen.findByText(label);
      expect(badge.className).toContain(tone);
      // A refusal is not an alarm, and neither is waiting: only an approval (the account closes) is.
      if (tone !== "mc-badge-high")
        expect(badge.className).not.toContain("mc-badge-high");
      if (tone !== "mc-badge-medium")
        expect(badge.className).not.toContain("mc-badge-medium");
    }
  );

  it("shows when it was asked and decided on the hospital's clock, not this computer's", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: {
        body: { ...APPROVED, reviewed_at: "2026-12-02T03:00:00Z" },
      },
    });
    renderWithClient(<AccountTab zone={FAR_ZONE} />);
    expect(
      await screen.findByText(
        "Asked by Sana Malik on Tue 1 Dec, 22:00. Approved by Omar Raza on Wed 2 Dec, 17:00."
      )
    ).toBeTruthy();
  });

  it("says when the request cannot be loaded, other than 'never asked'", async () => {
    stubNgoApi({
      [`GET ${ME}/license-image/`]: { body: NO_SCAN },
      [`GET ${ME}/deactivation-request/`]: {
        status: 500,
        body: { detail: "The server is busy." },
      },
    });
    view();
    await waitFor(() =>
      expect(screen.getAllByText("The server is busy.").length).toBeGreaterThan(
        0
      )
    );
    expect(
      screen.queryByText("You have never asked to close this account.")
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Ask to close this account" })
    ).toBeNull();
  });
});
