import { at, blinkAt, box, clamp, down, fill, joint, line, oval, path, reach, seg, text } from "./kit";
import type { Ctx, Pt } from "./kit";

export type Outfit = "formal" | "home";

const SKIN = "#dba680";
const SKIN_DARK = "#b47a56";
const NAVY = "#2b3866";
const NAVY_DARK = "#1c2547";
const HAIR = "#1b1314";
const CLOTHES = {
  formal: { sleeve: NAVY, shade: NAVY_DARK, cuff: "#fffaf6" },
  home: { sleeve: "#c9698c", shade: "#a94e71", cuff: "#e8a3ba" },
};

const LAPEL = "M287 366c-20 12-34 26-42 44l16 54-18 14 40 150h10c-2-90-4-178-6-262z";

const mirrored = (c: Ctx, draw: () => void) => {
  draw();
  c.save();
  c.translate(640, 0);
  c.scale(-1, 1);
  draw();
  c.restore();
};

export interface Face {
  /** Where the eyes point, -1 to 1. */
  lookX?: number;
  lookY?: number;
  /** 0 shut, 1 open. */
  eyes?: number;
  /** 0 smiling, up to 1 mid-word. */
  talk?: number;
  /** Big smile with teeth. */
  grin?: boolean;
  /** Lips closed, for quiet moments. */
  calm?: boolean;
  tilt?: number;
}

/** Head seen from the front, in a 640 by 640 space. Drawn after a photo of Charmi. */
export function headFront(c: Ctx, f: Face) {
  const { lookX = 0, lookY = 0, eyes = 1, talk = 0, tilt = 0 } = f;
  c.save();
  c.translate(320, 340);
  c.rotate(tilt);
  c.translate(-320, -340);
  c.lineCap = c.lineJoin = "round";

  // Ears with small gold flowers, in front of the hair that falls behind them.
  mirrored(c, () => {
    fill(c, "#c98f69", "M238 200c-14-10-25 0-23 20 2 24 11 46 25 48z");
    line(c, "#a66c49", 3, "M233 209c-8-3-11 6-9 16 1 9 5 16 9 22");
    for (let k = 0; k < 5; k++) oval(c, "#e6b94f", 231 + Math.cos(k * 1.257) * 4, 266 + Math.sin(k * 1.257) * 4, 3.2);
    oval(c, "#fff0b8", 231, 266, 2.4);
  });

  const face = "M234 196c0-58 34-92 86-92s86 34 86 92c0 28 1 54-5 76-8 31-40 61-81 61s-73-30-81-61c-6-22-5-48-5-76z";
  fill(c, down(c, 112, 333, "#e9ba96", "#dfa983", "#cd936c"), face);
  c.save();
  c.clip(path(face));
  const soft = (color: string, x: number, y: number, rx: number, ry: number) => {
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgb(${color})`);
    g.addColorStop(1, `rgb(${color.split("/")[0]}/ 0)`);
    oval(c, g, 0, 0, rx);
    c.restore();
  };
  soft("255 226 196 / 0.3", 316, 152, 62, 34);
  soft("255 214 184 / 0.42", 272, 248, 30, 22);
  soft("255 214 184 / 0.42", 368, 248, 30, 22);
  soft("214 96 84 / 0.24", 262, 262, 32, 22);
  soft("214 96 84 / 0.24", 378, 262, 32, 22);
  soft("132 74 46 / 0.26", 232, 296, 26, 62);
  soft("132 74 46 / 0.26", 408, 296, 26, 62);
  soft("255 220 190 / 0.22", 320, 316, 22, 10);
  soft("90 48 30 / 0.34", 320, 104, 92, 24);
  c.restore();

  c.save();
  c.translate(lookX * 5, lookY * 4);
  // Soft, nearly straight brows.
  mirrored(c, () => {
    fill(c, "#40291f", "M255 189c11-11 30-14 46-7 2 2 1 6-2 6-15-3-29-2-42 5-3 0-4-2-2-4z");
  });
  for (const x of [281, 359]) {
    const side = x < 320 ? -1 : 1;
    if (eyes < 0.25) {
      c.save();
      c.translate(x, 219);
      line(c, "#20120f", 4, "M-19 0q19 11 38 0");
      line(c, "#a66c49", 2, "M-16-10q16-7 32 0");
      c.restore();
      continue;
    }
    c.save();
    c.translate(x, 217);
    c.scale(side * 1.08, eyes * 1.1);
    const lid = "M-20 4C-13-12 10-16 21-1 13 12-11 14-20 4z";
    fill(c, "#fffaf6", lid);
    c.save();
    c.clip(path(lid));
    const ix = lookX * 6 * side;
    const iy = lookY * 4 - 1;
    oval(c, "#2c1812", ix, iy, 11.5, 12);
    oval(c, "#5a3423", ix, iy + 3.5, 7.5, 6);
    oval(c, "#0f0807", ix, iy, 5.6);
    oval(c, "#fff", ix + 3.6 * side, iy - 5, 3.3);
    oval(c, "rgb(255 255 255 / 0.6)", ix - 4 * side, iy + 4, 1.6);
    line(c, "rgb(60 30 24 / 0.35)", 5, "M-20 0C-13-14 10-18 21-3");
    c.restore();
    line(c, "#1c100e", 4.4, "M-20 3C-13-13 10-17 22-2");
    line(c, "#1c100e", 2.6, "M21-2l6-4");
    line(c, "rgb(140 86 60 / 0.65)", 2, "M-15-13C-7-20 9-21 19-12");
    line(c, "rgb(120 70 52 / 0.45)", 1.8, "M-16 9q16 8 33-5");
    c.restore();
  }
  // Nose.
  soft("255 228 202 / 0.6", 319, 232, 8, 26);
  line(c, "rgb(150 92 62 / 0.4)", 3, "M309 226c-1 10-4 16-8 22");
  line(c, "#a5694a", 2.8, "M302 250c-3 5 2 9 7 7M338 250c3 5-2 9-7 7M313 259q7 4 14 0");

  if (talk > 0.12) {
    fill(c, "#b9525e", `M296 281c9-5 17-7 24-4 7-3 15-1 24 4-5 ${13 + talk * 12}-15 ${17 + talk * 13}-24 ${17 + talk * 13}s-19-4-24-${17 + talk * 13}z`);
    fill(c, "#5e1c22", `M301 283c13-3 25-3 38 0-4 ${8 + talk * 11}-11 ${11 + talk * 11}-19 ${11 + talk * 11}s-15-3-19-${11 + talk * 11}z`);
    fill(c, "#fffdf9", "M304 283c11-2 21-2 32 0-3 5-29 5-32 0z");
  } else if (f.calm && !f.grin) {
    fill(c, "#bd5a64", "M294 281c10-2 18-6 26-3 8-3 16 1 26 3-7 11-15 15-26 15s-19-4-26-15z");
    line(c, "#8d3c46", 2.4, "M294 281q26 8 52 0");
  } else {
    // Her open smile.
    const wide = f.grin ? 1.1 : 1;
    c.save();
    c.translate(320, 280);
    c.scale(wide, wide);
    fill(c, "#bd5a64", "M-36-5c13-1 25-6 36-3 11-3 23 2 36 3-5 20-19 29-36 29S-31 15-36-5z");
    fill(c, "#6a2026", "M-31-3c20 3 42 3 62 0-6 13-17 18-31 18S-25 10-31-3z");
    fill(c, "#fffdf9", "M-29-2.500c19 3 39 3 58 0-5 9-16 12-29 12s-24-3-29-12z");
    line(c, "rgb(170 140 130 / 0.25)", 1.2, "M-9 0v7M0 0v8M9 0v7");
    line(c, "rgb(255 214 210 / 0.6)", 3, "M-10 18q10 3 20 0");
    line(c, "#9c5b42", 2.6, "M-39-8q-1 4 3 4M39-8q1 4-3 4");
    line(c, "rgb(150 88 60 / 0.16)", 2.4, "M-43-20q-6 8-5 15M43-20q6 8 5 15");
    c.restore();
  }

  // Large rounded glasses, slate and slightly see-through, darker along the top.
  const lens = "M247 196c14-5 42-6 56-1 7 3 9 9 8 20-2 24-12 37-32 37-22 0-34-13-37-34-1-12-1-19 5-22z";
  mirrored(c, () => {
    fill(c, "rgb(196 212 240 / 0.15)", lens);
    line(c, "#566176", 4.2, lens);
    line(c, "#272b35", 5, "M244 199c12-7 44-9 59-3 5 2 8 6 8 12");
    line(c, "#272b35", 5.5, "M243 201l-13-5");
    line(c, "rgb(255 255 255 / 0.5)", 3, "M254 210l9-8M253 220l16-15");
  });
  line(c, "#272b35", 6, "M310 209q10-7 20 0");
  c.restore();

  // Hair combed back from the forehead, full at the crown, with a soft parting.
  const crown = "M224 226C206 130 240 62 304 62c6 0 11 3 14 7 4-6 11-10 20-10 66 0 96 72 78 167-3 3-7 2-8-2-3-30-10-54-24-72-15-20-38-32-62-34-32 4-56 20-70 44-10 16-16 36-19 62-1 4-6 5-9 2z";
  fill(c, down(c, 60, 230, "#2a2024", "#17100f"), crown);
  c.save();
  c.clip(path(crown));
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    c.globalAlpha = 0.2 + (i % 3) * 0.12;
    line(c, i % 3 ? "#6b5550" : "#8d7770", 1.8 + (i % 2), `M${318 - k * 6} ${72 + k * 40}C${290 - k * 6} ${66 + k * 30} ${248 - k * 4} ${88 + k * 34} ${222 + k * 12} ${214 + k * 6}`);
    line(c, i % 3 ? "#6b5550" : "#8d7770", 1.8 + (i % 2), `M${320 + k * 6} ${72 + k * 40}C${352 + k * 4} ${64 + k * 30} ${394 + k * 2} ${88 + k * 34} ${418 - k * 12} ${214 + k * 6}`);
  }
  c.restore();
  line(c, "#0d0808", 3, "M318 70c-1 14 0 28 3 44");
  line(c, "rgb(35 22 22 / 0.7)", 2, "M236 214c-4 12-5 26-3 40M404 214c5 12 6 26 4 38");
  c.restore();
}

/** Long hair that comes forward over one shoulder and falls behind the other. */
function hairOver(c: Ctx, t: number) {
  const sway = Math.sin(t * 1.1) * 3;
  c.save();
  c.lineCap = "round";
  fill(c, HAIR, `M214 214c-10 40-16 82-32 130-22 58-34 112-18 ${176 + sway} 26 24 62 26 96 6 12-46 14-92 8-140-6-44-22-70-28-104-6-24-10-44-14-62z`);
  fill(c, HAIR, `M426 214c12 40 16 76 34 116 14 34 30 58 36 96-20 4-40-4-54-20-22-32-26-70-24-108 2-34 6-60 8-84z`);
  for (let i = 0; i < 8; i++) {
    c.globalAlpha = 0.22 + (i % 3) * 0.14;
    line(c, i % 2 ? "#5d4844" : "#80695f", 1.6 + (i % 3) * 0.7, `M${220 - i} ${246 + i * 6}C${206 + i * 5} ${330 + i * 4} ${168 + i * 13} ${400} ${178 + i * 10 + sway * 0.6} ${524 - (i % 3) * 14}`);
    if (i < 4) line(c, "#6b5550", 1.6, `M${420 + i} ${250 + i * 8}C${424 + i * 5} ${320} ${440 + i * 6} ${360} ${456 + i * 7} ${408 - i * 4}`);
  }
  c.restore();
}

const SHOULDERS = { left: { x: 214, y: 428 }, right: { x: 426, y: 428 } };
const UPPER = 150;
const FORE = 150;

function hand(c: Ctx, p: Pt, from: Pt) {
  const a = Math.atan2(p.y - from.y, p.x - from.x);
  at(c, p.x, p.y, 1, () => {
    oval(c, SKIN, 14, 0, 27, 22);
    seg(c, SKIN, 15, { x: 10, y: -12 }, { x: 28, y: -27 });
    line(c, SKIN_DARK, 2.5, "M30-6l10 0M30 5l10 0");
  }, a);
}

function armFront(c: Ctx, side: "left" | "right", target: Pt, outfit: Outfit, bend?: number) {
  const o = CLOTHES[outfit];
  const s = SHOULDERS[side];
  const h = reach(s, target, UPPER + FORE - 2);
  const e = joint(s, h, UPPER, FORE, bend ?? (side === "left" ? 1 : -1));
  const wrist = { x: h.x + (e.x - h.x) * 0.16, y: h.y + (e.y - h.y) * 0.16 };
  hand(c, h, e);
  seg(c, o.cuff, 47, wrist, { x: wrist.x + (e.x - h.x) * 0.06, y: wrist.y + (e.y - h.y) * 0.06 });
  const cuffed = { x: h.x + (e.x - h.x) * 0.3, y: h.y + (e.y - h.y) * 0.3 };
  seg(c, o.shade, 73, s, e, cuffed);
  seg(c, o.sleeve, 66, s, e, cuffed);
}

export interface FrontPose extends Face {
  outfit: Outfit;
  left: Pt;
  right: Pt;
  leftBend?: number;
  rightBend?: number;
  legs?: boolean;
  /** Feet step in place when this moves. */
  step?: number;
  lanyard?: boolean;
}

/** Whole figure from the front. (320, 1190) is the floor between her feet. */
export function girlFront(c: Ctx, p: FrontPose, t: number) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  const breath = Math.sin(t * 1.9) * 2;
  c.translate(320, 0);
  c.scale(1.1, 1);
  c.translate(-320, 0);

  if (p.legs) {
    const lift = (p.step ?? 0) * 12;
    for (const side of [0, 1]) {
      c.save();
      c.translate(0, side ? Math.min(0, lift) : Math.min(0, -lift));
      const x = side ? 372 : 268;
      box(c, "#0d0b0d", x - 41, 1148, 82, 40, [30, 30, 14, 14]);
      box(c, "#3a3438", x - 22, 1156, 44, 9, 4);
      c.restore();
    }
    fill(c, p.outfit === "formal" ? "#1b191d" : "#6d5a9c", "M204 640h232c8 60 8 120 0 190-6 100-14 220-20 326h-86l-10-380-10 380h-86c-6-106-14-226-20-326-8-70-8-130 0-190z");
    line(c, p.outfit === "formal" ? "#322e36" : "#8a77b8", 4, "M262 780q-2 180 2 360M378 780q2 180-2 360");
  }

  c.translate(0, breath);
  fill(c, HAIR, "M320 80c-76-2-106 54-104 132 1 64-24 110-36 164-8 40-6 70 6 92h268c14-22 14-54 4-90-14-54-36-102-34-166 2-78-28-134-104-132z");

  if (p.outfit === "formal") {
    fill(c, down(c, 372, 640, "#ffffff", "#e9e7ee"), "M262 372h116l24 100 8 178H230l8-178z");
    line(c, "rgb(150 150 175 / 0.35)", 3, "M292 470q-6 90-14 164M352 480q4 80 12 156");
    box(c, "#0d0b0d", 224, 640, 192, 20, 5);
    box(c, "#c9a24e", 306, 638, 28, 24, 5);
  } else {
    fill(c, CLOTHES.home.sleeve, "M286 358c-40 14-86 30-98 74-6 50 4 120 6 230 40 16 212 16 252 0 2-110 12-180 6-230-12-44-58-60-98-74z");
    fill(c, "#fff1f4", "M320 590c-34-26-44-42-36-58 8-14 28-12 36 4 8-16 28-18 36-4 8 16-2 32-36 58z");
  }
  // Neck and the open neckline.
  fill(c, down(c, 300, 420, "#b97e59", "#d39b75", "#dba680"), "M280 286v66c0 12-8 18-22 24 10 34 34 48 62 48s52-14 62-48c-14-6-22-12-22-24v-66z");
  line(c, "rgb(150 92 62 / 0.35)", 3, "M296 384q12 10 20 8M344 384q-12 10-20 8");

  if (p.outfit === "formal") {
    mirrored(c, () => {
      fill(c, NAVY, "M288 360c-40 16-88 30-98 70-10 56 6 100 4 160-2 50-12 90-14 130 34 14 70 14 98 6 10-120 14-240 10-366z");
      fill(c, "#3b4a7a", LAPEL);
      line(c, NAVY_DARK, 3, "M245 410l16 54-18 14M206 610h44");
    });
    if (p.lanyard) {
      // White conference lanyard with blue print.
      line(c, "#dfe3ee", 15, "M271 372l45 132M369 372l-45 132");
      line(c, "#ffffff", 12, "M271 372l45 132M369 372l-45 132");
      for (const side of [-1, 1])
        for (let k = 0; k < 3; k++)
          at(c, 320 + side * (43 - k * 13), 388 + k * 38, 1, () => text(c, "CICON", 0, 0, 9, "#1f7fc2", "center", 700), side * -1.24);
      box(c, "#fff", 296, 506, 48, 62, 6);
      box(c, "#2b6cb0", 296, 506, 48, 15, [6, 6, 0, 0]);
      oval(c, "#e8d5cb", 320, 538, 9);
    }
  } else {
    line(c, CLOTHES.home.shade, 7, "M280 372c14 38 66 38 80 0");
  }

  c.save();
  c.translate(320, 0);
  c.scale(1 / 1.05, 1);
  c.translate(-320, 0);
  headFront(c, { ...p, eyes: p.eyes ?? blinkAt(t) });
  c.restore();
  hairOver(c, t);
  armFront(c, "left", p.left, p.outfit, p.leftBend);
  armFront(c, "right", p.right, p.outfit, p.rightBend);
  c.restore();
}

/** Loose hair seen from the side. `wind` 0 hangs, 1 streams back. */
function hairFlow(c: Ctx, t: number, wind: number) {
  const reachBack = 60 + wind * 215;
  const drop = 235 - wind * 165;
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const sway = Math.sin(t * (3.2 + wind * 4) - k * 2.2) * (6 + wind * 24);
    const sway2 = Math.sin(t * (3.8 + wind * 4.5) - k * 2.2 - 1.3) * (6 + wind * 34);
    const y0 = -20 + k * 74;
    const x1 = -70 - reachBack * (0.5 - k * 0.06);
    const x2 = -70 - reachBack * (1.05 - k * 0.32) + (1 - wind) * k * 60;
    const y2 = y0 + drop * (0.72 + k * 0.2) + sway2;
    c.fillStyle = i % 3 === 1 ? "#38221f" : HAIR;
    c.beginPath();
    c.moveTo(-34, y0 - 24);
    c.bezierCurveTo(-100, y0 - 20, x1, y0 + drop * 0.2 + sway - 18, x2, y2);
    c.bezierCurveTo(x1 + 24, y0 + drop * 0.45 + sway + 26, -74, y0 + 64, -26, y0 + 40);
    c.closePath();
    c.fill();
  }
}

export interface SideFace {
  helmet?: boolean;
  wind?: number;
  eyes?: number;
}

/** Head from the side, looking right. (0, 0) is the middle of the head. */
export function headSide(c: Ctx, t: number, { helmet, wind = 0, eyes = 1 }: SideFace) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  hairFlow(c, t, wind);
  box(c, "#c48b65", -34, 56, 48, 70, 14);
  fill(c, down(c, -90, 98, "#e6b592", "#cd936c"), "M-30-84C30-98 66-62 69-22c1 14 2 18 6 24 5 7 11 13 11 19 0 7-8 9-12 11 2 7 3 11 1 16 1 6-1 10-3 14 1 20-12 36-38 36C0 98-34 78-48 36z");
  c.globalAlpha *= 0.22;
  oval(c, "#e8604f", 34, 46, 17, 13);
  c.globalAlpha /= 0.22;
  if (eyes < 0.25) line(c, "#1c0f0e", 4, "M40 12q10 7 20 0");
  else {
    oval(c, "#fffdfb", 51, 7, 12, 14 * eyes);
    oval(c, "#2c1812", 55, 7, 8.5, 11 * eyes);
    oval(c, "#130a08", 56, 7, 4.5, 6 * eyes);
    oval(c, "#fff", 58, 2, 3);
    line(c, "#1c0f0e", 4.5, "M37 0q12-15 27-5l6-5");
  }
  line(c, "#3a211d", 5, "M36-20q14-11 29-4");
  fill(c, "#d6586c", "M72 50c4 2 3 6 1 8 1 4-2 9-7 9-9 0-16-5-20-14 9 1 19 1 26-3z");
  fill(c, "#fffdf9", "M71 55c-7 3-14 3-20 0 4 6 14 8 20 4z");
  c.strokeStyle = "#343a48";
  c.lineWidth = 4;
  c.fillStyle = "rgb(255 255 255 / 0.18)";
  c.beginPath();
  c.roundRect(33, -14, 40, 48, 19);
  c.fill();
  c.stroke();
  line(c, "#343a48", 4, "M33 4L-24 0");

  if (helmet) {
    fill(c, down(c, -130, 70, "#fff7f4", "#f0c9d3"), "M78-34C74-122-36-146-92-86c-34 40-28 118 0 154 20 8 44 8 62 0C-24 34-2 0 34-24z");
    c.save();
    c.clip(path("M78-34C74-122-36-146-92-86c-34 40-28 118 0 154 20 8 44 8 62 0C-24 34-2 0 34-24z"));
    line(c, "#d64c7f", 13, "M80-62C40-104-40-110-112-40");
    c.restore();
    line(c, "#7a5a58", 6, "M-34 62C-16 92 14 104 40 98");
    fill(c, "rgb(150 205 235 / 0.34)", "M76-40c22 14 34 44 30 78-24 12-54 10-74-4C28 6 40-22 76-40z");
    line(c, "rgb(255 255 255 / 0.7)", 4, "M88-18q10 20 8 42");
    oval(c, "#7a5a58", 30, -24, 7);
  } else {
    // Combed back over the ear.
    fill(c, HAIR, "M44-80C24-120-30-124-70-86-112-50-108 20-98 84c22 20 50 16 64-6 4-16 0-34-6-50 2-34 30-62 84-108z");
    c.globalAlpha *= 0.4;
    line(c, "#80695f", 3, "M36-86C-4-104-54-76-76-10M32-78C-10-86-46-54-64 6M28-70C-10-66-34-36-50 14");
    c.globalAlpha /= 0.4;
    oval(c, "#c98f69", -20, 22, 11, 17);
    line(c, "#a66c49", 2.5, "M-15 12q-10 4-4 18");
    oval(c, "#e6b94f", -20, 42, 5);
  }
  c.restore();
}

function loafer(c: Ctx, p: Pt, turn: number) {
  at(c, p.x, p.y, 1, () => {
    fill(c, "#0d0b0d", "M-11-12h20c4 5 16 6 24 10 4 3 4 8 1 10H-11z");
    line(c, "#4a4448", 2, "M9-7l9 5");
  }, turn);
}

/** Walks to the right. (0, 0) is the floor under her. `phase` drives the legs. */
export function girlWalk(c: Ctx, t: number, phase: number, outfit: Outfit, extra?: (near: Pt) => void) {
  const o = CLOTHES[outfit];
  const leg = outfit === "formal" ? "#1b191d" : "#6d5a9c";
  const legFar = outfit === "formal" ? "#0f0e11" : "#594987";
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.translate(0, -Math.abs(Math.sin(phase)) * 5);
  const hip = { x: -2, y: -186 };
  const shoulder = { x: 0, y: -285 };
  const limb = (ph: number, color: string) => {
    const s = Math.sin(ph);
    const lift = phase ? Math.max(0, Math.cos(ph)) : 0;
    const foot = { x: hip.x + s * 50 + (phase ? 0 : 5), y: -9 - lift * 22 };
    const knee = joint(hip, foot, 92, 92, -1);
    loafer(c, foot, phase ? clamp(-s * 0.25 + lift * 0.35, -0.4, 0.5) : 0);
    seg(c, color, 50, hip, knee);
    seg(c, color, 38, knee, { x: foot.x, y: foot.y - 14 });
  };
  const arm = (ph: number, color: string) => {
    const s = Math.sin(ph);
    const h = { x: shoulder.x + s * 44 + 12, y: shoulder.y + 98 - Math.abs(s) * 8 };
    const e = joint(shoulder, h, 53, 53, 1);
    oval(c, SKIN, h.x, h.y + 3, 10, 11);
    seg(c, color, 25, shoulder, e, { x: h.x + (e.x - h.x) * 0.22, y: h.y + (e.y - h.y) * 0.22 });
    return h;
  };
  arm(phase, o.shade);
  limb(phase + Math.PI, legFar);
  limb(phase, leg);
  fill(c, outfit === "formal" ? "#fffaf6" : o.sleeve, "M-26-304c20-10 44-8 52 8 12 32 14 78 8 120h-68c-8-50-6-100 8-128z");
  if (outfit === "formal") {
    fill(c, NAVY, "M-26-306c12-6 26-8 36-4 0 50-2 100 2 152-20 6-44 6-58 2-2-42 0-122 20-150z");
    line(c, NAVY_DARK, 2, "M8-308c0 50-2 98 2 146");
  }
  at(c, 6, -354, 0.36, () => headSide(c, t, { wind: 0.12, eyes: blinkAt(t) }));
  const near = arm(phase + Math.PI, o.sleeve);
  extra?.(near);
  c.restore();
}

/** Sits on the scooter from props.ts and shares its coordinates. */
export function girlRide(c: Ctx, t: number, wind: number, footDown: number) {
  const bob = Math.sin(t * 7) * wind * 1.4;
  const hip = { x: -78, y: -218 };
  const shoulder = { x: -46, y: -318 + bob };
  const grip = { x: 72, y: -286 };
  c.save();
  c.lineCap = c.lineJoin = "round";

  const leg = (foot: Pt, color: string) => {
    const knee = joint(hip, foot, 104, 112, -1);
    loafer(c, foot, 0);
    seg(c, color, 52, hip, knee);
    seg(c, color, 40, knee, { x: foot.x, y: foot.y - 14 });
  };
  const arm = (color: string) => {
    const e = joint(shoulder, grip, 66, 66, 1);
    oval(c, SKIN, grip.x, grip.y, 11, 10);
    seg(c, color, 27, shoulder, e, { x: grip.x + (e.x - grip.x) * 0.2, y: grip.y + (e.y - grip.y) * 0.2 });
    return e;
  };
  arm(NAVY_DARK);
  leg({ x: 34, y: -90 }, "#0f0e11");

  const flap = Math.sin(t * 9) * wind * 8;
  c.save();
  c.translate(shoulder.x + 46, shoulder.y + 318);
  fill(c, "#fffaf6", "M-66-338c18-8 40-4 48 10 10 40-2 90-18 126h-54c-10-50 0-110 24-136z");
  c.fillStyle = NAVY;
  c.beginPath();
  c.moveTo(-64, -340);
  c.bezierCurveTo(-46, -346, -34, -342, -28, -334);
  c.bezierCurveTo(-30, -290, -52, -240, -52, -196);
  c.bezierCurveTo(-80, -188, -112 - wind * 14, -188 + flap * 0.4, -126 - wind * 24, -196 + flap);
  c.bezierCurveTo(-112, -250, -98, -316, -64, -340);
  c.fill();
  c.restore();
  leg({ x: 34 - footDown * 40, y: -90 + footDown * 82 }, "#1b191d");
  at(c, shoulder.x + 16, shoulder.y - 70, 0.36, () => headSide(c, t, { helmet: true, wind, eyes: blinkAt(t) }));
  arm(NAVY);
  c.restore();
}
