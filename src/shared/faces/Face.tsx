"use client";

import { useSyncExternalStore, type CSSProperties } from "react";

import { bornOf, subscribeBorn } from "./born";
import { FlatFace } from "./flat";
import styles from "./Face.module.css";
import { lookOf, patientKey, staffFace, type FaceKey } from "./pickFace";

export type Palette = "clinical" | "ngo";

type Props = {
  /** Whose picture: the patient's or account's id. */
  id: string;
  size?: number;
  /** "face": the round picture for lists. "bust": head and shoulders, no backdrop. */
  crop?: "face" | "bust";
  /** The NGO portal has its own colours and never shows the hospital's blue. */
  palette?: Palette;
  /** The bust breathes very slightly. */
  alive?: boolean;
  className?: string;
  style?: CSSProperties;
} & (
  | {
      kind?: "patient";
      /** Her date of birth, when the caller has it; picks her age group. */
      born?: string | null;
      /** The face a list chose for her so neighbours differ (faceRun). */
      faceKey?: FaceKey;
    }
  | { kind: "staff"; gender?: string | null }
);

const noop = () => () => {};

/**
 * A person's character. Decoration only: the name is always written beside
 * it, so it is hidden from screen readers.
 */
export function Face(props: Props) {
  const {
    id,
    size = 44,
    crop = "face",
    palette = "clinical",
    alive = false,
    className,
    style,
  } = props;
  const patient = props.kind !== "staff";
  // A birth date learnt elsewhere in the app, for callers that only have an id.
  const learnt = useSyncExternalStore(
    patient ? subscribeBorn : noop,
    () => (patient ? bornOf(id) : undefined),
    () => undefined
  );
  const look =
    props.kind === "staff"
      ? staffFace(id, props.gender)
      : lookOf(props.faceKey ?? patientKey(id, props.born ?? learnt));
  const round = crop === "face";
  const classes = [
    "mc-face",
    `mc-face-${crop}`,
    alive && !round && styles.alive,
    className,
  ];
  return (
    <FlatFace
      look={look}
      size={size}
      round={round}
      palette={palette}
      className={classes.filter(Boolean).join(" ")}
      style={style}
    />
  );
}
