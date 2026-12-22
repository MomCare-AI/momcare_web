import { RefreshCw, Unplug } from "lucide-react";

import { LogoWordmark } from "@/core/brand/Logo";

import s from "./unavailable.module.css";

/** The account could not be checked (slow server, busy network): say so, and
 *  give two ways on, instead of a loader that never ends. */
export function ConsoleUnavailable({
  message,
  onRetry,
  onSignOut,
}: {
  message: string;
  onRetry: () => void;
  onSignOut: () => void;
}) {
  return (
    <div className="mc-portal">
      <div className={s.stage}>
        <LogoWordmark className={s.logo} />
        <section className={`mc-tone-ink ${s.card}`}>
          <span className="mc-dot" data-tone="lime">
            <Unplug size={22} strokeWidth={1.9} aria-hidden />
          </span>
          <h1 className={s.title}>The console did not open</h1>
          <p role="alert" className={s.text}>
            {message}
          </p>
          <div className={s.actions}>
            <button type="button" onClick={onRetry} className="mc-btn">
              <RefreshCw size={17} strokeWidth={2} aria-hidden />
              Try again
            </button>
            <button type="button" onClick={onSignOut} className="mc-btn-ghost">
              Back to sign in
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
