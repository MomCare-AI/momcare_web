import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";

import HospitalWizard from "./HospitalWizard";

const type = (placeholder: string, value: string) =>
  fireEvent.change(screen.getByPlaceholderText(placeholder), {
    target: { value },
  });

/**
 * Characterization tests for the hospital wizard's shell behaviour (stepper,
 * counter, navigation, validation gate). They exist so the shell can be
 * extracted into shared registration components without changing the flow.
 */
describe("HospitalWizard shell", () => {
  afterEach(cleanup);
  // The steps fade in and out (AnimatePresence, mode "wait"). In jsdom the fade runs on
  // animation frames, which a busy machine starves: the full suite failed this file twice
  // in a row on 10 Dec while it passed alone in 161 ms. The flow is what is tested here,
  // so the animations finish at once.
  beforeAll(() => {
    MotionGlobalConfig.skipAnimations = true;
  });
  afterAll(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it("shows the four-step stepper, counter and sign-in footer", () => {
    render(<HospitalWizard />);

    for (const label of ["Account", "Organization", "Contact", "Location"]) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();
    expect(screen.getByRole("button", { name: /continue/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /back/i })).toBeNull();
    expect(
      screen.getByRole("link", { name: /sign in to your account/i })
    ).toBeTruthy();
  });

  it("blocks Continue until the step validates", async () => {
    render(<HospitalWizard />);
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    expect(await screen.findByText("First name is required.")).toBeTruthy();
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();
  });

  it("does not accept digits in a name", async () => {
    render(<HospitalWizard />);
    type("John", "123");
    type("Smith", "Ali");
    type("owner@yourhospital.com", "sara@hospital.pk");
    type("Min. 8 characters", "Passw0rdOK");
    type("Repeat password", "Passw0rdOK");
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    // The digits never reach the field, so the name is empty and is refused.
    expect(await screen.findByText("First name is required.")).toBeTruthy();
    expect(screen.getByText("Step 1 of 4")).toBeTruthy();
  });

  it("advances after a valid step, and Back keeps what was typed", async () => {
    render(<HospitalWizard />);
    type("John", "Sara");
    type("Smith", "Ali");
    type("owner@yourhospital.com", "sara@hospital.pk");
    type("Min. 8 characters", "Passw0rdOK");
    type("Repeat password", "Passw0rdOK");
    fireEvent.click(screen.getByRole("button", { name: /continue/i }));

    // The step change animates; allow for a slow, busy machine instead of the 1 s default (15 s is only an upper limit).
    expect(
      await screen.findByText("Step 2 of 4", {}, { timeout: 15_000 })
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /back/i }));

    await waitFor(() => expect(screen.getByText("Step 1 of 4")).toBeTruthy(), {
      timeout: 15_000,
    });
    // The step content fades in after the counter changes, so wait for it.
    const first = (await screen.findByPlaceholderText(
      "John",
      {},
      { timeout: 15_000 }
    )) as HTMLInputElement;
    expect(first.value).toBe("Sara");
  });
});
