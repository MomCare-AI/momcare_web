import type { CSSProperties, ReactNode } from "react";

/**
 * The MomCare logo, drawn once and used everywhere.
 *
 * The first m is a mother standing beside her child. The letters are drawn
 * shapes, not type, so the logo needs no font and stays sharp at any size.
 * Nothing else in the app should carry its own copy of the logo.
 */

export const BRAND = {
  blue: "#0358ff",
  ink: "#040a0a",
  white: "#ffffff",
  green: "#84f75e",
} as const;

type Part = "mother" | "child" | "mom" | "care";
/** "green" is the NGO portal's: that portal has no blue in it. */
export type LogoTone = "color" | "onBlue" | "green";

/** "care" is white, not ink, on blue: ink on this blue is only 3.65:1. */
const TONES: Record<LogoTone, Record<Part, string>> = {
  color: {
    mother: BRAND.blue,
    child: BRAND.green,
    mom: BRAND.blue,
    care: BRAND.ink,
  },
  green: {
    mother: "#0f5c30",
    child: "#7cc243",
    mom: "#0f5c30",
    care: BRAND.ink,
  },
  onBlue: {
    mother: BRAND.white,
    child: BRAND.green,
    mom: BRAND.white,
    care: BRAND.white,
  },
};

const line = (d: string, width = 21) => (
  <path d={d} fill="none" stroke="currentColor" strokeWidth={width} />
);

const ring = (cx: number) => (
  <circle
    cx={cx}
    cy={50}
    r={39.5}
    fill="none"
    stroke="currentColor"
    strokeWidth={21}
  />
);

export type Glyph = { id: string; part: Part; shape: ReactNode };

/** Letter height runs from 0 to 100; the mother stands taller, up to -74.5. */
export const GLYPHS: Glyph[] = [
  {
    id: "child",
    part: "child",
    shape: (
      <path
        fill="currentColor"
        d="M74.25 11.05A39.75 39.75 0 0 1 141.5 39.75V100H117V39.75A15.25 15.25 0 0 0 86.5 39.75H74.25Z"
      />
    ),
  },
  {
    id: "mother",
    part: "mother",
    shape: line("M12.25 100V9.25A31 31 0 0 1 74.25 9.25V100", 24.5),
  },
  {
    id: "motherHead",
    part: "mother",
    shape: <circle cx={43.25} cy={-56.5} r={18} fill="currentColor" />,
  },
  {
    id: "childHead",
    part: "child",
    shape: <circle cx={101.75} cy={-20} r={15.5} fill="currentColor" />,
  },
  { id: "o", part: "mom", shape: ring(203.5) },
  {
    id: "m",
    part: "mom",
    shape: line(
      "M276 100V37.25A26.75 26.75 0 0 1 329.5 37.25V100M329.5 37.25A26.75 26.75 0 0 1 383 37.25V100"
    ),
  },
  {
    id: "c",
    part: "care",
    shape: line("M483.91 77.44A39.5 39.5 0 1 1 483.91 22.56"),
  },
  {
    id: "a",
    part: "care",
    shape: (
      <>
        {ring(549.1)}
        {line("M589 0V100")}
      </>
    ),
  },
  {
    id: "r",
    part: "care",
    shape: line("M628 100V47A36.5 36.5 0 0 1 664.5 10.5H673.5"),
  },
  {
    id: "e",
    part: "care",
    shape: (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M780.68 59H703.93A29 29 0 0 0 752.01 70.51L766.86 85.36A50 50 0 1 1 780.68 59ZM703.93 41A29 29 0 0 1 759.07 41Z"
      />
    ),
  },
];

export const WORDMARK = { x: 0, y: -75, width: 782, height: 175 } as const;
export const WORDMARK_VIEWBOX = `${WORDMARK.x} ${WORDMARK.y} ${WORDMARK.width} ${WORDMARK.height}`;

/** The hole of the first o, in wordmark units. The opening screen zooms into it. */
export const WORDMARK_O = { cx: 203.5, cy: 50, inner: 29 } as const;

type LogoProps = {
  className?: string;
  style?: CSSProperties;
  /** Set false where the name is already written or announced beside it. */
  labelled?: boolean;
};

const label = (labelled: boolean) =>
  labelled
    ? ({ role: "img", "aria-label": "MomCare" } as const)
    : ({ "aria-hidden": true } as const);

export function LogoWordmark({
  tone = "color",
  labelled = true,
  className,
  style,
}: LogoProps & { tone?: LogoTone }) {
  return (
    <svg
      viewBox={WORDMARK_VIEWBOX}
      className={className}
      style={style}
      {...label(labelled)}
    >
      {GLYPHS.map(({ id, part, shape }) => (
        <g key={id} color={TONES[tone][part]}>
          {shape}
        </g>
      ))}
    </svg>
  );
}

/** The app icon: the mother and child alone on the blue tile. */
export function LogoIcon({ labelled = true, className, style }: LogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      style={style}
      {...label(labelled)}
    >
      <rect width={100} height={100} rx={23} fill={BRAND.blue} />
      <g transform="translate(16.61 33.305) scale(.53)">
        <g color={BRAND.green}>
          {line("M70.5 66A22.5 22.5 0 0 1 115.5 66V100")}
          <circle cx={94} cy={17} r={13.5} fill="currentColor" />
        </g>
        <g color={BRAND.white}>
          {line("M10.5 100V40.5A30 30 0 0 1 70.5 40.5V100")}
          <circle cx={40.5} cy={-20} r={17} fill="currentColor" />
        </g>
      </g>
    </svg>
  );
}
