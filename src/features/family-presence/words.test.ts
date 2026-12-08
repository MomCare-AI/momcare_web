import { describe, expect, it } from "vitest";

import {
  DEAD_FALLBACK,
  askText,
  deadStateOf,
  greeting,
  herName,
  hospitalLine,
  recordedAtText,
  tokenFrom,
} from "./words";

describe("deadStateOf", () => {
  it("names the three refusals by the status the server uses", () => {
    expect(deadStateOf(409)).toBe("used");
    expect(deadStateOf(410)).toBe("expired");
    expect(deadStateOf(404)).toBe("invalid");
  });

  it("does not treat a throttle or a server fault as a dead link", () => {
    expect(deadStateOf(429)).toBeNull();
    expect(deadStateOf(500)).toBeNull();
    expect(deadStateOf(400)).toBeNull();
  });
});

describe("tokenFrom", () => {
  it("takes the one value, trimmed", () => {
    expect(tokenFrom("abc")).toBe("abc");
    expect(tokenFrom("  abc  ")).toBe("abc");
  });

  it("takes the first when the address repeats the word", () => {
    expect(tokenFrom(["first", "second"])).toBe("first");
  });

  it("is blank when nothing was given", () => {
    expect(tokenFrom(undefined)).toBe("");
    expect(tokenFrom(null)).toBe("");
    expect(tokenFrom("   ")).toBe("");
    expect(tokenFrom([])).toBe("");
  });
});

describe("what the page says about her", () => {
  it("uses her first name when the server gave one", () => {
    expect(askText("Ayesha")).toBe("Are you with Ayesha?");
    expect(herName("Ayesha")).toBe("Ayesha");
  });

  it("says her when there is no name or only spaces", () => {
    expect(askText(undefined)).toBe("Are you with her?");
    expect(askText("   ")).toBe("Are you with her?");
    expect(herName("")).toBe("her");
  });

  it("names the hospital when it is known, else her care team", () => {
    expect(hospitalLine("City Hospital")).toContain("City Hospital");
    expect(hospitalLine(undefined)).toContain("Her care team");
    expect(hospitalLine("  ")).toContain("Her care team");
  });

  it("greets the contact by name only when there is one", () => {
    expect(greeting("Bilal")).toBe("Hello Bilal.");
    expect(greeting(undefined)).toBeNull();
    expect(greeting(" ")).toBeNull();
  });
});

describe("recordedAtText", () => {
  it("shows the time on the visitor's clock", () => {
    expect(recordedAtText("2026-12-08T14:32:00Z", "UTC")).toBe(
      "Recorded at 14:32"
    );
    expect(recordedAtText("2026-12-08T14:32:00Z", "Asia/Karachi")).toBe(
      "Recorded at 19:32"
    );
  });

  it("shows nothing for a missing or broken time", () => {
    expect(recordedAtText(null)).toBeNull();
    expect(recordedAtText(undefined)).toBeNull();
    expect(recordedAtText("")).toBeNull();
    expect(recordedAtText("not a time")).toBeNull();
  });
});

describe("fallback wording", () => {
  it("has a sentence for every dead state", () => {
    expect(DEAD_FALLBACK.used).toMatch(/already been used/);
    expect(DEAD_FALLBACK.expired).toMatch(/expired/);
    expect(DEAD_FALLBACK.invalid).toMatch(/not valid/);
  });
});
