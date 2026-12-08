import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  DISCHARGE_READY,
  EXPIRED,
  FAILED,
  QUEUED,
  READY,
  ZONE,
} from "../testing/printouts";
import { PrintoutsPanel } from "./PrintoutsPanel";

// A short poll, so a file that is still being built is read again without a long wait.
vi.mock("../words", async (original) => ({
  ...(await original<typeof import("../words")>()),
  POLL_MS: 20,
}));

resetNgoTestState();

const MAKE = "/api/pregnancies/pg1/printouts/";
const panel = () =>
  renderWithClient(<PrintoutsPanel pregnancyId="pg1" zone={ZONE} />);
const ask = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("asking for a printout", () => {
  it("offers both kinds, saying what each holds and when it can be made", () => {
    stubNgoApi({});
    panel();
    const card = screen.getByRole("article", { name: "Antenatal card" });
    expect(within(card).getByText(/Can be printed at any time\./)).toBeTruthy();
    const summary = screen.getByRole("article", { name: "Discharge summary" });
    expect(
      within(summary).getByText(
        /Needs the birth recorded, or her care to have ended\./
      )
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Mood screening answers are never printed\. English only\./
      )
    ).toBeTruthy();
  });

  it("sends the kind that was asked for", async () => {
    const { calls } = stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: QUEUED },
      "GET /api/printouts/pr1/": { body: QUEUED },
    });
    panel();
    ask("Make the antenatal card");
    await screen.findByRole("article", { name: /Antenatal card asked/ });
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      kind: "antenatal_card",
    });
  });

  it("sends the discharge summary when that one was asked for", async () => {
    const { calls } = stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: DISCHARGE_READY },
      "GET /api/printouts/pr2/": { body: DISCHARGE_READY },
    });
    panel();
    ask("Make the discharge summary");
    await screen.findByRole("article", { name: /Discharge summary asked/ });
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      kind: "discharge_summary",
    });
  });

  it("shows nothing asked until something is", () => {
    stubNgoApi({});
    panel();
    expect(screen.queryByText("Asked on this page")).toBeNull();
  });

  it("keeps both buttons from being pressed again while one is being asked", async () => {
    // The stub answers at once, so the request is held open by replacing fetch with one that never answers.
    stubNgoApi({});
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    panel();
    ask("Make the antenatal card");
    await waitFor(() =>
      expect(
        (screen.getByRole("button", { name: "Asking…" }) as HTMLButtonElement)
          .disabled
      ).toBe(true)
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Make the discharge summary",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("lists the newest first, with the time it was asked on the branch's clock", async () => {
    stubNgoApi({
      [`POST ${MAKE}`]: (req) => ({
        status: 202,
        body:
          (req.body as { kind: string }).kind === "antenatal_card"
            ? READY
            : DISCHARGE_READY,
      }),
      "GET /api/printouts/pr1/": { body: READY },
      "GET /api/printouts/pr2/": { body: DISCHARGE_READY },
    });
    panel();
    ask("Make the antenatal card");
    await screen.findByRole("article", {
      name: "Antenatal card asked Tue 8 Dec, 11:00",
    });
    ask("Make the discharge summary");
    await screen.findByRole("article", {
      name: "Discharge summary asked Tue 8 Dec, 11:00",
    });
    const rows = screen
      .getAllByRole("article")
      .filter((a) => /asked/.test(a.getAttribute("aria-label") ?? ""));
    expect(rows.map((r) => r.getAttribute("aria-label"))).toEqual([
      "Discharge summary asked Tue 8 Dec, 11:00",
      "Antenatal card asked Tue 8 Dec, 11:00",
    ]);
  });
});

describe("a file being built", () => {
  it("is read again until it is ready, and then offers the download", async () => {
    let reads = 0;
    stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: QUEUED },
      "GET /api/printouts/pr1/": () => {
        reads += 1;
        return { body: reads < 3 ? { ...QUEUED, status: "running" } : READY };
      },
    });
    panel();
    ask("Make the antenatal card");
    const row = await screen.findByRole("article", {
      name: /Antenatal card asked/,
    });
    expect(within(row).getByText("Waiting to start")).toBeTruthy();
    await waitFor(() => expect(within(row).getByText("Ready")).toBeTruthy());
    expect(reads).toBeGreaterThanOrEqual(3);
  });

  it("stops reading once it is ready", async () => {
    const { calls } = stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: READY },
      "GET /api/printouts/pr1/": { body: READY },
    });
    panel();
    ask("Make the antenatal card");
    await screen.findByText("Ready");
    const reads = () => calls.filter((c) => c.method === "GET").length;
    await new Promise((r) => setTimeout(r, 150));
    const settled = reads();
    await new Promise((r) => setTimeout(r, 150));
    expect(reads()).toBe(settled);
  });
});

describe("a file that is ready", () => {
  const ready = async () => {
    const stub = stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: READY },
      "GET /api/printouts/pr1/": { body: READY },
    });
    panel();
    ask("Make the antenatal card");
    const row = await screen.findByRole("article", {
      name: /Antenatal card asked/,
    });
    await within(row).findByText("Ready");
    return { ...stub, row };
  };

  it("opens the signed link in a new tab without handing the page to it", async () => {
    const { row } = await ready();
    const link = within(row).getByRole("link", { name: /Download/ });
    expect(link.getAttribute("href")).toBe(
      "https://files.example.test/printouts/pr1?token=abc"
    );
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("says how long the link works and until when the file stays", async () => {
    const { row } = await ready();
    expect(
      within(row).getByText(/The link works for 5 minutes\./)
    ).toBeTruthy();
    expect(
      within(row).getByText(/the file stays until Tue 8 Dec, 23:00/)
    ).toBeTruthy();
  });

  it("asks for a fresh link when the first has run out", async () => {
    const { row, calls } = await ready();
    const before = calls.filter((c) => c.method === "GET").length;
    fireEvent.click(within(row).getByRole("button", { name: "New link" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET").length).toBeGreaterThan(
        before
      )
    );
  });
});

describe("a file that is not available", () => {
  it("shows why a build failed, and offers no download", async () => {
    stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: FAILED },
      "GET /api/printouts/pr1/": { body: FAILED },
    });
    panel();
    ask("Make the antenatal card");
    const row = await screen.findByRole("article", {
      name: /Antenatal card asked/,
    });
    expect(await within(row).findByText("Failed")).toBeTruthy();
    expect(within(row).getByRole("alert").textContent).toBe(
      "The file could not be built."
    );
    expect(within(row).queryByRole("link")).toBeNull();
  });

  it("says an expired file was removed, and offers no download", async () => {
    stubNgoApi({
      [`POST ${MAKE}`]: { status: 202, body: EXPIRED },
      "GET /api/printouts/pr1/": { body: EXPIRED },
    });
    panel();
    ask("Make the antenatal card");
    const row = await screen.findByRole("article", {
      name: /Antenatal card asked/,
    });
    expect(
      await within(row).findByText(
        "The file has been removed. Ask for it again."
      )
    ).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
  });
});

describe("a refusal", () => {
  it("shows the server's sentence once for a discharge summary that is too early, and keeps the page", async () => {
    const sentence =
      "There is no birth on record yet, so there is nothing to summarise.";
    stubNgoApi({
      [`POST ${MAKE}`]: {
        status: 409,
        body: { detail: sentence, code: "nothing_yet" },
      },
    });
    panel();
    ask("Make the discharge summary");
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getAllByText(sentence)).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "Make the antenatal card" })
    ).toBeTruthy();
  });

  it("clears an old refusal when the next ask is made", async () => {
    let first = true;
    stubNgoApi({
      [`POST ${MAKE}`]: () => {
        if (first) {
          first = false;
          return {
            status: 409,
            body: { detail: "Too early.", code: "nothing_yet" },
          };
        }
        return { status: 202, body: READY };
      },
      "GET /api/printouts/pr1/": { body: READY },
    });
    panel();
    ask("Make the discharge summary");
    await screen.findByText("Too early.");
    ask("Make the antenatal card");
    await waitFor(() => expect(screen.queryByText("Too early.")).toBeNull());
  });

  it("tells a switched-off feature from any other refusal", async () => {
    stubNgoApi({
      [`POST ${MAKE}`]: {
        status: 403,
        body: { detail: "Off.", code: "feature_disabled" },
      },
    });
    panel();
    ask("Make the antenatal card");
    expect(
      await screen.findByText(/Printouts are switched off for this hospital/)
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Make the antenatal card" })
    ).toBeNull();
  });
});
