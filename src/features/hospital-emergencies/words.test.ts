import { describe, expect, it } from "vitest";

import {
  CANCELLED,
  CLOSED,
  EN_ROUTE,
  HANDED,
  NO_PATIENT,
  REQUESTED,
} from "./testing/emergencies";
import type { CaseStatus } from "./types";
import {
  ADDRESS_MAX,
  MESSAGE_MAX,
  NOTE_MAX,
  REASON_MAX,
  SEVERITY_BADGE,
  SIDE_LABEL,
  STATUS_BADGE,
  VIEW_OPTIONS,
  ageText,
  buildRequest,
  cancelProblem,
  cancelText,
  canCancel,
  canClose,
  closeProblem,
  durationText,
  emptyRequest,
  etaText,
  isOpen,
  messageProblem,
  requestProblems,
  responseText,
  whoText,
} from "./words";

const ALL: CaseStatus[] = [
  "requested",
  "accepted",
  "dispatched",
  "en_route",
  "arrived",
  "handed_to_hospital",
  "closed",
  "cancelled",
];
const at = (status: CaseStatus) => ({ status });

describe("which cases are open, and what the hospital may do with them", () => {
  it("counts every step up to the handover as open, and a closed or cancelled case as finished", () => {
    expect(ALL.filter((s) => isOpen(at(s)))).toEqual([
      "requested",
      "accepted",
      "dispatched",
      "en_route",
      "arrived",
      "handed_to_hospital",
    ]);
  });

  it("lets the hospital stop any open case, and no finished one", () => {
    expect(ALL.filter((s) => canCancel(at(s)))).toEqual([
      "requested",
      "accepted",
      "dispatched",
      "en_route",
      "arrived",
      "handed_to_hospital",
    ]);
  });

  it("lets the hospital close a case only once she has been handed over", () => {
    expect(ALL.filter((s) => canClose(at(s)))).toEqual(["handed_to_hospital"]);
  });
});

describe("the list's choices and colours", () => {
  it("opens on what is open now, then finished, then everything", () => {
    expect(VIEW_OPTIONS.map((o) => [o.value, o.label])).toEqual([
      ["open", "Open now"],
      ["finished", "Finished"],
      ["all", "All"],
    ]);
  });

  it("colours a critical case red and an urgent one amber, and a request nobody took amber too", () => {
    expect(SEVERITY_BADGE.critical).toBe("mc-badge mc-badge-high");
    expect(SEVERITY_BADGE.urgent).toBe("mc-badge mc-badge-medium");
    expect(STATUS_BADGE.requested).toBe("mc-badge mc-badge-medium");
    expect(STATUS_BADGE.handed_to_hospital).toBe("mc-badge mc-badge-stable");
    expect(STATUS_BADGE.closed).toBe("mc-badge mc-badge-neutral");
    expect(STATUS_BADGE.cancelled).toBe("mc-badge mc-badge-neutral");
    for (const s of ["accepted", "dispatched", "en_route", "arrived"] as const)
      expect(STATUS_BADGE[s]).toBe("mc-badge mc-badge-info");
  });

  it("names her, or says the case has no patient of this hospital", () => {
    expect(whoText(REQUESTED)).toBe("Amina Khan");
    expect(whoText(NO_PATIENT)).toBe("A woman not on this hospital's list");
  });
});

describe("how long, in words", () => {
  it("says under a minute, minutes, then hours", () => {
    expect(durationText(null)).toBeNull();
    expect(durationText(undefined)).toBeNull();
    expect(durationText(0)).toBe("under a minute");
    expect(durationText(59)).toBe("under a minute");
    expect(durationText(60)).toBe("1 min");
    expect(durationText(240)).toBe("4 min");
    // Rounded to the nearest minute, never cut short: a minute and a half is 2 min.
    expect(durationText(90)).toBe("2 min");
    expect(durationText(89)).toBe("1 min");
    expect(durationText(3540)).toBe("59 min");
    expect(durationText(3600)).toBe("1 h");
    expect(durationText(5400)).toBe("1 h 30 min");
    expect(durationText(7200)).toBe("2 h");
  });

  it("says how old a position is", () => {
    expect(ageText(null)).toBeNull();
    expect(ageText(undefined)).toBeNull();
    expect(ageText(10)).toBe("just now");
    expect(ageText(59)).toBe("just now");
    expect(ageText(60)).toBe("1 min ago");
    expect(ageText(90)).toBe("2 min ago");
    expect(ageText(3540)).toBe("59 min ago");
    expect(ageText(3600)).toBe("1 h ago");
    expect(ageText(10800)).toBe("3 h ago");
  });

  it("says only the steps that have happened, the first with a capital", () => {
    expect(responseText(REQUESTED.response_times)).toBeNull();
    expect(responseText(EN_ROUTE.response_times)).toBe(
      "Accepted after 4 min · dispatched after 7 min"
    );
    expect(
      responseText({
        seconds_to_accept: null,
        seconds_to_dispatch: null,
        seconds_to_arrive: 1080,
        seconds_to_handover: 2400,
      })
    ).toBe("On scene after 18 min · handed over after 40 min");
    expect(
      responseText({
        seconds_to_accept: 30,
        seconds_to_dispatch: 30,
        seconds_to_arrive: 30,
        seconds_to_handover: 30,
      })
    ).toBe(
      "Accepted after under a minute · dispatched after under a minute · on scene after under a minute · handed over after under a minute"
    );
  });
});

describe("when the ambulance is expected", () => {
  const ok = EN_ROUTE.eta!;
  const withEta = (
    eta: Partial<NonNullable<typeof EN_ROUTE.eta>> | null,
    rest: Partial<typeof EN_ROUTE> = {}
  ) => ({
    ...EN_ROUTE,
    ...rest,
    eta: eta === null ? null : { ...ok, ...eta },
  });

  it("says nothing when there is nothing to say", () => {
    expect(etaText(REQUESTED)).toBeNull();
  });

  it("gives minutes, distance and that it is an estimate", () => {
    expect(etaText(EN_ROUTE)).toBe(
      "About 12 min to reach her, 6.3 km away (an estimate in a straight line)."
    );
  });

  it("says when the route was worked out properly, not estimated", () => {
    expect(etaText(withEta({ estimate: false }))).toBe(
      "About 12 min to reach her, 6.3 km away."
    );
    expect(etaText(withEta({ estimate: null }))).toBe(
      "About 12 min to reach her, 6.3 km away."
    );
  });

  it("leaves the distance out when the server did not send one", () => {
    expect(etaText(withEta({ distance_km: null }))).toBe(
      "About 12 min to reach her (an estimate in a straight line)."
    );
  });

  it("warns when the last position is old", () => {
    expect(etaText(withEta({ stale: true }))).toBe(
      "About 12 min to reach her, 6.3 km away (an estimate in a straight line). The last position is old, so this may be out of date."
    );
  });

  it("says the second leg is to this hospital", () => {
    expect(etaText(withEta({ leg: "to_hospital" }))).toBe(
      "About 12 min to reach this hospital, 6.3 km away (an estimate in a straight line)."
    );
  });

  it("names the hospital the NGO is taking her to (review batch 43)", () => {
    const destination = { name: "Holy Family Hospital", located: true };
    expect(etaText(withEta({ leg: "to_hospital", destination }))).toBe(
      "About 12 min to reach Holy Family Hospital, 6.3 km away (an estimate in a straight line)."
    );
    expect(
      etaText(
        withEta({
          status: "destination_not_located",
          minutes: null,
          destination: { ...destination, located: false },
        })
      )
    ).toContain("Holy Family Hospital's position is not on record");
  });

  it("says why no time can be given", () => {
    expect(etaText(withEta({ status: "no_position", minutes: null }))).toBe(
      "The ambulance has not shared its position yet."
    );
    expect(
      etaText(withEta({ status: "pickup_not_located", minutes: null }))
    ).toBe(
      "Her location is not on the case, so no arrival time can be worked out."
    );
    expect(
      etaText(withEta({ status: "destination_not_located", minutes: null }))
    ).toBe(
      "This hospital's own position is not set (an administrator adds it under Locations), so no arrival time can be worked out."
    );
  });

  it("falls back on the crew's own figure while the case is moving, and not once it is over", () => {
    expect(etaText(withEta(null))).toBe("About 12 min, as set by the crew.");
    expect(etaText(withEta({ status: "ok", minutes: null }))).toBe(
      "About 12 min, as set by the crew."
    );
    expect(etaText(withEta(null, { status: "closed" }))).toBeNull();
    expect(etaText(withEta(null, { status: "cancelled" }))).toBeNull();
    expect(etaText(withEta(null, { eta_minutes: null }))).toBeNull();
  });
});

describe("why a case was cancelled", () => {
  it("says who and why", () => {
    expect(cancelText(CANCELLED)).toBe(
      "Cancelled by this hospital: Family brought her in."
    );
    expect(cancelText({ cancelled_by: "mother", cancel_reason: null })).toBe(
      "Cancelled by her."
    );
    expect(
      cancelText({ cancelled_by: "ngo", cancel_reason: "Vehicle broke down." })
    ).toBe("Cancelled by the NGO: Vehicle broke down.");
    expect(cancelText({ cancelled_by: "system", cancel_reason: null })).toBe(
      "Cancelled by MomCare."
    );
  });

  it("names a side it does not know as the server sent it, rather than hiding who it was", () => {
    expect(
      cancelText({ cancelled_by: "ministry" as never, cancel_reason: "Moved." })
    ).toBe("Cancelled by ministry: Moved.");
  });

  it("says the reason alone when nobody is named, and nothing for a case that was not cancelled", () => {
    expect(
      cancelText({ cancelled_by: null, cancel_reason: "Not needed." })
    ).toBe("Cancelled: Not needed.");
    expect(cancelText({ cancelled_by: null, cancel_reason: null })).toBeNull();
    expect(cancelText(CLOSED)).toBeNull();
    expect(cancelText(HANDED)).toBeNull();
  });
});

describe("who took a step", () => {
  it("names each side in words a hospital reads", () => {
    expect(SIDE_LABEL).toEqual({
      mother: "Her app",
      hospital: "Hospital",
      ngo: "NGO",
      system: "MomCare",
    });
  });
});

describe("the request form", () => {
  const ready = () => ({
    ...emptyRequest(),
    severity: "critical" as const,
    confirmed: true,
  });

  it("starts empty", () => {
    expect(emptyRequest()).toEqual({
      severity: "",
      confirmed: false,
      address: "",
      phone: "",
      latitude: "",
      longitude: "",
    });
  });

  it("asks how serious it is, and for her agreement unless she already gave it", () => {
    expect(requestProblems(emptyRequest(), false)).toEqual({
      severity: "Choose how serious it is.",
      confirmed:
        "Confirm she agrees to share her location with the ambulance service.",
    });
    expect(requestProblems(emptyRequest(), true)).toEqual({
      severity: "Choose how serious it is.",
    });
    expect(requestProblems(ready(), false)).toEqual({});
    expect(requestProblems({ ...ready(), confirmed: false }, true)).toEqual({});
  });

  it("checks the phone number, leaving it optional", () => {
    expect(requestProblems({ ...ready(), phone: "" }, false)).toEqual({});
    expect(
      requestProblems({ ...ready(), phone: "+92 300 1234567" }, false)
    ).toEqual({});
    expect(requestProblems({ ...ready(), phone: "abc" }, false).phone).toBe(
      "Phone number can only contain digits, spaces, + and dashes."
    );
    expect(requestProblems({ ...ready(), phone: "123" }, false).phone).toBe(
      "Phone number must have 7 to 15 digits."
    );
  });

  it("holds the address to what the server takes", () => {
    expect(ADDRESS_MAX).toBe(255);
    expect(
      requestProblems({ ...ready(), address: "a".repeat(255) }, false)
    ).toEqual({});
    expect(
      requestProblems({ ...ready(), address: "a".repeat(256) }, false).address
    ).toBe("The address must be 255 characters or fewer.");
    expect(
      requestProblems({ ...ready(), address: ` ${"a".repeat(255)} ` }, false)
    ).toEqual({});
  });

  it("wants latitude and longitude together, or neither", () => {
    expect(requestProblems({ ...ready(), latitude: "31.5" }, false)).toEqual({
      longitude: "Give latitude and longitude together, or neither.",
    });
    expect(requestProblems({ ...ready(), longitude: "74.3" }, false)).toEqual({
      longitude: "Give latitude and longitude together, or neither.",
    });
    expect(
      requestProblems(
        { ...ready(), latitude: "31.5", longitude: "74.3" },
        false
      )
    ).toEqual({});
    expect(
      requestProblems({ ...ready(), latitude: "   ", longitude: "" }, false)
    ).toEqual({});
  });

  it("keeps the coordinates on the map, edges included", () => {
    const coords = (latitude: string, longitude: string) =>
      requestProblems({ ...ready(), latitude, longitude }, false);
    expect(coords("90", "180")).toEqual({});
    expect(coords("-90", "-180")).toEqual({});
    expect(coords("90.1", "10").latitude).toBe(
      "Latitude must be between -90 and 90."
    );
    expect(coords("-90.1", "10").latitude).toBe(
      "Latitude must be between -90 and 90."
    );
    expect(coords("10", "180.1").longitude).toBe(
      "Longitude must be between -180 and 180."
    );
    expect(coords("10", "-180.1").longitude).toBe(
      "Longitude must be between -180 and 180."
    );
    expect(coords("north", "10").latitude).toBe(
      "Latitude must be between -90 and 90."
    );
    expect(coords("10", "east").longitude).toBe(
      "Longitude must be between -180 and 180."
    );
  });

  it("sends only what was filled in, trimmed, with the coordinates as numbers", () => {
    expect(buildRequest(ready(), "p1")).toEqual({
      patient: "p1",
      severity: "critical",
      consent_confirmed: true,
    });
    expect(
      buildRequest(
        {
          severity: "urgent",
          confirmed: false,
          address: "  House 4  ",
          phone: " 0300 1234567 ",
          latitude: "31.5204",
          longitude: "74.3587",
        },
        "p1",
        "a9"
      )
    ).toEqual({
      patient: "p1",
      severity: "urgent",
      consent_confirmed: false,
      alert: "a9",
      address: "House 4",
      callback_phone: "0300 1234567",
      latitude: 31.5204,
      longitude: 74.3587,
    });
  });

  it("sends no coordinates unless both are there", () => {
    expect(
      buildRequest({ ...ready(), latitude: "31.5" }, "p1")
    ).not.toHaveProperty("latitude");
    expect(
      buildRequest({ ...ready(), longitude: "74.3" }, "p1")
    ).not.toHaveProperty("longitude");
  });

  it("sends a coordinate of zero, which is a real place", () => {
    expect(
      buildRequest({ ...ready(), latitude: "0", longitude: "0" }, "p1")
    ).toMatchObject({ latitude: 0, longitude: 0 });
  });
});

describe("what is written before a case is cancelled, closed or discussed", () => {
  it("requires a reason to cancel, and a real one", () => {
    expect(cancelProblem("")).toBe("Give a reason for cancelling.");
    expect(cancelProblem("  \n ")).toBe("Give a reason for cancelling.");
    expect(cancelProblem("Family brought her in.")).toBeNull();
  });

  it("holds each text to its limit, counting what is kept", () => {
    expect([REASON_MAX, NOTE_MAX, MESSAGE_MAX]).toEqual([500, 500, 2000]);
    expect(cancelProblem("a".repeat(500))).toBeNull();
    expect(cancelProblem("a".repeat(501))).toBe(
      "Keep it to 500 characters or fewer."
    );
    expect(cancelProblem(` ${"a".repeat(500)} `)).toBeNull();
    expect(closeProblem("")).toBeNull();
    expect(closeProblem("a".repeat(500))).toBeNull();
    expect(closeProblem("a".repeat(501))).toBe(
      "Keep it to 500 characters or fewer."
    );
    expect(closeProblem(` ${"a".repeat(500)} `)).toBeNull();
    expect(messageProblem("a".repeat(2000))).toBeNull();
    expect(messageProblem("a".repeat(2001))).toBe(
      "Keep it to 2000 characters or fewer."
    );
    expect(messageProblem(` ${"a".repeat(2000)} `)).toBeNull();
  });

  it("will not send a blank note", () => {
    expect(messageProblem("")).toBe("Write the note.");
    expect(messageProblem("   ")).toBe("Write the note.");
    expect(messageProblem("We are at the gate.")).toBeNull();
  });
});
