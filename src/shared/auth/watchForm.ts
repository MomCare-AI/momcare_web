/**
 * Makes the mother and child react to the form: they look at the box being
 * filled in, close their eyes and turn away from a password, hop when the form
 * is sent and shake their heads when it comes back with a problem.
 *
 * It only sets CSS variables on `stage`, so typing never re-renders anything.
 */

const FIELD = "input:not([type=checkbox]):not([type=radio]), select, textarea";
const PASSWORD = '[autocomplete$="-password"]';

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;
const middle = (b: Box) => ({
  x: (b.left + b.right) / 2,
  y: (b.top + b.bottom) / 2,
});

/**
 * Where to look, each from -1 to 1. Seen from across the page, two boxes on
 * one form are almost in the same direction, so what counts is the box's place
 * among the others: the first one is up, the last one is down.
 */
export function lookAt(
  field: Box,
  fields: Box[],
  card: Box,
  heads: Box
): { x: number; y: number } {
  const { x, y } = middle(field);
  const rows = fields.map((b) => middle(b).y);
  const [first, last] = [Math.min(...rows), Math.max(...rows)];
  const down = last - first > 8 ? (y - first) / (last - first) : 0.5;
  const across = (x - card.left) / (card.right - card.left);
  return card.left >= heads.right - 1
    ? { x: 0.7 + 0.3 * across, y: -0.75 + 1.5 * down }
    : { x: 0.9 * across - 0.1, y: 0.3 + 0.7 * down };
}

export function watchForm(
  stage: HTMLElement,
  card: HTMLElement,
  still: boolean
) {
  const set = (name: string, value: number) =>
    stage.style.setProperty(name, value.toFixed(3));
  const heads = () => {
    for (const el of stage.querySelectorAll('[data-part="pair"]')) {
      const box = el.getBoundingClientRect();
      if (box.width) return box;
    }
    return null;
  };
  let field: Element | null = null;

  const rest = () => {
    field = null;
    delete stage.dataset.mood;
    set("--ex", 0);
    set("--ey", 0);
    set("--open", 0.82);
    set("--lean", 0);
  };

  const look = () => {
    const from = heads();
    if (!field || !from) return;
    const shy = field.matches(PASSWORD);
    const all = [
      ...(field.closest("form") ?? card).querySelectorAll(FIELD),
    ].map((el) => el.getBoundingClientRect());
    const { x, y } = lookAt(
      field.getBoundingClientRect(),
      all.filter((b) => b.width > 0),
      card.getBoundingClientRect(),
      from
    );
    stage.dataset.mood = shy ? "shy" : "look";
    set("--ex", shy ? -1.05 : x);
    set("--ey", shy ? 0.2 : y);
    set("--open", 0.96);
    set("--lean", shy ? -13 : 4 + y * 3);
  };

  const onFocus = (e: FocusEvent) => {
    const el = e.target as Element;
    if (!el.matches?.(FIELD)) return;
    field = el;
    look();
  };
  const onBlur = (e: FocusEvent) => {
    // Moving on to a button or a link of the same form is not leaving it.
    if (!card.contains(e.relatedTarget as Node | null)) rest();
  };

  const act = (frames: Keyframe[], duration: number) => {
    if (still) return;
    stage.querySelectorAll<HTMLElement>("[data-hop]").forEach((el) => {
      el.animate?.(frames, {
        duration,
        delay: el.dataset.hop === "child" ? 100 : 0,
        easing: "cubic-bezier(0.3, 0, 0.2, 1)",
      });
    });
  };
  const onSubmit = () =>
    act(
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-9%)", offset: 0.3 },
        { transform: "translateY(0)", offset: 0.6 },
        { transform: "translateY(-3%)", offset: 0.78 },
        { transform: "translateY(0)" },
      ],
      760
    );
  const problems = new MutationObserver((changes) => {
    const alert = changes.some((c) =>
      [...c.addedNodes].some(
        (n) =>
          n instanceof Element &&
          (n.matches('[role="alert"]') || n.querySelector('[role="alert"]'))
      )
    );
    if (alert)
      act(
        [0, -3, 3, -2, 2, 0].map((x) => ({ transform: `translateX(${x}%)` })),
        460
      );
  });

  // With nothing selected they follow the mouse.
  let frame = 0;
  const onMove = (e: PointerEvent) => {
    if (field || still || e.pointerType !== "mouse" || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = heads();
      if (field || !box) return;
      set("--ex", clamp((e.clientX - box.left - box.width / 2) / 420));
      set("--ey", clamp((e.clientY - box.top - box.height * 0.2) / 320));
    });
  };

  rest();
  card.addEventListener("focusin", onFocus);
  card.addEventListener("focusout", onBlur);
  card.addEventListener("submit", onSubmit);
  stage.addEventListener("pointermove", onMove);
  problems.observe(card, { childList: true, subtree: true });
  // A box can already be selected when the page wakes up.
  const now = document.activeElement;
  if (now && card.contains(now) && now.matches(FIELD)) {
    field = now;
    look();
  }

  return () => {
    card.removeEventListener("focusin", onFocus);
    card.removeEventListener("focusout", onBlur);
    card.removeEventListener("submit", onSubmit);
    stage.removeEventListener("pointermove", onMove);
    problems.disconnect();
    cancelAnimationFrame(frame);
  };
}
