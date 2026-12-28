import { plasmaCss } from "../lib/plasma";

const T = 8;
const CELL = 96;
const ROWS = 3;

/** Attention of row j to column i: a few soft peaks and a little noise, repeating without a seam. */
function weight(i: number, j: number) {
  const a = (i / CELL) * Math.PI * 2;
  const s = Math.sin((i * 7 + j * 131) * 127.1) * 43758.5453;
  const peaks = Math.max(0, Math.sin(a * 3 + j * 0.9)) ** 5 * 0.62 + Math.max(0, Math.sin(a * 7 - j * 1.7)) ** 9 * 0.4;
  return Math.min(0.94, 0.03 + peaks + (s - Math.floor(s)) * 0.16);
}
const TILES = Array.from({ length: CELL * ROWS }, (_, n) => ({ x: (n % CELL) * T, y: Math.floor(n / CELL) * T, fill: plasmaCss(weight(n % CELL, Math.floor(n / CELL))) }));

/** A strip of small tiles, coloured like an attention map. */
export default function MosaicBand({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`mosaic-band ${className}`} width="100%" height={ROWS * T}>
      <defs>
        <pattern id="attention" width={CELL * T} height={ROWS * T} patternUnits="userSpaceOnUse">
          <rect width={CELL * T} height={ROWS * T} fill="#08080a" />
          {TILES.map((t, n) => (
            <rect key={n} x={t.x + 0.5} y={t.y + 0.5} width={T - 1} height={T - 1} rx="1" fill={t.fill} />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#attention)" />
    </svg>
  );
}
