import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { useLocations } from "../hooks/useLocations";
import { LOCATED, SITE } from "../testing/locations";
import { LocationCoordinatesModal } from "./LocationCoordinatesModal";

resetNgoTestState();

const PUT = "PUT /api/locations/l1/coordinates/";
const lat = () => screen.getByLabelText("Latitude") as HTMLInputElement;
const lon = () => screen.getByLabelText("Longitude") as HTMLInputElement;
const save = () =>
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
const type = (el: HTMLElement, value: string) =>
  fireEvent.change(el, { target: { value } });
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

describe("the position of a site", () => {
  it("starts empty when none is set and explains why it matters", () => {
    stubNgoApi({});
    renderWithClient(
      <LocationCoordinatesModal open onClose={() => {}} location={SITE} />
    );
    expect(lat().value).toBe("");
    expect(lon().value).toBe("");
    expect(screen.getByText(/cannot give an arrival estimate/)).toBeTruthy();
    // The reason to check it twice: the position steers where ambulances are sent.
    expect(
      screen.getByText(
        /steers emergency routing for every NGO bringing women to this site/
      )
    ).toBeTruthy();
    expect(screen.getByText("City Hospital, Gulshan")).toBeTruthy();
  });

  it("starts from the position on file", () => {
    stubNgoApi({});
    renderWithClient(
      <LocationCoordinatesModal open onClose={() => {}} location={LOCATED} />
    );
    expect(lat().value).toBe("24.860700");
    expect(lon().value).toBe("67.001100");
  });

  it("sends the two numbers and closes", async () => {
    const onClose = vi.fn();
    const { calls } = stubNgoApi({ [PUT]: { body: LOCATED } });
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={SITE} />
    );
    type(lat(), "24.8607");
    type(lon(), "67.0011");
    save();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls.find((c) => c.method === "PUT")!.body).toEqual({
      latitude: "24.8607",
      longitude: "67.0011",
    });
  });

  it("takes the position off when both are emptied", async () => {
    const onClose = vi.fn();
    const { calls } = stubNgoApi({ [PUT]: { body: SITE } });
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={LOCATED} />
    );
    type(lat(), "");
    type(lon(), "");
    save();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(calls.find((c) => c.method === "PUT")!.body).toEqual({
      latitude: null,
      longitude: null,
    });
  });

  it("sends nothing and says why when the numbers are wrong", () => {
    const { calls } = stubNgoApi({ [PUT]: { body: LOCATED } });
    renderWithClient(
      <LocationCoordinatesModal open onClose={() => {}} location={SITE} />
    );
    type(lat(), "124.8");
    type(lon(), "67.0");
    save();
    expect(
      screen.getByText("Latitude must be between -90 and 90.")
    ).toBeTruthy();
    type(lat(), "24.8");
    type(lon(), "");
    save();
    expect(
      screen.getByText(
        "Give both the latitude and the longitude, or leave both empty."
      )
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(0);
  });

  it("drops an old complaint once the numbers are right", async () => {
    const onClose = vi.fn();
    stubNgoApi({ [PUT]: { body: LOCATED } });
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={SITE} />
    );
    type(lat(), "124.8");
    type(lon(), "67.0");
    save();
    expect(
      screen.getByText("Latitude must be between -90 and 90.")
    ).toBeTruthy();
    type(lat(), "24.8");
    save();
    expect(
      screen.queryByText("Latitude must be between -90 and 90.")
    ).toBeNull();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("closes without sending anything when it is cancelled", async () => {
    const onClose = vi.fn();
    const { calls } = stubNgoApi({ [PUT]: { body: LOCATED } });
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={SITE} />
    );
    type(lat(), "24.8");
    type(lon(), "67.0");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await pause();
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(0);
  });

  it("holds both buttons while the position is on its way, so it cannot go twice", async () => {
    const onClose = vi.fn();
    stubNgoApi({});
    const sent = holdWrites();
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={SITE} />
    );
    type(lat(), "24.8");
    type(lon(), "67.0");
    save();
    const busy = (await screen.findByRole("button", {
      name: "Saving…",
    })) as HTMLButtonElement;
    expect(busy.disabled).toBe(true);
    const cancel = screen.getByRole("button", {
      name: "Cancel",
    }) as HTMLButtonElement;
    expect(cancel.disabled).toBe(true);
    fireEvent.click(busy);
    fireEvent.click(cancel);
    await pause();
    expect(sent).toEqual(["PUT"]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("keeps the dialog open and shows the server's words when it refuses", async () => {
    const onClose = vi.fn();
    stubNgoApi({
      [PUT]: {
        status: 403,
        body: {
          detail:
            "Only a hospital administrator can set a location's coordinates.",
        },
      },
    });
    renderWithClient(
      <LocationCoordinatesModal open onClose={onClose} location={SITE} />
    );
    type(lat(), "24.8");
    type(lon(), "67.0");
    save();
    expect(
      await screen.findByText(
        "Only a hospital administrator can set a location's coordinates."
      )
    ).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows the server's field message for a number it will not keep", async () => {
    stubNgoApi({
      [PUT]: {
        status: 400,
        body: {
          longitude: ["Send latitude and longitude together (or both null)."],
        },
      },
    });
    renderWithClient(
      <LocationCoordinatesModal open onClose={() => {}} location={SITE} />
    );
    type(lat(), "24.8");
    type(lon(), "67.0");
    save();
    expect(
      await screen.findByText(
        "Send latitude and longitude together (or both null)."
      )
    ).toBeTruthy();
  });

  it("reads the list of sites again after saving, so the table shows the new position", async () => {
    const onClose = vi.fn();
    const { calls } = stubNgoApi({
      [PUT]: { body: LOCATED },
      "GET /api/locations/": { body: { results: [] } },
    });
    function Watcher() {
      useLocations();
      return null;
    }
    renderWithClient(
      <>
        <Watcher />
        <LocationCoordinatesModal open onClose={onClose} location={SITE} />
      </>
    );
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET")).toHaveLength(1)
    );
    type(lat(), "24.8");
    type(lon(), "67.0");
    save();
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET")).toHaveLength(2)
    );
  });
});
