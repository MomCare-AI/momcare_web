import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import {
  stubNgoApi,
  type StubCall,
  type StubRoute,
} from "@/features/ngo/testing/stubNgoApi";

import { REQUESTED } from "../testing/emergencies";

// A real map cannot draw in the test browser: this stand-in "clicks" a point
// the way the map does, and shows where the pin is.
vi.mock("@/shared/ui/MapPicker", () => ({
  MapPicker: ({
    value,
    start,
    onPick,
  }: {
    value: { lat: number; lng: number } | null;
    start?: { lat: number; lng: number } | null;
    onPick: (p: { lat: number; lng: number }) => void;
  }) => (
    <div>
      <span data-testid="pin">
        {value ? `${value.lat},${value.lng}` : "none"}
      </span>
      <span data-testid="map-start">
        {start ? `${start.lat},${start.lng}` : "world"}
      </span>
      <button
        type="button"
        onClick={() => onPick({ lat: 31.520412, lng: 74.358749 })}
      >
        Point on the map
      </button>
    </div>
  ),
}));
import { RequestAmbulanceButton } from "./RequestAmbulance";

resetNgoTestState();
afterEach(() => vi.restoreAllMocks());

const BASE = "/api/emergencies/";
const CONSENTS = "/api/patients/p1/consents/";
const consent = (granted: boolean) => ({
  count: 1,
  results: [
    {
      purpose: "emergency_location",
      granted,
      decided_at: "2026-12-01T08:00:00Z",
    },
  ],
});
const dialog = () => within(screen.getByRole("dialog"));
const posts = (calls: StubCall[]) => calls.filter((c) => c.method === "POST");

const start = async (
  routes: Record<string, StubRoute> = {},
  alertId?: string
) => {
  const stub = stubNgoApi({
    [`GET ${CONSENTS}`]: { body: consent(false) },
    [`POST ${BASE}`]: { status: 201, body: REQUESTED },
    ...routes,
  });
  renderWithClient(
    <RequestAmbulanceButton
      patientId="p1"
      name="Amina Khan"
      alertId={alertId}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Request an ambulance" }));
  await screen.findByRole("dialog");
  return stub;
};
const send = () =>
  fireEvent.click(
    dialog().getByRole("button", { name: "Request the ambulance" })
  );
const choose = (label: "Urgent" | "Critical") =>
  fireEvent.click(
    dialog().getByRole("radio", { name: new RegExp(`^${label}`) })
  );

describe("the button", () => {
  it("opens the request and sends nothing by itself", async () => {
    const { calls } = await start();
    expect(
      dialog().getByText(/Verified NGOs covering her district are asked/)
    ).toBeTruthy();
    expect(
      dialog().getByText(/Nothing is sent until you confirm\./)
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("puts it away without sending anything", async () => {
    const { calls } = await start();
    fireEvent.click(dialog().getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls)).toHaveLength(0);
  });

  it("reads her consents from her own record", async () => {
    const { calls } = await start();
    expect(calls.some((c) => c.pathname === CONSENTS)).toBe(true);
  });
});

describe("the request", () => {
  it("offers urgent and critical with a sentence each, and neither is chosen", async () => {
    await start();
    expect(
      dialog().getByText("She needs to be moved soon, and is stable for now.")
    ).toBeTruthy();
    expect(dialog().getByText(/A life-threatening emergency/)).toBeTruthy();
    for (const r of dialog().getAllByRole("radio"))
      expect((r as HTMLInputElement).checked).toBe(false);
  });

  it("will not send without a severity", async () => {
    const { calls } = await start({
      [`GET ${CONSENTS}`]: { body: consent(true) },
    });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    send();
    expect(await dialog().findByText("Choose how serious it is.")).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("asks staff to confirm her location when she has not agreed in the app", async () => {
    const { calls } = await start();
    choose("Critical");
    send();
    expect(
      await dialog().findByText(
        "Confirm she agrees to share her location with the ambulance service."
      )
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("asks again when she once agreed and then withdrew", async () => {
    await start({ [`GET ${CONSENTS}`]: { body: consent(false) } });
    expect(
      await dialog().findByLabelText(
        /She agrees to share her location with the ambulance service for this request/
      )
    ).toBeTruthy();
    expect(
      dialog().queryByText(
        "She has agreed to share her location with the ambulance service."
      )
    ).toBeNull();
  });

  it("does not ask when her standing consent is on record, and sends no confirmation of its own", async () => {
    const { calls } = await start({
      [`GET ${CONSENTS}`]: { body: consent(true) },
    });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    expect(dialog().queryByLabelText(/She agrees to share/)).toBeNull();
    choose("Urgent");
    send();
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({
      patient: "p1",
      severity: "urgent",
      consent_confirmed: false,
    });
  });

  it("asks while her consents are still loading or could not be read", async () => {
    await start({
      [`GET ${CONSENTS}`]: { status: 500, body: { detail: "No." } },
    });
    expect(await dialog().findByLabelText(/She agrees to share/)).toBeTruthy();
  });

  it("sends the severity, the staff confirmation and the alert it came from", async () => {
    const { calls } = await start({}, "al1");
    choose("Critical");
    fireEvent.click(await dialog().findByLabelText(/She agrees to share/));
    send();
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(BASE);
    expect(posts(calls)[0].body).toEqual({
      patient: "p1",
      severity: "critical",
      consent_confirmed: true,
      alert: "al1",
    });
  });

  it("sends where to find her, the number, and the coordinates as numbers", async () => {
    const { calls } = await start();
    choose("Urgent");
    fireEvent.click(await dialog().findByLabelText(/She agrees to share/));
    fireEvent.change(dialog().getByLabelText("Where to find her"), {
      target: { value: "  House 4, Gulberg  " },
    });
    fireEvent.change(dialog().getByLabelText("Number to call her on"), {
      target: { value: "+92 300 1234567" },
    });
    fireEvent.change(dialog().getByLabelText("Latitude"), {
      target: { value: "31.5204" },
    });
    fireEvent.change(dialog().getByLabelText("Longitude"), {
      target: { value: "74.3587" },
    });
    send();
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({
      patient: "p1",
      severity: "urgent",
      consent_confirmed: true,
      address: "House 4, Gulberg",
      callback_phone: "+92 300 1234567",
      latitude: 31.5204,
      longitude: 74.3587,
    });
  });

  it("fills the coordinates from a point on the map and sends them", async () => {
    const { calls } = await start();
    choose("Urgent");
    fireEvent.click(await dialog().findByLabelText(/She agrees to share/));
    expect(dialog().getByTestId("pin").textContent).toBe("none");
    fireEvent.click(dialog().getByRole("button", { name: "Point on the map" }));
    expect(
      (dialog().getByLabelText("Latitude") as HTMLInputElement).value
    ).toBe("31.520412");
    expect(
      (dialog().getByLabelText("Longitude") as HTMLInputElement).value
    ).toBe("74.358749");
    expect(dialog().getByTestId("pin").textContent).toBe("31.520412,74.358749");
    send();
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toMatchObject({
      latitude: 31.520412,
      longitude: 74.358749,
    });
  });

  it("moves the pin when the numbers are typed, and opens on her hospital's branch", async () => {
    await start({
      "GET /api/locations/": {
        body: {
          count: 2,
          results: [
            { id: "l0", is_active: false, latitude: "1", longitude: "2" },
            { id: "l1", is_active: true, latitude: "31.5", longitude: "74.3" },
          ],
        },
      },
    });
    await waitFor(() =>
      expect(dialog().getByTestId("map-start").textContent).toBe("31.5,74.3")
    );
    fireEvent.change(dialog().getByLabelText("Latitude"), {
      target: { value: "24.86" },
    });
    expect(dialog().getByTestId("pin").textContent).toBe("none");
    fireEvent.change(dialog().getByLabelText("Longitude"), {
      target: { value: "67.01" },
    });
    expect(dialog().getByTestId("pin").textContent).toBe("24.86,67.01");
  });

  it("says what a blank address and number mean", async () => {
    await start();
    expect(
      dialog().getAllByText("Blank uses the address on her record.")
    ).toHaveLength(1);
    expect(
      dialog().getByText("Blank uses the number on her record.")
    ).toBeTruthy();
    expect(dialog().getByText(/Coordinates are optional/)).toBeTruthy();
  });

  it("limits the address to what the server takes", async () => {
    await start();
    expect(
      (dialog().getByLabelText("Where to find her") as HTMLInputElement)
        .maxLength
    ).toBe(255);
  });

  it("keeps only phone characters in the number", async () => {
    await start();
    const phone = dialog().getByLabelText(
      "Number to call her on"
    ) as HTMLInputElement;
    fireEvent.change(phone, { target: { value: "0300-abc-1234567" } });
    expect(phone.value).not.toMatch(/[a-z]/i);
  });

  it("will not send one coordinate without the other, or one out of range", async () => {
    const { calls } = await start({
      [`GET ${CONSENTS}`]: { body: consent(true) },
    });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    choose("Urgent");
    fireEvent.change(dialog().getByLabelText("Latitude"), {
      target: { value: "31.5" },
    });
    send();
    expect(
      await dialog().findByText(
        "Give latitude and longitude together, or neither."
      )
    ).toBeTruthy();
    fireEvent.change(dialog().getByLabelText("Longitude"), {
      target: { value: "200" },
    });
    send();
    expect(
      await dialog().findByText("Longitude must be between -180 and 180.")
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("marks the fields that are wrong", async () => {
    await start({ [`GET ${CONSENTS}`]: { body: consent(true) } });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    choose("Urgent");
    fireEvent.change(dialog().getByLabelText("Latitude"), {
      target: { value: "95" },
    });
    fireEvent.change(dialog().getByLabelText("Longitude"), {
      target: { value: "10" },
    });
    send();
    await dialog().findByText("Latitude must be between -90 and 90.");
    expect(
      dialog().getByLabelText("Latitude").getAttribute("aria-invalid")
    ).toBe("true");
    expect(
      dialog().getByLabelText("Longitude").getAttribute("aria-invalid")
    ).toBe("false");
  });

  it("clears an old problem when the request is tried again", async () => {
    await start({ [`GET ${CONSENTS}`]: { body: consent(true) } });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    send();
    await dialog().findByText("Choose how serious it is.");
    choose("Urgent");
    send();
    await waitFor(() =>
      expect(dialog().queryByText("Choose how serious it is.")).toBeNull()
    );
  });
});

describe("what comes back", () => {
  const ready = async (routes: Record<string, StubRoute> = {}) => {
    const stub = await start({
      [`GET ${CONSENTS}`]: { body: consent(true) },
      ...routes,
    });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    choose("Critical");
    return stub;
  };

  it("says it was sent, and links to the case", async () => {
    await ready();
    send();
    expect(await dialog().findByText("Ambulance requested")).toBeTruthy();
    expect(
      dialog().getByText(
        /The request was sent to the NGOs covering her area\. The first to accept takes the case/
      )
    ).toBeTruthy();
    expect(
      dialog()
        .getByRole("link", { name: "Follow the case" })
        .getAttribute("href")
    ).toBe("/dashboard/emergencies?case=e1");
    expect(
      dialog().queryByRole("button", { name: "Request the ambulance" })
    ).toBeNull();
  });

  it("can be put away after it was sent", async () => {
    await ready();
    send();
    fireEvent.click(await dialog().findByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows the server's sentence when it refuses, and keeps the form", async () => {
    await ready({
      [`POST ${BASE}`]: {
        status: 400,
        body: {
          detail: "Her location consent is needed.",
          code: "consent_required",
        },
      },
    });
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Her location consent is needed."
    );
    expect(dialog().queryByText("Ambulance requested")).toBeNull();
    expect(
      (dialog().getByRole("radio", { name: /^Critical/ }) as HTMLInputElement)
        .checked
    ).toBe(true);
    expect(
      dialog().queryByRole("link", {
        name: "Open the case that is already running",
      })
    ).toBeNull();
  });

  it("links to the case that is already running", async () => {
    await ready({
      [`POST ${BASE}`]: {
        status: 409,
        body: {
          detail: "She already has an open emergency.",
          code: "case_already_open",
          case_id: "e9",
        },
      },
    });
    send();
    const alert = await dialog().findByRole("alert");
    expect(
      within(alert).getByText("She already has an open emergency.")
    ).toBeTruthy();
    expect(
      within(alert)
        .getByRole("link", { name: "Open the case that is already running" })
        .getAttribute("href")
    ).toBe("/dashboard/emergencies?case=e9");
  });

  it("offers no link when the server names no case", async () => {
    await ready({
      [`POST ${BASE}`]: {
        status: 409,
        body: {
          detail: "She already has an open emergency.",
          code: "case_already_open",
        },
      },
    });
    send();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "She already has an open emergency."
    );
    expect(
      dialog().queryByRole("link", {
        name: "Open the case that is already running",
      })
    ).toBeNull();
  });

  it("forgets the old refusal when it is tried again", async () => {
    let n = 0;
    await ready({
      [`POST ${BASE}`]: () => {
        n += 1;
        return n === 1
          ? {
              status: 409,
              body: {
                detail: "She already has an open emergency.",
                code: "case_already_open",
                case_id: "e9",
              },
            }
          : { status: 201, body: REQUESTED };
      },
    });
    send();
    await dialog().findByRole("link", {
      name: "Open the case that is already running",
    });
    send();
    expect(await dialog().findByText("Ambulance requested")).toBeTruthy();
  });

  it("holds both buttons while it sends", async () => {
    await ready();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    send();
    const busy = await dialog().findByRole("button", { name: "Sending…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(
      (dialog().getByRole("button", { name: "Not yet" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });
});

describe("the request, more closely", () => {
  it("does not take a consent she gave for something else as agreement to share her location", async () => {
    await start({
      [`GET ${CONSENTS}`]: {
        body: {
          count: 2,
          results: [
            {
              purpose: "family_alerts",
              granted: true,
              decided_at: "2026-12-01T08:00:00Z",
            },
            {
              purpose: "emergency_location",
              granted: false,
              decided_at: "2026-12-01T08:00:00Z",
            },
          ],
        },
      },
    });
    // Give the answer time to arrive: before it does, nothing is on record either way.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });
    expect(
      dialog().queryByText(
        "She has agreed to share her location with the ambulance service."
      )
    ).toBeNull();
    expect(dialog().getByLabelText(/She agrees to share/)).toBeTruthy();
  });

  it("does not open when the button only receives focus", async () => {
    stubNgoApi({ [`GET ${CONSENTS}`]: { body: consent(false) } });
    renderWithClient(
      <RequestAmbulanceButton patientId="p1" name="Amina Khan" />
    );
    const button = screen.getByRole("button", { name: "Request an ambulance" });
    act(() => button.focus());
    fireEvent.focus(button);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("forgets the server's last refusal when it is tried again with something wrong", async () => {
    await start({
      [`GET ${CONSENTS}`]: { body: consent(true) },
      [`POST ${BASE}`]: {
        status: 400,
        body: {
          detail: "Her location consent is needed.",
          code: "consent_required",
        },
      },
    });
    await dialog().findByText(
      "She has agreed to share her location with the ambulance service."
    );
    choose("Critical");
    send();
    await dialog().findByText("Her location consent is needed.");
    fireEvent.change(dialog().getByLabelText("Latitude"), {
      target: { value: "31.5" },
    });
    send();
    expect(
      await dialog().findByText(
        "Give latitude and longitude together, or neither."
      )
    ).toBeTruthy();
    expect(dialog().queryByText("Her location consent is needed.")).toBeNull();
    expect(dialog().queryByRole("alert")).toBeNull();
  });
});
