import s from "./toggle.module.css";

/** A switch that says On or Off in words beside its track. */
export function Toggle({
  label,
  on,
  disabled,
  onClick,
}: {
  label: string;
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={s.toggle}
      onClick={onClick}
    >
      <span className={s.word}>{on ? "On" : "Off"}</span>
      <span className={s.track} aria-hidden>
        <span />
      </span>
    </button>
  );
}
