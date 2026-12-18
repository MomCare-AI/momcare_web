import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SelectField } from "./SelectField";

const options = (
  <>
    <option value="">Choose one</option>
    <option value="a">Alpha</option>
    <option value="b">Beta</option>
    <option value="c" disabled>
      Gamma
    </option>
  </>
);

const trigger = (c: HTMLElement) => c.querySelector("button") as HTMLElement;
const labelOf = (c: HTMLElement) =>
  trigger(c).querySelector("span")!.getAttribute("data-label");
const gone = () => waitFor(() => expect(listbox()).toBeNull());
const listbox = () => document.querySelector('[role="listbox"]');

describe("SelectField", () => {
  afterEach(cleanup);

  it("keeps a real select for labels, forms and events", () => {
    const { container } = render(
      <form>
        <label htmlFor="s">Pick</label>
        <SelectField id="s" name="pick" defaultValue="b">
          {options}
        </SelectField>
      </form>
    );
    const select = screen.getByLabelText("Pick") as HTMLSelectElement;
    expect(select.tagName).toBe("SELECT");
    expect(select.name).toBe("pick");
    expect(select.value).toBe("b");
    expect(labelOf(container)).toBe("Beta");
    expect(new FormData(container.querySelector("form")!).get("pick")).toBe(
      "b"
    );
  });

  it("shows the option's text on the button without repeating it in the page text", () => {
    render(<SelectField defaultValue="a">{options}</SelectField>);
    // Only the real <option> holds the words; the button draws them from an attribute.
    expect(screen.getAllByText("Alpha")).toHaveLength(1);
  });

  it("picking from the list sets the real select and fires one change event", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <SelectField defaultValue="" onChange={onChange}>
        {options}
      </SelectField>
    );
    fireEvent.click(trigger(container));
    expect(listbox()).toBeTruthy();
    const rows = [...document.querySelectorAll('[role="option"]')];
    expect(rows.map((r) => r.textContent)).toEqual([
      "Choose one",
      "Alpha",
      "Beta",
      "Gamma",
    ]);
    fireEvent.click(rows[2]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe("b");
    expect((container.querySelector("select") as HTMLSelectElement).value).toBe(
      "b"
    );
    expect(labelOf(container)).toBe("Beta");
    await gone();
  });

  it("does not offer a disabled option, and picking the current value changes nothing", () => {
    const onChange = vi.fn();
    const { container } = render(
      <SelectField defaultValue="a" onChange={onChange}>
        {options}
      </SelectField>
    );
    fireEvent.click(trigger(container));
    const gamma = [...document.querySelectorAll('[role="option"]')].find(
      (r) => r.textContent === "Gamma"
    ) as HTMLButtonElement;
    expect(gamma.disabled).toBe(true);
    const alpha = [...document.querySelectorAll('[role="option"]')].find(
      (r) => r.textContent === "Alpha"
    )!;
    expect(alpha.getAttribute("aria-selected")).toBe("true");
    fireEvent.click(alpha);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("works from the keyboard and Escape leaves the value alone", async () => {
    const onChange = vi.fn();
    const { container } = render(
      <SelectField defaultValue="" onChange={onChange}>
        {options}
      </SelectField>
    );
    const select = container.querySelector("select")!;
    fireEvent.keyDown(select, { key: "Enter" });
    expect(listbox()).toBeTruthy();
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.keyDown(select, { key: "ArrowDown" });
    fireEvent.keyDown(select, { key: "Enter" });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(select.value).toBe("b");
    await gone();

    fireEvent.keyDown(select, { key: " " });
    expect(listbox()).toBeTruthy();
    fireEvent.keyDown(select, { key: "Escape" });
    await gone();
    expect(select.value).toBe("b");
  });

  it("skips a disabled option with the arrow keys", () => {
    const { container } = render(
      <SelectField defaultValue="b">{options}</SelectField>
    );
    const select = container.querySelector("select")!;
    fireEvent.keyDown(select, { key: "Enter" });
    fireEvent.keyDown(select, { key: "ArrowDown" }); // Gamma is disabled
    fireEvent.keyDown(select, { key: "Enter" });
    expect(select.value).toBe("b");
  });

  it("follows a controlled value", () => {
    function Host() {
      const [v, setV] = useState("a");
      return (
        <>
          <SelectField value={v} onChange={(e) => setV(e.target.value)}>
            {options}
          </SelectField>
          <button onClick={() => setV("b")}>set b</button>
        </>
      );
    }
    const { container } = render(<Host />);
    expect(labelOf(container)).toBe("Alpha");
    fireEvent.click(screen.getByText("set b"));
    expect(labelOf(container)).toBe("Beta");
  });

  it("hands the real select to a form library's ref and shows a value set from code", async () => {
    function Host({ ref }: { ref: { current: () => void } }) {
      const { register, getValues, setValue } = useForm({
        defaultValues: { pick: "a" },
      });
      const seen = useRef<string>("");
      ref.current = () => {
        seen.current = getValues("pick");
        setValue("pick", "b");
      };
      return (
        <SelectField {...register("pick")} id="p">
          {options}
        </SelectField>
      );
    }
    const handle = { current: () => {} };
    const { container } = render(<Host ref={handle} />);
    const select = container.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("a");
    expect(labelOf(container)).toBe("Alpha");
    await act(async () => {
      handle.current();
      await Promise.resolve();
    });
    expect(select.value).toBe("b");
    expect(labelOf(container)).toBe("Beta");
  });

  it("lists grouped options under their heading", () => {
    const { container } = render(
      <SelectField defaultValue="x">
        <optgroup label="Group one">
          <option value="x">X</option>
          <option value="y">Y</option>
        </optgroup>
        <optgroup label="Group two">
          <option value="z">Z</option>
        </optgroup>
      </SelectField>
    );
    fireEvent.click(trigger(container));
    const panel = listbox()!;
    expect(panel.textContent).toContain("Group one");
    expect(panel.textContent).toContain("Group two");
    expect(panel.querySelectorAll('[role="option"]')).toHaveLength(3);
  });

  it("does not open when disabled", () => {
    const { container } = render(
      <SelectField disabled defaultValue="a">
        {options}
      </SelectField>
    );
    fireEvent.click(trigger(container));
    expect(listbox()).toBeNull();
  });
});
