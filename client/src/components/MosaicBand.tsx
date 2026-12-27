import { useId } from "react";

const T = 10;
const CELL = 28;
const ROWS = 6;
const COLORS = { cobalt: "#2f4fae", teal: "#3a9a9c", saffron: "#e6a544", rose: "#cf5078", blush: "#f0b9c4", white: "#f7f0e8", leaf: "#3c7d57" };

/** Colour of the tile in column i and row j: mirrored diamonds between lotus buds. */
function paint(i: number, j: number) {
  const y = Math.abs(j - (ROWS - 1) / 2);
  const x = Math.abs(((i + 0.5) % 14) - 7);
  const d = x + y;
  if (d < 1.6) return "mirror";
  if (d < 2.6) return COLORS.white;
  if (d < 3.6) return i < 14 ? COLORS.rose : COLORS.saffron;
  const edge = 7 - x + y;
  if (edge < 1.6) return "mirror";
  if (edge < 2.6) return COLORS.blush;
  return (i + j) % 5 === 0 ? COLORS.leaf : j > 2 === i < 14 ? COLORS.teal : COLORS.cobalt;
}
/** A steady "random" number for tile n. */
const wild = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};
const TILES = Array.from({ length: CELL * ROWS }, (_, n) => {
  const [i, j] = [n % CELL, Math.floor(n / CELL)];
  const at = (x: number, y: number, k: number) => `${(x + wild(n * 8 + k) * 1.1).toFixed(2)},${(y + wild(n * 8 + k + 4) * 1.1).toFixed(2)}`;
  const [x, y] = [i * T + 0.8, j * T + 0.8];
  return { points: [at(x, y, 0), at(x + T - 1.6, y, 1), at(x + T - 1.6, y + T - 1.6, 2), at(x, y + T - 1.6, 3)].join(" "), fill: paint(i, j), light: 0.86 + (wild(n + 900) + 0.5) * 0.14 };
});

/** A strip of hand-cut tiles, as on Charmi's mirror-work plates. */
export default function MosaicBand({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" className={`mosaic-band ${className}`} width="100%" height={(ROWS * T) / 2}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#b9c2ca" />
          <stop offset="1" stopColor="#eef1f3" />
        </linearGradient>
        <pattern id={`${id}p`} width={CELL * T} height={ROWS * T} patternUnits="userSpaceOnUse" patternTransform="scale(0.5)">
          <rect width={CELL * T} height={ROWS * T} fill="#85766f" />
          {TILES.map((t, n) => (
            <polygon key={n} points={t.points} fill={t.fill === "mirror" ? `url(#${id}m)` : t.fill} opacity={t.light} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id}p)`} />
    </svg>
  );
}
