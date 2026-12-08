import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  MODEL_APPROVED,
  MODEL_NEW,
  MODEL_RETIRED,
} from "@/features/platform-admin/testing/devices";

import DeviceModelsPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/device-models/";
const CREATE = "POST /api/platform-admin/device-models/";

describe("band models", () => {
  it("lists the models in use, with approval, readings and band counts", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([MODEL_APPROVED, MODEL_NEW]) },
    });
    renderWithClient(<DeviceModelsPage />);

    const approved = await screen.findByRole("link", {
      name: "Aurora Wearables MamaBand 2",
    });
    expect(within(approved).getByText("Approved")).toBeTruthy();
    expect(
      within(approved).getByText("Heart rate, Blood oxygen, Blood pressure")
    ).toBeTruthy();
    expect(
      within(approved).getByText(
        /12 bands registered · Approved firmware: 2\.4\.1/
      )
    ).toBeTruthy();
    expect(approved.getAttribute("href")).toBe("/platform/device-models/m1");

    const fresh = screen.getByRole("link", { name: "Nile Health Pulse One" });
    expect(within(fresh).getByText("Not approved")).toBeTruthy();
    expect(within(fresh).getByText(/0 bands registered/)).toBeTruthy();
    // Retired models are hidden until asked for.
    expect(calls[0].search.get("is_active")).toBe("true");
  });

  it("shows retired models, and searches by maker or model", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([MODEL_RETIRED]) },
    });
    renderWithClient(<DeviceModelsPage />);
    await screen.findByRole("link", { name: "Old Maker Gen 1" });

    fireEvent.click(screen.getByRole("button", { name: "Retired" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("is_active") === "false")).toBe(
        true
      )
    );
    expect(screen.getByText("Retired", { selector: "span" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByLabelText("Search band models"), {
      target: { value: " pulse " },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("search") === "pulse" && !c.search.has("is_active")
        )
      ).toBe(true)
    );
  });

  it("says so when nothing matches, and when the list cannot load", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<DeviceModelsPage />);
    expect(await screen.findByText("No band models here")).toBeTruthy();
  });

  it("shows the server's words when the list cannot load", async () => {
    stubNgoApi({
      [LIST]: { status: 403, body: { detail: "Platform admins only." } },
    });
    renderWithClient(<DeviceModelsPage />);
    expect(await screen.findByText("Platform admins only.")).toBeTruthy();
  });

  it("checks the names before sending, then adds the model without any validated flag", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: { status: 201, body: MODEL_NEW },
    });
    renderWithClient(<DeviceModelsPage />);
    await screen.findByText("No band models here");

    fireEvent.click(screen.getByRole("button", { name: "Add a model" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Add model" }));
    expect(await within(dialog).findByRole("alert")).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    fireEvent.change(within(dialog).getByLabelText("Manufacturer"), {
      target: { value: "  Nile Health " },
    });
    fireEvent.change(within(dialog).getByLabelText("Model name"), {
      target: { value: "Pulse One" },
    });
    fireEvent.click(within(dialog).getByLabelText("Heart rate"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Add model" }));

    await waitFor(() =>
      expect(screen.getByText(/Nile Health Pulse One added/)).toBeTruthy()
    );
    const post = calls.find((c) => c.method === "POST");
    expect(post?.body).toEqual({
      manufacturer: "Nile Health",
      model_name: "Pulse One",
      vitals_supported: ["heart_rate"],
      notes: "",
    });
    // Approval only ever comes from evidence.
    expect(JSON.stringify(post?.body)).not.toContain("clinically_validated");
  });

  it("keeps the form open and shows the server's refusal", async () => {
    stubNgoApi({
      [LIST]: { body: page([]) },
      [CREATE]: {
        status: 400,
        body: { detail: "This manufacturer and model are already listed." },
      },
    });
    renderWithClient(<DeviceModelsPage />);
    await screen.findByText("No band models here");

    fireEvent.click(screen.getByRole("button", { name: "Add a model" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Manufacturer"), {
      target: { value: "Nile Health" },
    });
    fireEvent.change(within(dialog).getByLabelText("Model name"), {
      target: { value: "Pulse One" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add model" }));

    expect(
      await within(dialog).findByText(
        "This manufacturer and model are already listed."
      )
    ).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
