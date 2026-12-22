import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { DIRECTORY_ROW } from "@/features/platform-admin/testing/fixtures";
import type {
  FeatureDef,
  HospitalFeature,
} from "@/features/platform-admin/switches/types";

import FeaturesPage from "./page";

const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/platform/features",
  useSearchParams: () => new URLSearchParams(search),
}));

resetNgoTestState();
beforeEach(() => {
  replace.mockClear();
  search = "";
});

const CATALOGUE = "GET /api/platform-admin/features/";
const HOSPITAL = "GET /api/platform-admin/hospitals/h1/features/";
const SWITCH = "PUT /api/platform-admin/hospitals/h1/features/report_exports/";
const DIRECTORY = "GET /api/platform-admin/organizations/";

const defs: FeatureDef[] = [
  {
    key: "sign_in",
    label: "Sign-in",
    description: "Staff and patients sign in.",
    locked: true,
    depends_on: [],
    app_key: null,
    hospitals_switched_off: 0,
  },
  {
    key: "nutrition",
    label: "Nutrition log",
    description: "Her daily food log.",
    locked: false,
    depends_on: [],
    app_key: "nutrition",
    hospitals_switched_off: 2,
  },
  {
    key: "meal_photo_ai",
    label: "Meal photo analysis",
    description: "AI reads a meal photo.",
    locked: false,
    depends_on: ["nutrition"],
    app_key: null,
    hospitals_switched_off: 0,
  },
  {
    key: "report_exports",
    label: "Report exports",
    description: "Download reports.",
    locked: false,
    depends_on: [],
    app_key: null,
    hospitals_switched_off: 1,
  },
];

const row = (over: Partial<HospitalFeature> & { key: string; label: string }) =>
  ({
    description: "",
    locked: false,
    depends_on: [],
    enabled: true,
    effective: true,
    reason: "",
    changed_at: null,
    changed_by: null,
    ...over,
  }) as HospitalFeature;

const FEATURES = [
  row({ key: "sign_in", label: "Sign-in", locked: true }),
  row({
    key: "nutrition",
    label: "Nutrition log",
    enabled: false,
    effective: false,
    reason: "Pilot paused.",
    changed_at: "2026-12-03T09:00:00Z",
    changed_by: "sam@momcare.example",
  }),
  row({
    key: "meal_photo_ai",
    label: "Meal photo analysis",
    depends_on: ["nutrition"],
    enabled: true,
    effective: false,
  }),
  row({ key: "report_exports", label: "Report exports" }),
];

const HOSPITAL_BODY = {
  organization_id: "h1",
  organization_name: "Noor Mother & Child Hospital",
  features: FEATURES,
};

describe("platform features", () => {
  it("lists every feature with how many hospitals have it off", async () => {
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [DIRECTORY]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<FeaturesPage />);
    const list = await screen.findByRole("list", {
      name: "Features that can be switched off",
    });
    expect(within(list).getByText("Nutrition log")).toBeTruthy();
    expect(screen.getByText("Off at 2 hospitals")).toBeTruthy();
    expect(screen.getByText("Off at 1 hospital")).toBeTruthy();
    // A locked feature is listed as always on, with no count.
    const locked = screen.getByRole("list", {
      name: "Features that are always on",
    });
    expect(within(locked).getAllByRole("listitem")).toHaveLength(1);
    expect(within(locked).queryByText(/Off at|On everywhere/)).toBeNull();
    // Dependencies and the app switch are said in words.
    expect(screen.getByText(/Needs Nutrition log\./)).toBeTruthy();
    expect(screen.getByText(/Also needs the app switch/)).toBeTruthy();
  });

  it("draws the features that are off somewhere, the most often off first", async () => {
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [DIRECTORY]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<FeaturesPage />);
    const chart = await screen.findByRole("group", {
      name: "Hospitals with each feature off",
    });
    expect(
      within(chart)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["Nutrition log2", "Report exports1"]);
  });

  it("chooses a hospital, and keeps the choice in the URL", async () => {
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [DIRECTORY]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<FeaturesPage />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Choose Noor Mother & Child Hospital",
      })
    );
    expect(replace).toHaveBeenCalledWith("/platform/features?hospital=h1", {
      scroll: false,
    });
  });

  it("shows one hospital's switches, and why a dependent one is off", async () => {
    search = "hospital=h1";
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [HOSPITAL]: { body: HOSPITAL_BODY },
    });
    renderWithClient(<FeaturesPage />);
    const nutrition = await screen.findByRole("switch", {
      name: "Nutrition log",
    });
    expect(nutrition.getAttribute("aria-checked")).toBe("false");
    expect(
      screen.getByText(/by sam@momcare\.example · Pilot paused\./)
    ).toBeTruthy();
    // Its own switch is on, but it is off in effect because Nutrition is off.
    expect(screen.getByText("Off: needs Nutrition log")).toBeTruthy();
    // A safety feature cannot be switched.
    expect(
      (screen.getByRole("switch", { name: "Sign-in" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("will not switch a feature off without a reason, then sends it", async () => {
    search = "hospital=h1";
    const { calls } = stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [HOSPITAL]: { body: HOSPITAL_BODY },
      [SWITCH]: {
        body: {
          organization_id: "h1",
          ...row({
            key: "report_exports",
            label: "Report exports",
            enabled: false,
          }),
        },
      },
    });
    renderWithClient(<FeaturesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Report exports" })
    );

    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Switch off",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "  Agreement under review  " },
    });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);

    expect(
      await screen.findByText("Report exports switched off.")
    ).toBeTruthy();
    const put = calls.find((c) => c.method === "PUT");
    expect(put?.pathname).toBe(
      "/api/platform-admin/hospitals/h1/features/report_exports/"
    );
    expect(put?.body).toEqual({
      enabled: false,
      reason: "Agreement under review",
    });
  });

  it("switches a feature back on with no reason needed", async () => {
    search = "hospital=h1";
    const { calls } = stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [HOSPITAL]: { body: HOSPITAL_BODY },
      "PUT /api/platform-admin/hospitals/h1/features/nutrition/": {
        body: {
          organization_id: "h1",
          ...row({ key: "nutrition", label: "Nutrition log" }),
        },
      },
    });
    renderWithClient(<FeaturesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Nutrition log" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Switch on" }));
    expect(await screen.findByText("Nutrition log switched on.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      enabled: true,
      reason: "",
    });
  });

  it("shows the server's refusal inside the dialog", async () => {
    search = "hospital=h1";
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [HOSPITAL]: { body: HOSPITAL_BODY },
      [SWITCH]: {
        status: 400,
        body: { detail: "A reason is required.", code: "reason_required" },
      },
    });
    renderWithClient(<FeaturesPage />);
    fireEvent.click(
      await screen.findByRole("switch", { name: "Report exports" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "x" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Switch off" }));
    expect(
      await within(dialog).findByText("A reason is required.")
    ).toBeTruthy();
  });

  it("says so when a hospital cannot be found, and offers another", async () => {
    search = "hospital=gone";
    stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      "GET /api/platform-admin/hospitals/gone/features/": {
        status: 404,
        body: { detail: "No such hospital.", code: "not_found" },
      },
    });
    renderWithClient(<FeaturesPage />);
    expect(await screen.findByText("No such hospital.")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Choose another hospital" })
    );
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/platform/features", {
        scroll: false,
      })
    );
  });

  it("searches hospitals on the server", async () => {
    const { calls } = stubNgoApi({
      [CATALOGUE]: { body: { count: 4, results: defs } },
      [DIRECTORY]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<FeaturesPage />);
    await screen.findByRole("list", {
      name: "Features that can be switched off",
    });
    fireEvent.change(await screen.findByLabelText("Search hospitals"), {
      target: { value: "noor" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("search")).toBe("noor")
    );
  });
});
