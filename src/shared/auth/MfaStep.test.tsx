import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MfaStep } from "./MfaStep";

afterEach(cleanup);

const theme = {
  heading: "h",
  text: "t",
  input: "i",
  button: "b",
  link: "l",
  error: "e",
};

function setup(over: { busy?: boolean; error?: string | null } = {}) {
  const onSubmit = vi.fn();
  const onBack = vi.fn();
  render(
    <MfaStep
      theme={theme}
      busy={over.busy ?? false}
      error={over.error ?? null}
      onSubmit={onSubmit}
      onBack={onBack}
    />
  );
  return { onSubmit, onBack };
}

const code = () => screen.getByLabelText("Authentication code");
const send = () =>
  fireEvent.click(screen.getByRole("button", { name: "Verify and sign in" }));

describe("two-step sign-in step", () => {
  it("sends a 6-digit code, ignoring spaces", () => {
    const { onSubmit } = setup();
    fireEvent.change(code(), { target: { value: "492 039" } });
    send();
    expect(onSubmit).toHaveBeenCalledWith({ code: "492039" });
  });

  it("will not send a short, long or non-numeric code", () => {
    const { onSubmit } = setup();
    for (const bad of ["", "1234", "12345a", "1234567"]) {
      fireEvent.change(code(), { target: { value: bad } });
      send();
    }
    expect(onSubmit).not.toHaveBeenCalled();
    expect(
      screen.getByText("Enter the 6-digit code from your authenticator app.")
    ).toBeTruthy();
  });

  it("switches to a recovery code, sends it under its own name, and back", () => {
    const { onSubmit } = setup();
    fireEvent.click(
      screen.getByRole("button", { name: "Use a recovery code" })
    );
    expect(screen.queryByLabelText("Authentication code")).toBeNull();

    send();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter one of your recovery codes.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Recovery code"), {
      target: { value: "  3f9a-1c2b-8d4e-7a60 " },
    });
    send();
    expect(onSubmit).toHaveBeenCalledWith({
      recoveryCode: "3f9a-1c2b-8d4e-7a60",
    });

    fireEvent.click(screen.getByRole("button", { name: "Use the app's code" }));
    expect(screen.getByLabelText("Authentication code")).toBeTruthy();
  });

  it("shows the server's refusal, and disables the button while checking", () => {
    setup({ busy: true, error: "That code is not valid." });
    expect(screen.getByRole("alert").textContent).toBe(
      "That code is not valid."
    );
    expect(
      (screen.getByRole("button", { name: "Checking…" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("goes back to the password step", () => {
    const { onBack } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(onBack).toHaveBeenCalled();
  });

  it("tells the browser it is a one-time code, so it can offer to fill it", () => {
    setup();
    expect(code().getAttribute("autocomplete")).toBe("one-time-code");
    expect(code().getAttribute("inputmode")).toBe("numeric");
  });
});
