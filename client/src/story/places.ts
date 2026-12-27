import { H, W, at, box, down, fill, glow, line, oval, rand, seg, text } from "./kit";
import type { Ctx } from "./kit";

/*
 * Rooms at college. Each is drawn once and kept, so they can afford grain, shadows and soft light.
 */

/** Fine grain along the boards, clipped to a box. */
function wood(c: Ctx, x: number, y: number, w: number, h: number, dark: string, seed = 0) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.globalAlpha = 0.16;
  for (let i = 0; i < h / 3; i++) {
    const yy = y + i * 3 + rand(i + seed) * 3;
    line(c, dark, 0.6 + rand(i + seed + 40), `M${x} ${yy}C${x + w * 0.3} ${yy + rand(i + seed) * 7 - 3} ${x + w * 0.6} ${yy - rand(i + seed + 9) * 7 + 3} ${x + w} ${yy + 1}`);
  }
  c.restore();
}

/** Floorboards running towards the viewer, with a soft shine. */
function boards(c: Ctx, y: number, light: string, dark: string) {
  box(c, down(c, y, H, light, dark), 0, y, W, H - y);
  for (let i = -14; i < 30; i++) seg(c, "rgb(30 14 8 / 0.28)", 1.6, { x: 800 + (i - 8) * 74, y }, { x: 800 + (i - 8) * 210, y: H });
  for (let r = 0; r < 5; r++) {
    const yy = y + ((H - y) * (r * r + r)) / 30;
    for (let i = r % 2; i < 30; i += 3) seg(c, "rgb(30 14 8 / 0.22)", 1.4, { x: i * 60 - 40, y: yy }, { x: i * 60 + 20 + r * 14, y: yy });
  }
}

function shade(c: Ctx, strength: number) {
  const g = c.createRadialGradient(W / 2, 300, 300, W / 2, 300, 980);
  g.addColorStop(0, "rgb(20 10 20 / 0)");
  g.addColorStop(1, `rgb(20 10 20 / ${strength})`);
  box(c, g, 0, 0, W, H);
}

function sunbeams(c: Ctx, from: number, to: number, alpha: number) {
  for (const [a, b] of [[0, 90], [120, 210]]) {
    const g = c.createLinearGradient(from, 60, to, 560);
    g.addColorStop(0, `rgb(255 236 190 / ${alpha})`);
    g.addColorStop(1, "rgb(255 236 190 / 0)");
    fill(c, g, `M${from + a} 70H${from + b}L${to + b * 1.7} 600H${to + a * 1.7}z`);
  }
}

/** Tall window with trees outside. */
function tallWindow(c: Ctx, x: number, y: number, w: number, h: number) {
  box(c, "#e9dfd2", x - 14, y - 14, w + 28, h + 28, 4);
  box(c, "rgb(60 40 30 / 0.3)", x - 4, y - 4, w + 8, h + 8);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  box(c, down(c, y, y + h, "#a9d2e8", "#e6f1ea", "#dfe9cf"), x, y, w, h);
  for (let i = 0; i < 26; i++) oval(c, ["#7fa877", "#97b987", "#5f9168", "#b2ca97"][i % 4], x + rand(i) * w, y + h * (0.52 + rand(i + 5) * 0.5), 24 + rand(i + 8) * 26, 20 + rand(i + 3) * 20);
  fill(c, "rgb(255 255 255 / 0.2)", `M${x + w * 0.2} ${y}h${w * 0.22}L${x + w * 0.2} ${y + h}h${-w * 0.22}z`);
  c.restore();
  for (let k = 1; k < 3; k++) box(c, "#f4ece1", x + (w / 3) * k - 3, y, 6, h);
  for (let k = 1; k < 4; k++) box(c, "#f4ece1", x, y + (h / 4) * k - 3, w, 5);
  box(c, "#d9ccbb", x - 22, y + h + 12, w + 44, 12, 2);
  box(c, "rgb(60 40 30 / 0.18)", x - 18, y + h + 24, w + 36, 6);
}

function bookcase(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  box(c, "rgb(40 20 10 / 0.3)", x + 10, y + 8, w, h);
  box(c, down(c, y, y + h, "#7a4a30", "#5f3723"), x, y, w, h, 3);
  wood(c, x, y, w, h, "#2f170c", seed);
  const rows = Math.round(h / 84);
  const row = (h - 14) / rows;
  const spines = ["#8b3a3f", "#2f4f6f", "#c79a4a", "#48695a", "#6b4a72", "#b76a4a", "#d9cdb8", "#374151", "#9a7f5c"];
  for (let r = 0; r < rows; r++) {
    const top = y + 10 + r * row;
    box(c, "#3a2015", x + 10, top, w - 20, row - 10);
    let bx = x + 14;
    let i = 0;
    while (bx < x + w - 26) {
      const n = seed * 13 + r * 31 + i++;
      const bw = 9 + rand(n) * 11;
      const bh = (row - 18) * (0.72 + rand(n + 4) * 0.26);
      if (rand(n + 9) < 0.07) {
        bx += 22;
        continue;
      }
      const color = spines[Math.floor(rand(n + 2) * spines.length)];
      box(c, color, bx, top + row - 10 - bh, bw, bh, 1.5);
      box(c, "rgb(255 255 255 / 0.16)", bx + 1, top + row - 10 - bh, 2, bh);
      box(c, "rgb(0 0 0 / 0.2)", bx + bw - 2, top + row - 10 - bh, 2, bh);
      if (rand(n + 6) > 0.4) box(c, "rgb(255 235 190 / 0.7)", bx + 2.5, top + row - 10 - bh * 0.78, bw - 5, 3);
      bx += bw + 1;
    }
    box(c, "rgb(0 0 0 / 0.28)", x + 10, top, w - 20, 9);
    box(c, "#8a5638", x + 6, top + row - 10, w - 12, 8);
  }
}

/** The college library in morning light. */
export function library(c: Ctx) {
  box(c, down(c, 0, 480, "#e9dcc8", "#d8c4aa"), 0, 0, W, 490);
  for (const x of [470, 960]) tallWindow(c, x, 40, 170, 330);
  bookcase(c, -30, 36, 230, 446, 1);
  bookcase(c, 210, 36, 210, 446, 2);
  bookcase(c, 686, 36, 226, 446, 3);
  bookcase(c, 1180, 36, 210, 446, 4);
  bookcase(c, 1400, 36, 230, 446, 5);
  boards(c, 482, "#a8734d", "#6f4429");
  box(c, "#5f3723", 0, 474, W, 10);
  // Pendant lamps.
  for (const x of [330, 1290]) {
    seg(c, "#2b2220", 3, { x, y: 0 }, { x, y: 74 });
    fill(c, down(c, 70, 108, "#3d5a4d", "#20362d"), `M${x - 42} 108c4-26 20-38 42-38s38 12 42 38z`);
    oval(c, "#fff2c8", x, 108, 36, 6);
    glow(c, x, 126, 170, "rgb(255 224 160)", 0.4);
  }
  sunbeams(c, 470, 700, 0.3);
  sunbeams(c, 960, 1180, 0.3);
  shade(c, 0.42);
}

/** A table seen from the front, with a shine and a shadow. */
export function table(c: Ctx, x: number, w: number, top = 466) {
  oval(c, "rgb(20 8 4 / 0.35)", x + w / 2, 628, w * 0.52, 14);
  for (const lx of [x + 26, x + w - 46]) box(c, down(c, top, 630, "#6d4029", "#4b2a1a"), lx, top + 20, 20, 630 - top - 20, 2);
  box(c, "#5a3421", x + 20, top + 20, w - 40, 20);
  box(c, down(c, top, top + 24, "#b57b51", "#8d5735"), x, top, w, 24, 4);
  wood(c, x, top, w, 24, "#3a1c0e", 7);
  box(c, "rgb(255 236 205 / 0.4)", x + 4, top, w - 8, 2.5, 1);
}

/** Conference hall: a stage, curtains, and light on the speaker. */
export function stageHall(c: Ctx, screen: { x: number; y: number; w: number; h: number }) {
  box(c, down(c, 0, 500, "#1c1a2c", "#2c2740"), 0, 0, W, 500);
  // Acoustic panels.
  for (let x = 0; x < W; x += 80) {
    box(c, x % 160 ? "#2d2941" : "#332e49", x + 2, 0, 76, 470);
    box(c, "rgb(255 255 255 / 0.05)", x + 2, 0, 2, 470);
  }
  for (const side of [0, 1]) {
    c.save();
    if (side) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }
    for (let i = 0; i < 9; i++) {
      const g = c.createLinearGradient(i * 30, 0, i * 30 + 30, 0);
      g.addColorStop(0, "#3d1424");
      g.addColorStop(0.5, "#8a2f4c");
      g.addColorStop(1, "#4a182c");
      fill(c, g, `M${i * 30} 0h31c4 160-4 320 2 492h-34c4-170-2-330 1-492z`);
    }
    c.restore();
  }
  box(c, down(c, 484, H, "#9a6440", "#5c3520"), 0, 484, W, H - 484);
  boards(c, 484, "#a06a45", "#4f2c1a");
  box(c, "#241a24", 0, 476, W, 9);
  const { x, y, w, h } = screen;
  glow(c, x + w / 2, y + h / 2, 470, "rgb(170 170 255)", 0.32);
  box(c, "#0d0b14", x - 12, y - 12, w + 24, h + 24, 5);
  // The screen's reflection on the boards.
  c.globalAlpha = 0.2;
  fill(c, down(c, 484, 610, "#d9d4ff", "rgb(217 212 255 / 0)"), `M${x} 486h${w}l40 124H${x - 40}z`);
  c.globalAlpha = 1;
  // Stage lights.
  box(c, "#0d0b14", 270, 8, 1060, 9, 3);
  for (const lx of [360, 1100, 1240]) {
    box(c, "#17141f", lx - 13, 14, 26, 30, 5);
    oval(c, "#fff3d2", lx, 44, 11, 4);
  }
  const beam = c.createLinearGradient(1110, 40, 1080, 580);
  beam.addColorStop(0, "rgb(255 238 200 / 0.42)");
  beam.addColorStop(1, "rgb(255 238 200 / 0.05)");
  fill(c, beam, "M1092 44h18l140 530H940z");
  oval(c, "rgb(255 236 196 / 0.24)", 1096, 566, 170, 26);
  shade(c, 0.5);
}

/** Lectern at the side of the stage. */
export function lectern(c: Ctx) {
  oval(c, "rgb(0 0 0 / 0.4)", 0, 4, 82, 10);
  fill(c, down(c, -170, 0, "#8a5638", "#54301e"), "M-54-164H54L44 0H-44z");
  fill(c, "#a8704a", "M-66-184H66L58-160H-58z");
  box(c, "#f7f4ff", -34, -128, 68, 58, 3);
  text(c, "IEEE", 0, -110, 17, "#1c5c96", "center", 700);
  text(c, "AIMV 2025", 0, -88, 11, "#3a3352", "center", 700);
  line(c, "#15121a", 3, "M24-184q4-30-10-44");
  oval(c, "#15121a", 13, -230, 6, 8, -0.4);
}

/** An empty exam hall, rows of desks behind hers. */
export function examHall(c: Ctx) {
  box(c, down(c, 0, 420, "#eadfce", "#dccbb4"), 0, 0, W, 430);
  for (const x of [70, 330, 1100, 1360]) tallWindow(c, x, 50, 170, 250);
  box(c, "#c9b79f", 0, 356, W, 8);
  boards(c, 420, "#b98a66", "#7a5136");
  box(c, "#8a6a50", 0, 412, W, 9);
  box(c, "#f8f3ea", 640, 70, 320, 150, 4);
  c.strokeStyle = "#8a6a50";
  c.lineWidth = 6;
  c.strokeRect(640, 70, 320, 150);
  text(c, "Unit test", 800, 118, 34, "#3a2a26", "center", 700);
  text(c, "Machine Learning, 60 minutes", 800, 158, 19, "#6d5a50", "center", 500);
  text(c, "Phones in bags, please", 800, 188, 16, "#96433f", "center", 500);
  // Three rows, each a little closer.
  [[424, 0.42, 150], [448, 0.6, 214], [482, 0.86, 306]].forEach(([y, s, gap], r) => {
    for (let i = -4; i <= 4; i++) {
      const x = 800 + i * gap;
      if (r === 2 && i === 0) continue;
      at(c, x, y, s, () => {
        oval(c, "rgb(40 20 10 / 0.25)", 0, 92, 110, 11);
        box(c, "#6b4a34", -34, -44, 68, 46, 5);
        for (const lx of [-84, 76]) box(c, "#4a4640", lx, 8, 7, 84);
        box(c, down(c, -4, 14, "#c79468", "#a06f48"), -96, -4, 192, 16, 3);
        box(c, "rgb(255 240 215 / 0.4)", -94, -4, 188, 2.5);
        if (rand(r * 9 + i + 20) > 0.45) fill(c, "#fffdf8", "M-30-7h50l6 5h-62z");
      });
    }
  });
  sunbeams(c, 330, 520, 0.32);
  sunbeams(c, 1100, 1240, 0.3);
  shade(c, 0.32);
}
