/**
 * The line on the sign-in and sign-up pages: it leaves the mother and child,
 * passes four stations and ends at the form. Plain geometry, worked out once,
 * so the drawing and its animations always agree on where things are.
 */

export type Point = readonly [number, number];

export interface Station {
  x: number;
  y: number;
  /** Where its name goes; none on the narrow drawing. */
  label?: { x: number; y: number; side: "below" | "right" };
}

export interface Lifeline {
  /** Size of the drawing, in its own units. */
  w: number;
  h: number;
  /** The mother and child: left edge, ground level, and size (1 = logo units). */
  pair: { x: number; ground: number; scale: number };
  stationSize: number;
  stations: Station[];
  /** The line's corners, from the child to the form. */
  path: Point[];
  /** Evenly spaced points along it. */
  points: Point[];
  /** How far along the line each station sits, 0 to 1. */
  stops: number[];
}

/** A heartbeat in the line. `dir` is 1 when the line travels right, -1 left. */
const beat = (x: number, y: number, k: number, dir: 1 | -1): Point[] =>
  (
    [
      [-13, 0],
      [-8, -17],
      [0, 15],
      [6, -9],
      [11, 0],
    ] as const
  ).map(([dx, dy]) => [x + dx * k * dir, y + dy * k]);

/** Part of a circle, from one angle to another (0 = right, 90 = down). */
const arc = (
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number
): Point[] =>
  Array.from({ length: 25 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The same line as `n + 1` points an equal distance apart. */
export function evenly(line: Point[], n: number): Point[] {
  const upTo = [0];
  for (let i = 1; i < line.length; i++)
    upTo.push(upTo[i - 1] + gap(line[i - 1], line[i]));
  const total = upTo[upTo.length - 1];
  let k = 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const want = (total * i) / n;
    while (k < line.length - 1 && upTo[k] < want) k++;
    const f = (want - upTo[k - 1]) / (upTo[k] - upTo[k - 1] || 1);
    const [a, b] = [line[k - 1], line[k]];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  });
}

const STEPS = 240;

function build(
  shape: Omit<Lifeline, "path" | "points" | "stops">,
  path: Point[]
): Lifeline {
  const points = evenly(path, STEPS);
  const stops = shape.stations.map((s) => {
    let best = 0;
    points.forEach((p, i) => {
      if (gap(p, [s.x, s.y]) < gap(points[best], [s.x, s.y])) best = i;
    });
    return best / STEPS;
  });
  return { ...shape, path, points, stops };
}

/** Just past the child's heel, where the "o" waits for the kick. */
export const heel = ({ pair }: Pick<Lifeline, "pair">, x = pair.x) =>
  x + 141.5 * pair.scale + 3;

/** The same line, reaching back to a child who stands further left. */
export const reachBack = (line: Lifeline, x: number): Lifeline =>
  x < line.path[0][0]
    ? build(line, [[x, line.path[0][1]], ...line.path])
    : line;

/** Beside the form, in a window much wider than it is tall. */
export const WIDE = build(
  {
    w: 760,
    h: 620,
    pair: { x: 14, ground: 540, scale: 1.75 },
    stationSize: 78,
    stations: [
      { x: 470, y: 540, label: { x: 470, y: 588, side: "below" } },
      { x: 500, y: 380, label: { x: 500, y: 428, side: "below" } },
      { x: 320, y: 300, label: { x: 372, y: 300, side: "right" } },
      { x: 500, y: 220, label: { x: 500, y: 268, side: "below" } },
    ],
  },
  [
    [265, 540],
    ...beat(364, 540, 1.7, 1),
    ...arc(620, 460, 80, 90, -90),
    ...beat(582, 380, 1.3, -1),
    ...arc(400, 300, 80, 90, 270),
    ...beat(630, 220, 1.7, 1),
    [760, 220],
  ]
);

/** Beside the form, in a squarer window: taller rows. */
export const TALL = build(
  {
    w: 760,
    h: 760,
    pair: { x: 14, ground: 672, scale: 1.75 },
    stationSize: 84,
    stations: [
      { x: 500, y: 672, label: { x: 500, y: 723, side: "below" } },
      { x: 508, y: 484, label: { x: 508, y: 535, side: "below" } },
      { x: 330, y: 390, label: { x: 386, y: 390, side: "right" } },
      { x: 508, y: 296, label: { x: 508, y: 347, side: "below" } },
    ],
  },
  [
    [265, 672],
    ...beat(398, 672, 1.9, 1),
    ...arc(632, 578, 94, 90, -90),
    ...beat(596, 484, 1.4, -1),
    ...arc(424, 390, 94, 90, 270),
    ...beat(640, 296, 1.9, 1),
    [760, 296],
  ]
);

/** Above the form, on phones. */
export const SLIM = build(
  {
    w: 360,
    h: 152,
    pair: { x: 8, ground: 128, scale: 0.62 },
    stationSize: 34,
    stations: [
      { x: 136, y: 128 },
      { x: 188, y: 128 },
      { x: 240, y: 128 },
      { x: 292, y: 128 },
    ],
  },
  [[98, 128], ...arc(326, 142, 14, -90, 0), [340, 152]]
);

export const pathOf = (points: Point[]) =>
  "M" + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L");

/** Slow at both ends. */
export const ease = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

/** When `ease` gets to `p`: the moment the "o" reaches a station. */
export const whenAt = (p: number) =>
  p < 0.5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2);

export const pointAt = (line: Lifeline, p: number): Point =>
  line.points[Math.round(Math.min(1, Math.max(0, p)) * STEPS)];
