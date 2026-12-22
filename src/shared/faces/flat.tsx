import type { CSSProperties } from "react";

/**
 * Flat 2D characters, drawn in SVG from a handful of parts: skin, hair, a
 * scarf or hijab, eyes, brows, glasses, earrings, a nose pin, age lines, and
 * clothes (a white coat for staff). No picture files: every face is sharp at
 * any size. A "look" is one finished character.
 */

export type Band = "teen" | "twenties" | "thirties" | "forties";

export interface Look {
  /** Index into SKIN. */
  skin: number;
  hair: string;
  style: "long" | "bun" | "ponytail" | "bob" | "braid" | "curly" | "short";
  fringe: "side" | "centre" | "bangs" | "none";
  /** A hijab hides the hair; a dupatta sits back on the head and shows it. */
  wrap?: { kind: "hijab" | "dupatta"; colour: string };
  eyes: "open" | "closed";
  iris?: string;
  brows: "arch" | "flat" | "up";
  mouth: "smile" | "open" | "small";
  glasses?: "round" | "square";
  earrings?: boolean;
  nosePin?: boolean;
  /** Fine lines at the eyes and mouth. */
  lines?: boolean;
  /** A grey lock in the fringe. */
  streak?: boolean;
  /** A coloured clip in the hair. */
  clip?: string;
  cloth: string;
  male?: boolean;
  beard?: boolean;
  moustache?: boolean;
  cap?: boolean;
  /** A doctor's white coat over the clothes, with a stethoscope. */
  coat?: boolean;
  backdrop: Backdrop;
}

type Backdrop = "blue" | "lime" | "mint" | "peach" | "sand" | "grey";

const SKIN = [
  { base: "#f6d3b3", shade: "#e6b48f" },
  { base: "#eab98f", shade: "#d49b6f" },
  { base: "#d49a6a", shade: "#b97d50" },
  { base: "#b87b4f", shade: "#9a6139" },
  { base: "#8f5a37", shade: "#744526" },
];

/** Backdrops behind the round picture; the NGO portal keeps to its greens. */
const BACKDROPS: Record<"clinical" | "ngo", Record<Backdrop, string>> = {
  clinical: {
    blue: "#d6e3ff",
    lime: "#e6f9c4",
    mint: "#d5f1e3",
    peach: "#fbe2d3",
    sand: "#f2e8d8",
    grey: "#e4eaea",
  },
  ngo: {
    blue: "#d3e4d8",
    lime: "#e6f9c4",
    mint: "#d5f1e3",
    peach: "#eef0d8",
    sand: "#f2e8d8",
    grey: "#e1e8e3",
  },
};

const INK = "#2a1d18";
const GOLD = "#e0ac35";
const GREY_HAIR = "#b9b6b1";

/** The hair behind the head and neck. */
function HairBack({ look }: { look: Look }) {
  const c = look.hair;
  switch (look.style) {
    case "long":
      return (
        <path
          fill={c}
          d="M54 84C50 44 76 30 100 30s50 14 46 54l8 72c1 12-14 14-20 6l-6-46H72l-6 46c-6 8-21 6-20-6z"
        />
      );
    case "bob":
      return (
        <path
          fill={c}
          d="M52 88C48 46 76 32 100 32s52 14 48 56v38c0 8-9 11-14 5H66c-5 6-14 3-14-5z"
        />
      );
    case "bun":
      return (
        <>
          <circle cx="100" cy="30" r="17" fill={c} />
          <path fill={c} d="M56 86C54 48 78 36 100 36s46 12 44 50z" />
        </>
      );
    case "ponytail":
      return (
        <>
          <path
            fill={c}
            d="M130 50c22 6 30 34 24 66-3 18-6 30-14 36 2-22 0-44-14-62z"
          />
          <path fill={c} d="M56 86C54 48 78 36 100 36s46 12 44 50z" />
        </>
      );
    case "braid":
      return (
        <path fill={c} d="M56 90C52 46 78 34 100 34s48 12 44 56l-2 30H58z" />
      );
    case "curly":
      return (
        <g fill={c}>
          {[
            [62, 58, 17],
            [80, 40, 18],
            [100, 34, 19],
            [120, 40, 18],
            [138, 58, 17],
            [146, 80, 15],
            [54, 80, 15],
            [148, 102, 13],
            [52, 102, 13],
          ].map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
          ))}
        </g>
      );
    case "short":
      return <path fill={c} d="M58 84C56 46 78 34 100 34s44 12 42 50z" />;
  }
}

/** The hair over the forehead. */
function Fringe({ look }: { look: Look }) {
  const c = look.hair;
  if (look.style === "curly") {
    return (
      <g fill={c}>
        {[
          [70, 56, 12],
          [86, 48, 12],
          [102, 46, 12],
          [118, 50, 12],
          [132, 60, 11],
        ].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
    );
  }
  switch (look.fringe) {
    case "side":
      return (
        <>
          <path
            fill={c}
            d="M59 86C56 52 78 38 102 39c24 1 40 16 38 44-10-17-28-25-46-21-16 4-28 12-35 24z"
          />
          {look.streak && (
            <path
              fill={GREY_HAIR}
              d="M96 41c10 0 20 3 27 9-12-3-24-2-33 2-8 4-14 9-18 14 4-14 12-25 24-25z"
            />
          )}
        </>
      );
    case "centre":
      return (
        <>
          <path
            fill={c}
            d="M59 88C57 52 78 39 100 40c22-1 43 12 41 48-6-20-22-33-41-35-19 2-35 15-41 35z"
          />
          {look.streak && (
            <path
              fill={GREY_HAIR}
              d="M100 41c-12 1-22 6-29 14 9-5 19-6 29-4z"
            />
          )}
        </>
      );
    case "bangs":
      return (
        <path
          fill={c}
          d="M59 80C58 50 78 38 100 38s42 12 41 42c-2-4-6-6-10-6-6 6-14 4-18-1-6 6-16 6-22 0-6 6-16 5-20-1-5 2-9 4-12 8z"
        />
      );
    case "none":
      return null;
  }
}

function Eyes({ look }: { look: Look }) {
  const iris = look.iris ?? "#5b3620";
  if (look.eyes === "closed") {
    return (
      <g fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round">
        <path d="M75 96q9 7 18 0" />
        <path d="M107 96q9 7 18 0" />
        {!look.male && <path d="M75 96l-4 2M125 96l4 2" />}
      </g>
    );
  }
  return (
    <g>
      {[84, 116].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="95" rx="10" ry="11" fill="#ffffff" />
          <circle cx={x} cy="96" r="7.5" fill={iris} />
          <circle cx={x} cy="96" r="4" fill="#160e0b" />
          <circle cx={x + 2.6} cy="92.6" r="2.3" fill="#ffffff" />
          <path
            d={`M${x - 11} 93q11-11 22 0`}
            fill="none"
            stroke={INK}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </g>
      ))}
      {!look.male && (
        <g stroke={INK} strokeWidth="2.2" strokeLinecap="round">
          <path d="M73 91l-4-2M73.5 94l-4.5 0" />
          <path d="M127 91l4-2M126.5 94l4.5 0" />
        </g>
      )}
    </g>
  );
}

function Brows({ look }: { look: Look }) {
  const d =
    look.brows === "arch"
      ? ["M74 80q10-7 20-1", "M106 79q10-6 20 1"]
      : look.brows === "up"
        ? ["M74 76q10-6 20-2", "M106 74q10-4 20 2"]
        : ["M74 80q10-3 20 0", "M106 80q10-3 20 0"];
  return (
    <g
      fill="none"
      stroke={look.style === "short" && look.male ? look.hair : darker(look)}
      strokeWidth={look.male ? 4.6 : 3.6}
      strokeLinecap="round"
    >
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </g>
  );
}

/** Brows read better a shade darker than grey or light hair. */
function darker(look: Look): string {
  return look.hair === GREY_HAIR || look.hair === "#d9d6d1"
    ? "#7d7873"
    : look.hair;
}

function Mouth({ look }: { look: Look }) {
  if (look.mouth === "open") {
    return (
      <g>
        <path d="M88 117q12 15 24 0z" fill="#7a2632" />
        <path d="M90 117.5h20q-1 4-3 5h-14q-2-1-3-5z" fill="#ffffff" />
        <path d="M95 125q5 3 10 0q-5-3-10 0z" fill="#e57a86" />
      </g>
    );
  }
  if (look.mouth === "small") {
    return <ellipse cx="100" cy="120" rx="4.5" ry="3.5" fill="#8e3b45" />;
  }
  return (
    <path
      d="M89 117q11 10 22 0"
      fill="none"
      stroke="#8e3b45"
      strokeWidth="3"
      strokeLinecap="round"
    />
  );
}

function Glasses({ look }: { look: Look }) {
  if (!look.glasses) return null;
  const frame = {
    fill: "#ffffff",
    fillOpacity: 0.12,
    stroke: INK,
    strokeWidth: 3.6,
  };
  return (
    <g>
      {look.glasses === "round" ? (
        <>
          <circle cx="84" cy="95" r="14" {...frame} />
          <circle cx="116" cy="95" r="14" {...frame} />
        </>
      ) : (
        <>
          <rect x="69" y="83" width="30" height="24" rx="7" {...frame} />
          <rect x="101" y="83" width="30" height="24" rx="7" {...frame} />
        </>
      )}
      <path
        d="M98 93q2-2 4 0"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

function Clothes({ look }: { look: Look }) {
  const skin = SKIN[look.skin];
  if (look.coat) {
    return (
      <g>
        {!look.wrap?.kind.startsWith("hijab") && (
          <path fill={look.cloth} d="M74 150h52l-26 34z" />
        )}
        <path
          fill="#f7f9f9"
          d="M26 200c0-30 22-46 52-50l22 36 22-36c30 4 52 20 52 50z"
        />
        <path
          fill="#dde4e4"
          d="M78 150l22 36-12-2-16-30zM122 150l-22 36 12-2 16-30z"
        />
        <path
          d="M84 150c-6 18 0 30 10 34M116 150c6 18 0 30-10 34"
          fill="none"
          stroke="#3b4a4a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="94" cy="186" r="4" fill="#3b4a4a" />
        <path
          d="M138 172h18"
          stroke="#dde4e4"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return (
    <g>
      <path fill={look.cloth} d="M26 200c0-32 24-50 74-50s74 18 74 50z" />
      {!look.wrap && !look.male && (
        <path fill={skin.shade} d="M88 150l12 14 12-14z" />
      )}
      {look.male && <path fill={skin.shade} d="M90 150q10 8 20 0z" />}
    </g>
  );
}

/** A hijab over head and shoulders, drawn behind the face. */
function HijabBack({ colour }: { colour: string }) {
  return (
    <path
      fill={colour}
      d="M46 102C42 54 68 30 100 30s58 24 54 72c2 26 12 44 24 98H22c12-54 22-72 24-98z"
    />
  );
}

/** The hijab's edge over the forehead and round the cheeks. */
function HijabFront({ colour }: { colour: string }) {
  return (
    <>
      <path
        fill={colour}
        d="M58 92C56 54 78 40 100 40s44 14 42 52c-6-22-22-34-42-34S64 70 58 92z"
      />
      <path
        d="M70 52q30-16 60 0"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.22"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

/** A dupatta laid back on the head, the hair showing in front. */
function DupattaBack({ colour }: { colour: string }) {
  return (
    <path
      fill={colour}
      d="M50 98C46 50 70 26 100 26s54 24 50 72c4 30 14 50 24 102H26c10-52 20-72 24-102z"
    />
  );
}

/**
 * One character as an SVG. `round` puts it in a coloured circle for lists;
 * otherwise it is head and shoulders on a clear background.
 */
export function FlatFace({
  look: given,
  size,
  round,
  palette = "clinical",
  className,
  style,
}: {
  look: Look;
  size: number;
  round: boolean;
  palette?: "clinical" | "ngo";
  className?: string;
  style?: CSSProperties;
}) {
  // The NGO portal never shows the hospital's blue, on clothes either.
  const look =
    palette === "ngo" && given.cloth === "#0358ff"
      ? { ...given, cloth: "#0e6a33" }
      : given;
  const skin = SKIN[look.skin];
  const hijab = look.wrap?.kind === "hijab";
  const dupatta = look.wrap?.kind === "dupatta";
  return (
    <svg
      viewBox={round ? "20 22 160 160" : "0 0 200 200"}
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden
      focusable="false"
    >
      {round && (
        <rect
          x="0"
          y="0"
          width="200"
          height="200"
          fill={BACKDROPS[palette][look.backdrop]}
        />
      )}
      {hijab && <HijabBack colour={look.wrap!.colour} />}
      {dupatta && <DupattaBack colour={look.wrap!.colour} />}
      {!hijab && <HairBack look={look} />}
      {/* Under a hijab the neck is covered; the coat still shows on staff. */}
      {!hijab && (
        <rect x="88" y="120" width="24" height="34" rx="6" fill={skin.shade} />
      )}
      {(!hijab || look.coat) && <Clothes look={look} />}
      {hijab && !look.coat && (
        <path
          d="M58 168q42-22 84 0"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.18"
          strokeWidth="4"
          strokeLinecap="round"
        />
      )}
      {!hijab && (
        <g>
          <ellipse cx="59" cy="98" rx="7" ry="10" fill={skin.shade} />
          <ellipse cx="141" cy="98" rx="7" ry="10" fill={skin.shade} />
          {look.earrings && (
            <g fill={GOLD}>
              <circle cx="58" cy="110" r="3" />
              <ellipse cx="58" cy="117" rx="2.6" ry="4.2" />
              <circle cx="142" cy="110" r="3" />
              <ellipse cx="142" cy="117" rx="2.6" ry="4.2" />
            </g>
          )}
        </g>
      )}
      <path
        fill={skin.base}
        d="M60 84c0-28 18-42 40-42s40 14 40 42v12c0 24-18 40-40 40S60 120 60 96z"
      />
      {look.lines && (
        <g
          fill="none"
          stroke={skin.shade}
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M68 92l-4-2M68 97l-4 1" />
          <path d="M132 92l4-2M132 97l4 1" />
          <path d="M84 112q-3 6 1 11M116 112q3 6-1 11" />
        </g>
      )}
      {hijab ? (
        <HijabFront colour={look.wrap!.colour} />
      ) : (
        <Fringe look={look} />
      )}
      {look.clip && (
        <rect
          x="118"
          y="52"
          width="16"
          height="6"
          rx="3"
          fill={look.clip}
          transform="rotate(28 126 55)"
        />
      )}
      {look.cap && (
        <g>
          <path fill="#f4f1ea" d="M62 66c2-22 18-30 38-30s36 8 38 30z" />
          <path
            d="M66 60h68"
            stroke="#d8c48a"
            strokeWidth="3"
            strokeDasharray="4 4"
          />
        </g>
      )}
      <Brows look={look} />
      <Eyes look={look} />
      <circle cx="74" cy="110" r="7" fill="#f2848c" opacity="0.32" />
      <circle cx="126" cy="110" r="7" fill="#f2848c" opacity="0.32" />
      <path
        d="M100 99q-4 9 0 12q3 1 5-1"
        fill="none"
        stroke={skin.shade}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {look.nosePin && <circle cx="106" cy="108" r="1.9" fill={GOLD} />}
      {look.beard && (
        <path
          fill={look.hair}
          d="M60 96c2 26 18 42 40 42s38-16 40-42c-6 12-12 18-20 20-6-6-34-6-40 0-8-2-14-8-20-20z"
        />
      )}
      {look.moustache && (
        <path
          fill={look.hair}
          d="M86 114c6-6 12-4 14-1 2-3 8-5 14 1-5 2-10 3-14 1-4 2-9 1-14-1z"
        />
      )}
      <Mouth look={look} />
      <Glasses look={look} />
      {look.style === "braid" && !hijab && (
        <g fill={look.hair}>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse
              key={i}
              cx={136 + i * 1.5}
              cy={124 + i * 13}
              rx="8"
              ry="8"
            />
          ))}
          <circle cx="143" cy="190" r="4" fill={look.clip ?? GOLD} />
        </g>
      )}
      {dupatta && (
        <path
          fill={look.wrap!.colour}
          d="M28 200c6-26 22-40 46-44l-10 44zM172 200c-6-26-22-40-46-44l10 44z"
        />
      )}
    </svg>
  );
}
