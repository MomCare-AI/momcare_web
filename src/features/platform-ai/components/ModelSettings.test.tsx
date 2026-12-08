import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import type { AvailableModel } from "@/features/platform-ai/types";

import { ModelSettings, perMillion, priceLine } from "./ModelSettings";

resetNgoTestState();

const CONFIG = "GET /api/platform-admin/ai-config/";
const SAVE = "PATCH /api/platform-admin/ai-config/";
const MODELS = "GET /api/platform-admin/ai-config/available-models/";

const CATALOGUE: AvailableModel[] = [
  {
    id: "google/gemini-2.5-flash-lite",
    pricing: { prompt: "0.0000001", completion: "0.0000004" },
    context_length: 1048576,
  },
  {
    id: "deepseek/deepseek-chat",
    pricing: { prompt: "0.00000027", completion: "0.0000011" },
    context_length: 64000,
  },
  {
    id: "openrouter/auto",
    pricing: { prompt: "-1", completion: "-1" },
    context_length: null,
  },
];

const config = {
  current_model: "google/gemini-2.5-flash-lite",
  max_words: 130,
};

const open = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Change" }));
  return screen.findByRole("dialog");
};

describe("prices from OpenRouter", () => {
  it("turns a per-token price into dollars per million tokens", () => {
    expect(perMillion("0.0000001")).toBe("$0.10");
    expect(perMillion("0.0000005")).toBe("$0.50");
    expect(perMillion("0")).toBe("free");
    expect(perMillion("0.000000004")).toBe("$0.0040");
  });

  it("shows nothing for a price that is not a price", () => {
    expect(perMillion("-1")).toBeNull();
    expect(perMillion("")).toBeNull();
    expect(perMillion(null)).toBeNull();
    expect(perMillion("abc")).toBeNull();
    expect(priceLine(CATALOGUE[2])).toBe("");
  });

  it("states the context and both prices when it has them", () => {
    expect(priceLine(CATALOGUE[0])).toBe(
      "1,048,576 tokens of context · $0.10 in · $0.40 out per million tokens"
    );
  });
});

describe("AI model and word limit", () => {
  it("shows the model and the limit now in force", async () => {
    stubNgoApi({ [CONFIG]: { body: config } });
    renderWithClient(<ModelSettings />);
    expect(
      await screen.findByText("google/gemini-2.5-flash-lite")
    ).toBeTruthy();
    expect(screen.getByText("130 words")).toBeTruthy();
  });

  it("offers no change when it could not be read", async () => {
    stubNgoApi({
      [CONFIG]: { status: 500, body: { detail: "Something went wrong." } },
    });
    renderWithClient(<ModelSettings />);
    expect(await screen.findByText(/could not be loaded/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Change" })).toBeNull();
  });

  it("does not fetch the model list until the picker is opened", async () => {
    const { calls } = stubNgoApi({
      [CONFIG]: { body: config },
      [MODELS]: { body: CATALOGUE },
    });
    renderWithClient(<ModelSettings />);
    await screen.findByText("130 words");
    expect(calls.some((c) => c.path.endsWith("available-models/"))).toBe(false);
    await open();
    expect(await screen.findByText("deepseek/deepseek-chat")).toBeTruthy();
  });

  it("filters the list by what she types", async () => {
    stubNgoApi({ [CONFIG]: { body: config }, [MODELS]: { body: CATALOGUE } });
    renderWithClient(<ModelSettings />);
    const dialog = await open();
    await within(dialog).findByText("deepseek/deepseek-chat");
    fireEvent.change(within(dialog).getByLabelText("Model"), {
      target: { value: "DEEPSEEK" },
    });
    expect(within(dialog).queryByText("openrouter/auto")).toBeNull();
    expect(within(dialog).getByText("deepseek/deepseek-chat")).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Model"), {
      target: { value: "zzz" },
    });
    expect(within(dialog).getByText(/No model matches/)).toBeTruthy();
  });

  it("sends only the model when only the model changed", async () => {
    const { calls } = stubNgoApi({
      [CONFIG]: { body: config },
      [MODELS]: { body: CATALOGUE },
      [SAVE]: { body: { ...config, current_model: "deepseek/deepseek-chat" } },
    });
    renderWithClient(<ModelSettings />);
    const dialog = await open();
    const save = within(dialog).getByRole("button", {
      name: "Save",
    }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);

    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: /deepseek\/deepseek-chat/,
      })
    );
    expect(save.disabled).toBe(false);
    fireEvent.click(save);

    expect(
      await screen.findByText("The model is now deepseek/deepseek-chat.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      current_model: "deepseek/deepseek-chat",
    });
    expect(await screen.findByText("deepseek/deepseek-chat")).toBeTruthy();
  });

  it("sends only the limit when only the limit changed, and refuses one that is not a whole number", async () => {
    const { calls } = stubNgoApi({
      [CONFIG]: { body: config },
      [MODELS]: { body: CATALOGUE },
      [SAVE]: { body: { ...config, max_words: 150 } },
    });
    renderWithClient(<ModelSettings />);
    const dialog = await open();
    const save = within(dialog).getByRole("button", {
      name: "Save",
    }) as HTMLButtonElement;

    fireEvent.change(
      within(dialog).getByLabelText("Word limit for a summary"),
      { target: { value: "0" } }
    );
    expect(save.disabled).toBe(true);
    expect(
      within(dialog).getByText("Enter a whole number of at least 1.")
    ).toBeTruthy();
    fireEvent.change(
      within(dialog).getByLabelText("Word limit for a summary"),
      { target: { value: "12.5" } }
    );
    expect(save.disabled).toBe(true);
    fireEvent.change(
      within(dialog).getByLabelText("Word limit for a summary"),
      { target: { value: "150" } }
    );
    fireEvent.click(save);

    expect(await screen.findByText("The word limit is now 150.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      max_words: 150,
    });
  });

  it("says the list is unavailable when OpenRouter cannot be reached, and still lets the limit change", async () => {
    stubNgoApi({
      [CONFIG]: { body: config },
      [MODELS]: { body: [] },
      [SAVE]: { body: { ...config, max_words: 100 } },
    });
    renderWithClient(<ModelSettings />);
    const dialog = await open();
    expect(
      await within(dialog).findByText(/OpenRouter could not be reached/)
    ).toBeTruthy();
    fireEvent.change(
      within(dialog).getByLabelText("Word limit for a summary"),
      { target: { value: "100" } }
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("The word limit is now 100.")).toBeTruthy();
  });

  it("shows the server's refusal of a model it does not serve, and keeps the form open", async () => {
    stubNgoApi({
      [CONFIG]: { body: config },
      [MODELS]: { body: CATALOGUE },
      [SAVE]: {
        status: 400,
        body: {
          current_model: [
            "'openrouter/auto' is not a model OpenRouter currently serves.",
          ],
        },
      },
    });
    renderWithClient(<ModelSettings />);
    const dialog = await open();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: /openrouter\/auto/ })
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText(
        "'openrouter/auto' is not a model OpenRouter currently serves."
      )
    ).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
