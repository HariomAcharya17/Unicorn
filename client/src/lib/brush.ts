export type Ctx = CanvasRenderingContext2D;
export interface Pt {
  x: number;
  y: number;
}
/** A brush stroke on a 100 by 100 board. */
export interface Stroke {
  color: string;
  size: number;
  points: Pt[];
}

export const line = (...n: number[]): Pt[] => {
  const points: Pt[] = [];
  for (let i = 0; i < n.length; i += 2) points.push({ x: n[i], y: n[i + 1] });
  return points;
};

function cupcake(): Stroke[] {
  const f = { wash: ["#efc9d2", "#f3dcc0", "#e6bccb"], frosting: ["#c25a7d", "#d58099", "#e2a0b2", "#ecbfca"], light: "#fbe6eb" };
  const s: Stroke[] = [
    { color: f.wash[0], size: 25, points: line(4, 34, 30, 14, 62, 20, 96, 30) },
    { color: f.wash[1], size: 27, points: line(98, 52, 66, 44, 30, 52, 2, 58) },
    { color: f.wash[2], size: 22, points: line(8, 78, 40, 84, 70, 76, 94, 82) },
    { color: "#8a5a45", size: 5, points: line(20, 95, 50, 97, 82, 95) },
  ];
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    s.push({ color: i % 2 ? "#a4643f" : "#7c4429", size: 7.5, points: line(27 + k * 46, 64, 29.5 + k * 41, 79, 32 + k * 36, 93) });
  }
  s.push({ color: "#c98a55", size: 7, points: line(24, 63, 38, 66, 50, 66.5, 62, 66, 76, 63) });
  const rows = [
    [21, 79, 57, 14],
    [27, 73, 46, 13],
    [33, 67, 36, 12],
    [40, 60, 27, 10],
  ];
  rows.forEach(([a, b, y, size], i) => {
    s.push({ color: f.frosting[i], size, points: line(a, y + 1, a + (b - a) * 0.25, y + 4, (a + b) / 2, y + 3, a + (b - a) * 0.8, y, b, y - 3) });
    s.push({ color: f.light, size: 2.6, points: line(a + 3, y - 3, a + (b - a) * 0.3, y - 0.5, (a + b) / 2, y - 1.5) });
  });
  s.push({ color: f.frosting[3], size: 7, points: line(45, 21, 50, 18, 54, 19) });
  s.push({ color: "#c0203f", size: 8, points: line(47, 12, 50, 10, 53, 12, 51, 14.5, 48, 13.5) });
  s.push({ color: "#ffd7dc", size: 1.8, points: line(47.5, 10.5, 49, 9.2) });
  s.push({ color: "#4f7a4c", size: 1.5, points: line(51, 8, 54, 3, 60, 1.5) });
  const dabs = ["#ffd35e", "#ffffff", "#8fd0b5", "#ff8a5c", "#8aa2f0"];
  [[31, 54], [44, 59], [58, 55], [70, 52], [37, 43], [52, 46], [64, 41], [43, 33], [56, 33], [49, 25]].forEach(([x, y], i) => {
    s.push({ color: dabs[i % 5], size: 2.1, points: line(x, y, x + 2.4, y + (i % 2 ? 1.8 : -1.8)) });
  });
  return s;
}

export const ring = (x: number, y: number, rx: number, ry: number, from = 0, to = Math.PI * 2, n = 12): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return { x: x + Math.cos(a) * rx, y: y + Math.sin(a) * ry };
  });

/** A neural network. */
function network(): Stroke[] {
  const s: Stroke[] = [
    { color: "#d9d3ea", size: 26, points: line(2, 26, 30, 12, 64, 18, 97, 28) },
    { color: "#f0d9cf", size: 28, points: line(98, 50, 66, 42, 34, 54, 3, 50) },
    { color: "#cfe0dc", size: 25, points: line(4, 78, 36, 86, 68, 76, 97, 80) },
  ];
  const layers = [3, 4, 5, 4, 2].map((count, l) => Array.from({ length: count }, (_, i) => ({ x: 11 + l * 19.5, y: 50 + (i - (count - 1) / 2) * 18 })));
  const inks = ["#8b86b4", "#b98a94", "#7fa29b"];
  layers.slice(1).forEach((layer, l) =>
    layers[l].forEach((a, i) =>
      layer.forEach((b, k) => {
        if (Math.abs(a.y - b.y) < 20) s.push({ color: inks[(i + k + l) % 3], size: 1.7, points: [a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 1.2 }, b] });
      }),
    ),
  );
  const paints = ["#3f4a8f", "#8f2f55", "#c98a3c", "#2f6f5e", "#8f2f55"];
  layers.forEach((layer, l) =>
    layer.forEach((n) => {
      s.push({ color: paints[l], size: 6, points: ring(n.x, n.y, 2.4, 2.4, 0, 7) });
      s.push({ color: "#fff3ea", size: 1.3, points: line(n.x - 2.2, n.y - 2.4, n.x + 0.2, n.y - 3.4) });
    }),
  );
  return s;
}

/** An eye: machines that see. */
function eye(): Stroke[] {
  const s: Stroke[] = [
    { color: "#cfdbe6", size: 27, points: line(2, 24, 34, 12, 68, 16, 98, 26) },
    { color: "#f1dccb", size: 28, points: line(97, 76, 64, 88, 34, 84, 3, 76) },
    { color: "#fbf4ee", size: 19, points: line(14, 51, 34, 41, 50, 39, 66, 41, 86, 51) },
    { color: "#f6ece6", size: 17, points: line(16, 53, 34, 62, 50, 64, 66, 62, 84, 53) },
    { color: "#2f5d73", size: 9, points: ring(50, 51, 14, 14) },
    { color: "#4d8a94", size: 6, points: ring(50, 51, 9, 9) },
  ];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    s.push({ color: i % 2 ? "#c9a25a" : "#7fb3b0", size: 1.5, points: line(50 + Math.cos(a) * 8, 51 + Math.sin(a) * 8, 50 + Math.cos(a) * 15.5, 51 + Math.sin(a) * 15.5) });
  }
  s.push({ color: "#1c1420", size: 9, points: ring(50, 51, 3.4, 3.4, 0, 8) });
  s.push({ color: "#ffffff", size: 4.2, points: line(43, 44, 46, 42.5) });
  s.push({ color: "#3a2228", size: 4.6, points: line(8, 54, 24, 39, 50, 30.5, 76, 39, 93, 54) });
  s.push({ color: "#7a5058", size: 2.4, points: line(12, 56, 30, 68, 50, 72, 70, 68, 89, 56) });
  s.push({ color: "#5b3a40", size: 4.6, points: line(12, 27, 32, 17, 54, 15, 84, 24) });
  for (let i = 0; i < 9; i++) {
    const k = i / 8 - 0.5;
    const y = 31 + k * k * 48;
    s.push({ color: "#3a2228", size: 1.8, points: line(50 + k * 74, y, 50 + k * 80, y - 4, 50 + k * 90, y - 7.5) });
  }
  return s;
}

export const PICTURES = {
  network: { draw: network, label: "A neural network" },
  eye: { draw: eye, label: "An eye" },
  cupcake: { draw: cupcake, label: "A cupcake" },
};
export type Picture = keyof typeof PICTURES;

/** Smooth points along a stroke, close enough together to look like one pull of the brush. */
export function trace(points: Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const n = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const at = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      out.push({ x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function shade(hex: string, by: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + by)));
  return `rgb(${c(n >> 16)} ${c((n >> 8) & 255)} ${c(n & 255)})`;
}

/** Many hairs side by side, each with its own tone and amount of paint. */
export function makeBrush(color: string, width: number) {
  const count = Math.max(5, Math.min(34, Math.round(width / 2)));
  const hairs = Array.from({ length: count }, (_, i) => ({
    side: (i / (count - 1) - 0.5) * width * 0.94 + (Math.random() - 0.5) * 2,
    color: shade(color, (Math.random() - 0.5) * 42),
    alpha: 0.5 + Math.random() * 0.45,
    width: (width / count) * (1.1 + Math.random() * 1.1),
    lag: Math.random() * width * 0.1,
  }));
  return (c: Ctx, a: Pt, b: Pt) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    if (d < 0.2) return;
    const ux = (b.x - a.x) / d;
    const uy = (b.y - a.y) / d;
    for (const h of hairs) {
      const x = -uy * h.side - ux * h.lag;
      const y = ux * h.side - uy * h.lag;
      c.globalAlpha = h.alpha;
      c.strokeStyle = h.color;
      c.lineWidth = h.width;
      c.beginPath();
      c.moveTo(a.x + x - ux, a.y + y - uy);
      c.lineTo(b.x + x, b.y + y);
      c.stroke();
    }
  };
}

/** Paints a whole list of strokes at once, on a board stretched over `width` by `height`. */
export function paintStrokes(c: Ctx, strokes: Stroke[], width: number, height: number) {
  c.save();
  c.lineCap = "round";
  for (const s of strokes) {
    const pull = makeBrush(s.color, (s.size / 100) * Math.min(width, height));
    const points = trace(s.points.map((p) => ({ x: (p.x / 100) * width, y: (p.y / 100) * height })), 5);
    for (let i = 1; i < points.length; i++) pull(c, points[i - 1], points[i]);
  }
  c.restore();
}
