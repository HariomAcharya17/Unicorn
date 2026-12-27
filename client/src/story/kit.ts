export type Ctx = CanvasRenderingContext2D;
export interface Pt {
  x: number;
  y: number;
}

/** Scenes are drawn on a board this big, then scaled to the footer. */
export const W = 1600;
export const H = 640;

export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix = (a: Pt, b: Pt, k: number): Pt => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
/** Goes smoothly from 0 to 1 while `t` runs from `from` to `to`. */
export const ramp = (t: number, from: number, to: number) => {
  const k = clamp((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};
/** 1 between `from` and `to`, with soft ends. */
export const during = (t: number, from: number, to: number, soft = 0.95) => ramp(t, from, from + soft) * (1 - ramp(t, to - soft, to));
/** A fixed random number from 0 to 1. */
export const rand = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

const paths = new Map<string, Path2D>();
/** Path objects are parsed once and reused on every frame. */
export const path = (d: string) => {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
};
export const fill = (c: Ctx, color: string | CanvasGradient, d: string) => {
  c.fillStyle = color;
  c.fill(path(d));
};
export const line = (c: Ctx, color: string, width: number, d: string) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(path(d));
};
export const box = (c: Ctx, color: string | CanvasGradient, x: number, y: number, w: number, h: number, r: number | number[] = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
export const oval = (c: Ctx, color: string | CanvasGradient, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, 7);
  c.fill();
};
export const seg = (c: Ctx, color: string, width: number, ...pts: Pt[]) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.stroke();
};
export const text = (c: Ctx, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "left", weight = 600, font = '"Geist", system-ui, sans-serif') => {
  c.font = `${weight} ${size}px ${font}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = color;
  c.fillText(s, x, y);
};
export const down = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
};
export const glow = (c: Ctx, x: number, y: number, r: number, color: string, alpha = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgb(255 200 120 / 0)");
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
};
export const at = (c: Ctx, x: number, y: number, scale: number, draw: () => void, turn = 0) => {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  c.scale(scale, scale);
  draw();
  c.restore();
};

/** Where the elbow or knee goes, for a limb from `a` to `b`. `bend` picks the side. */
export const joint = (a: Pt, b: Pt, l1: number, l2: number, bend: number): Pt => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1, l1 + l2 - 0.5);
  const angle = Math.atan2(dy, dx) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return { x: a.x + Math.cos(angle) * l1, y: a.y + Math.sin(angle) * l1 };
};
/** Keeps a hand within reach of its shoulder. */
export const reach = (a: Pt, b: Pt, max: number): Pt => {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  return d <= max ? b : mix(a, b, max / d);
};

/** Eyes shut for a moment every few seconds. */
export const blinkAt = (t: number) => {
  const k = t % 4.3;
  return k > 4.1 ? Math.abs(k - 4.2) * 10 : 1;
};
