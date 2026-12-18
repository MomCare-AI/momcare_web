"use client";

import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

import { usePopMotion } from "./popMotion";
import styles from "./SelectField.module.css";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  // A form library (react-hook-form's `register`) passes its ref here to read
  // and set the value of the real <select>.
  ref?: Ref<HTMLSelectElement>;
};

interface Opt {
  value: string;
  text: string;
  disabled: boolean;
  group: string | null;
}

const MAX_HEIGHT = 280;

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node))
    return textOf(node.props.children);
  return "";
}

/** The label to show before the browser has laid the real <select> out
 *  (server render, first paint): read straight from the children. */
function labelFromChildren(
  children: ReactNode,
  value: Props["value"],
  defaultValue: Props["defaultValue"]
): string {
  const want = value ?? defaultValue;
  let first: string | null = null;
  let found: string | null = null;
  const walk = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (!isValidElement<{ value?: unknown; children?: ReactNode }>(child))
        return;
      if (child.type === "option") {
        const text = textOf(child.props.children);
        const v = child.props.value ?? text;
        if (first === null) first = text;
        if (want !== undefined && String(v) === String(want) && found === null)
          found = text;
      } else {
        walk(child.props.children);
      }
    });
  };
  walk(children);
  return found ?? first ?? "";
}

function readOptions(el: HTMLSelectElement): Opt[] {
  const out: Opt[] = [];
  for (const child of Array.from(el.children)) {
    if (child instanceof HTMLOptionElement) {
      out.push({
        value: child.value,
        text: child.text,
        disabled: child.disabled,
        group: null,
      });
    } else if (child instanceof HTMLOptGroupElement) {
      for (const o of Array.from(child.children)) {
        if (o instanceof HTMLOptionElement) {
          out.push({
            value: o.value,
            text: o.text,
            disabled: o.disabled || child.disabled,
            group: child.label,
          });
        }
      }
    }
  }
  return out;
}

/**
 * A drop-in for `<select>` whose open list is drawn by the page, so it
 * animates like every other popup (see `popMotion.ts`). The real `<select>`
 * stays in the page, visually hidden: forms, `name`, `required`, labels,
 * `onChange` events and assistive tech all keep working, and a pick in the
 * list sets that element's value and fires its own `change` event.
 */
export function SelectField(props: Props) {
  const {
    className,
    style,
    children,
    onKeyDown,
    ref: forwardedRef,
    ...rest
  } = props;
  const nativeRef = useRef<HTMLSelectElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const [label, setLabel] = useState(() =>
    labelFromChildren(children, props.value, props.defaultValue)
  );
  const [isEmpty, setIsEmpty] = useState(false);
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<Opt[]>([]);
  const [selectedValue, setSelectedValue] = useState("");
  const [active, setActive] = useState(-1);
  const [pos, setPos] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
    above: boolean;
    root: Element;
  } | null>(null);
  const pop = usePopMotion(pos?.above ? "bottom left" : "top left");

  // Keep the button's text in step with the real element after every render
  // and after any change made to it directly.
  const sync = useCallback(() => {
    const el = nativeRef.current;
    if (!el) return;
    const sel = el.selectedOptions[0];
    const text = sel?.text ?? "";
    setLabel((prev) => (prev === text ? prev : text));
    setIsEmpty(!!sel && sel.value === "");
    setSelectedValue((prev) => (prev === el.value ? prev : el.value));
  }, []);
  useLayoutEffect(sync);
  useEffect(() => {
    const el = nativeRef.current;
    if (!el) return;
    el.addEventListener("change", sync);
    return () => el.removeEventListener("change", sync);
  }, [sync]);

  // Hand the real <select> to this component and to whoever asked for it, and
  // notice a value set from code (a form's reset or setValue): that raises no
  // event, so the button would keep showing the old text.
  const setRef = useCallback(
    (el: HTMLSelectElement | null) => {
      nativeRef.current = el;
      if (el && !Object.prototype.hasOwnProperty.call(el, "value")) {
        const proto = Object.getOwnPropertyDescriptor(
          HTMLSelectElement.prototype,
          "value"
        );
        if (proto?.get && proto.set) {
          Object.defineProperty(el, "value", {
            configurable: true,
            get: () => proto.get!.call(el),
            set: (v: string) => {
              proto.set!.call(el, v);
              queueMicrotask(sync);
            },
          });
        }
      }
      if (typeof forwardedRef === "function") forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    },
    [forwardedRef, sync]
  );

  const close = useCallback(() => setOpen(false), []);

  const openPanel = () => {
    const el = nativeRef.current;
    const btn = triggerRef.current;
    if (!el || !btn || btn.disabled) return;
    const list = readOptions(el);
    const r = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom - 12;
    const spaceAbove = r.top - 12;
    const wanted = Math.min(MAX_HEIGHT, list.length * 36 + 12);
    const above = spaceBelow < wanted && spaceAbove > spaceBelow;
    const room = above ? spaceAbove : spaceBelow;
    setOpts(list);
    setActive(
      Math.max(
        0,
        list.findIndex((o) => o.value === el.value)
      )
    );
    setPos({
      left: r.left,
      width: Math.max(r.width, 160),
      ...(above
        ? { bottom: window.innerHeight - r.top + 4 }
        : { top: r.bottom + 4 }),
      maxHeight: Math.max(120, Math.min(MAX_HEIGHT, room)),
      above,
      root: btn.closest(".mc-portal") ?? document.body,
    });
    setOpen(true);
  };

  const choose = (value: string) => {
    const el = nativeRef.current;
    setOpen(false);
    if (!el) return;
    el.focus({ preventScroll: true });
    if (el.value === value) return;
    const setter = Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      "value"
    )?.set;
    setter?.call(el, value);
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };

  // While open: a click elsewhere, a resize or scrolling the page closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || panelRef.current?.contains(t))
        return;
      close();
    };
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      close();
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  // Keep the keyboard's row in view.
  useEffect(() => {
    if (!open) return;
    panelRef.current
      ?.querySelector<HTMLElement>('[data-active="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [open, active]);

  const step = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < opts.length; i += dir) {
      if (!opts[i].disabled) return i;
    }
    return from;
  };

  const handleKey = (e: ReactKeyboardEvent<HTMLSelectElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (!open) {
      if (
        e.key === "Enter" ||
        e.key === " " ||
        (e.altKey && (e.key === "ArrowDown" || e.key === "ArrowUp"))
      ) {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => step(a, 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => step(a, -1));
        break;
      case "Home":
        e.preventDefault();
        setActive(step(-1, 1));
        break;
      case "End":
        e.preventDefault();
        setActive(step(opts.length, -1));
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (opts[active] && !opts[active].disabled) choose(opts[active].value);
        break;
      case "Escape":
        e.preventDefault();
        // Closes the list only, not a dialog the select sits in.
        e.nativeEvent.stopPropagation();
        close();
        break;
      case "Tab":
        close();
        break;
    }
  };

  // The page styles an invalid field by `aria-invalid`; the visible button
  // carries it too so the red border shows (the real <select> has it for AT).
  const invalidProps = rest["aria-invalid"]
    ? { "aria-invalid": rest["aria-invalid"] }
    : {};

  // A group's name is shown once, above its first option.
  const headings = opts.map((o, i) =>
    o.group && o.group !== opts[i - 1]?.group ? o.group : null
  );

  return (
    <>
      <select
        {...rest}
        ref={setRef}
        className={styles.native}
        onKeyDown={handleKey}
      >
        {children}
      </select>
      <button
        ref={triggerRef}
        type="button"
        tabIndex={-1}
        aria-hidden
        className={`${className ?? ""} ${styles.trigger}`.trim()}
        style={style}
        title={rest.title}
        disabled={rest.disabled}
        {...invalidProps}
        data-open={open}
        data-empty={isEmpty}
        onClick={() => {
          nativeRef.current?.focus({ preventScroll: true });
          if (open) close();
          else openPanel();
        }}
      >
        <span className={styles.label} data-label={label} />
        <ChevronDown
          className={styles.chevron}
          size={14}
          strokeWidth={2}
          aria-hidden
        />
      </button>

      {pos &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="panel"
                {...pop.panel}
                ref={panelRef}
                role="listbox"
                className={styles.panel}
                style={{
                  ...pop.panel.style,
                  left: pos.left,
                  width: pos.width,
                  top: pos.top,
                  bottom: pos.bottom,
                  maxHeight: pos.maxHeight,
                }}
              >
                {opts.length === 0 && (
                  <div className={styles.empty}>No options</div>
                )}
                {opts.map((o, i) => {
                  const heading = headings[i];
                  const selected = o.value === selectedValue;
                  return (
                    <motion.div key={`${o.value}-${i}`} {...pop.item(i)}>
                      {heading && <div className={styles.group}>{heading}</div>}
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        data-active={i === active}
                        disabled={o.disabled}
                        className={styles.option}
                        onMouseEnter={() => !o.disabled && setActive(i)}
                        onClick={() => choose(o.value)}
                      >
                        <span>{o.text}</span>
                        {selected && (
                          <Check
                            className={styles.tick}
                            size={14}
                            strokeWidth={2.4}
                            aria-hidden
                          />
                        )}
                      </button>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          pos.root
        )}
    </>
  );
}
