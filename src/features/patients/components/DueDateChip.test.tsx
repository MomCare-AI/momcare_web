import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DueDateChip } from "./DueDateChip";

const NOW = new Date(2026, 11, 22);

describe("DueDateChip", () => {
  it("says how long is left and the date", () => {
    render(<DueDateChip edd="2027-02-18" now={NOW} />);
    screen.getByText("8 weeks to go");
    screen.getByText("Due 18 Feb 2027");
  });

  it("counts days in the last two weeks and after the date", () => {
    const { rerender } = render(<DueDateChip edd="2026-12-27" now={NOW} />);
    screen.getByText("5 days to go");
    rerender(<DueDateChip edd="2026-12-22" now={NOW} />);
    screen.getByText("Due today");
    rerender(<DueDateChip edd="2026-12-19" now={NOW} />);
    screen.getByText("3 days past due");
  });

  it("says so when no due date is recorded, without a countdown", () => {
    const { container } = render(<DueDateChip edd={null} now={NOW} />);
    expect(container.textContent).toContain("Due date not recorded");
    expect(container.textContent).not.toMatch(/to go/);
  });

  it("opens her pregnancy when pressed", () => {
    const onOpen = vi.fn();
    render(<DueDateChip edd="2027-02-18" now={NOW} onOpen={onOpen} />);
    fireEvent.click(
      screen.getByRole("button", { name: /open her pregnancy/i })
    );
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
