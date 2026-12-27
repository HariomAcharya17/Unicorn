import { girlFront, girlRide, girlWalk } from "./girl";
import { H, W, at, blinkAt, box, clamp, down, during, fill, glow, lerp, line, mix, oval, ramp, rand, seg, text } from "./kit";
import type { Ctx } from "./kit";
import { examHall, lectern, library, stageHall, table } from "./places";
import { bookStack, circuit, cupcake, lamp, laptopBack, mug, openBook, plant, router, scooter, vehicle } from "./props";
import type { Vehicle } from "./props";

export interface Tools {
  /** Draws a still backdrop once and reuses it. */
  still: (id: string, draw: (c: Ctx) => void) => void;
  /** The same, for a strip that repeats sideways and is shifted by `offset`. */
  strip: (id: string, offset: number, draw: (c: Ctx) => void) => void;
}

export interface Scene {
  id: string;
  caption: string;
  clock: string;
  seconds: number;
  /** The part of the board that narrow screens keep in view. */
  focus: number | ((t: number) => number);
  /** 0 to 1: how far the rest of the footer goes dark. */
  dark?: (t: number) => number;
  draw: (c: Ctx, t: number, tools: Tools) => void;
}

const SCALE = 0.36;
/** Puts the front figure in the scene with her feet, or the point `y` of her body, at (x, floor). */
const stand = (c: Ctx, x: number, floor: number, draw: () => void, y = 1190) =>
  at(c, x, floor, SCALE, () => {
    c.translate(-320, -y);
    draw();
  });
const talking = (t: number) => clamp(Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1)) * 1.2);

/* ---------- College ---------- */

function wallClock(c: Ctx, x: number, y: number, hours: number) {
  oval(c, "#5b3226", x, y, 34);
  oval(c, "#fffaf2", x, y, 28);
  c.lineCap = "round";
  const hand = (turns: number, length: number, width: number) => {
    const a = turns * Math.PI * 2 - Math.PI / 2;
    seg(c, "#3a1d15", width, { x, y }, { x: x + Math.cos(a) * length, y: y + Math.sin(a) * length });
  };
  hand(hours / 12, 14, 5);
  hand(hours % 1, 21, 3);
}

const SCREEN = { x: 520, y: 44, w: 500, h: 290 };

function slide(c: Ctx, t: number, index: number) {
  const { x, y, w, h } = SCREEN;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  box(c, down(c, y, y + h, "#fdfaff", "#f3eefb"), x, y, w, h);
  box(c, "#3b2a6b", x, y, w, 8);
  if (index === 0) {
    text(c, "TrafficEye", x + 40, y + 92, 52, "#2a1c4d", "left", 700);
    text(c, "Intelligent traffic optimisation", x + 42, y + 142, 22, "#5a4a80");
    text(c, "using deep learning", x + 42, y + 170, 22, "#5a4a80");
    text(c, "Charmi Padh and team  /  LDRP-ITR", x + 42, y + 236, 16, "#8a7ca8");
    at(c, x + 405, y + 240, 0.42, () => vehicle(c, "auto", 0, "", 0));
  } else if (index === 1) {
    text(c, "Detecting vehicles on Indian roads", x + 28, y + 40, 21, "#2a1c4d", "left", 700);
    box(c, "#c9c3d6", x + 28, y + 64, w - 56, 196, 8);
    box(c, "#8a859a", x + 28, y + 176, w - 56, 84, [0, 0, 8, 8]);
    ([["car", 0, "#d6586f"], ["auto", 1, ""], ["bike", 2, "#3f7fc4"]] as [Vehicle, number, string][]).forEach(([kind, i, color]) => {
      const vx = x + 96 + ((i * 140 + t * 26) % 400);
      at(c, vx, y + 236, 0.34, () => vehicle(c, kind, t * 4, color, 0));
      if (vx > x + 80 && vx < x + w - 100) {
        const g = ramp(Math.sin(t * 2 + i * 2), -0.9, -0.4);
        c.globalAlpha = g;
        c.strokeStyle = "#1fa971";
        c.lineWidth = 3;
        c.strokeRect(vx - 68, y + 150, 134, 92);
        box(c, "#1fa971", vx - 69, y + 132, 60, 19);
        text(c, kind, vx - 39, y + 142, 13, "#fff", "center", 700);
        c.globalAlpha = 1;
      }
    });
  } else if (index === 2) {
    text(c, "Accuracy on IITM-HeTra", x + 28, y + 40, 22, "#2a1c4d", "left", 700);
    ([["YOLOv5s", 71], ["YOLOv8", 68], ["Scaled-YOLOv4", 67], ["YOLOv7", 67]] as [string, number][]).forEach(([name, v], i) => {
      const k = ramp(t, 0.4 + i * 0.3, 1.6 + i * 0.3);
      text(c, name, x + 28, y + 90 + i * 46, 17, "#5a4a80");
      box(c, "#e3dcf2", x + 170, y + 78 + i * 46, 240, 24, 6);
      box(c, i ? "#a593d6" : "#d64c7f", x + 170, y + 78 + i * 46, 240 * (v / 100) * k + 1, 24, 6);
      text(c, `${Math.round(v * k)}%`, x + 424, y + 90 + i * 46, 19, "#2a1c4d", "left", 700);
    });
  } else {
    text(c, "Thank you", x + w / 2, y + 122, 54, "#2a1c4d", "center", 700);
    text(c, "Any questions?", x + w / 2, y + 180, 25, "#5a4a80", "center");
  }
  c.restore();
}

const research: Scene = {
  id: "research",
  caption: "In the library: a last experiment before the conference talk.",
  clock: "9:20 am",
  seconds: 13,
  focus: 800,
  draw(c, t, { still }) {
    still("library", library);
    // Dust in the sunlight.
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = 0.3 + 0.3 * Math.sin(t + i * 2);
      oval(c, "#fff3d0", 560 + rand(i) * 760 + Math.sin(t * 0.3 + i) * 24, 110 + ((rand(i + 8) * 340 + t * 5) % 340), 1.8);
    }
    c.globalAlpha = 1;
    const tap = (n: number) => Math.max(0, Math.sin(t * 13 + n)) * 9;
    const think = during(t, 6.2, 9.4, 0.7);
    const typing = { x: 372, y: 700 - tap(2) };
    box(c, down(c, 300, 480, "#4a5a52", "#2c3833"), 722, 312, 156, 170, [26, 26, 0, 0]);
    stand(c, 800, 482, () =>
      girlFront(c, {
        outfit: "formal",
        calm: true,
        lookX: think * 0.7,
        lookY: 0.75 - think * 1.4,
        tilt: think * 0.05,
        left: { x: 268, y: 700 - tap(0) },
        right: mix(typing, { x: 372, y: 360 }, think),
      }, t), 728);
    table(c, 440, 720);
    glow(c, 800, 430, 190, "rgb(190 215 255)", 0.22);
    at(c, 800, 472, 1, () => laptopBack(c));
    at(c, 1000, 470, 0.8, () => bookStack(c));
    at(c, 600, 469, 0.9, () => mug(c, t));
  },
};

const present: Scene = {
  id: "present",
  caption: "On stage at the AIMV conference, presenting the TrafficEye paper.",
  clock: "11:30 am",
  seconds: 25,
  focus: (t) => lerp(900, 850, ramp(t, 8, 12)),
  draw(c, t, { still }) {
    still("stage", (b) => stageHall(b, SCREEN));
    const starts = [0, 5, 12, 19];
    const index = starts.filter((s) => t >= s).length - 1;
    slide(c, t - starts[index], index);
    glow(c, 770, 190, 420, "rgb(215 210 255 / 0.5)", 0.4);

    const x = lerp(1110, 1088, ramp(t, 4, 6));
    const pointing = Math.max(during(t, 5.5, 11.5), during(t, 12.8, 18.5));
    const bow = during(t, 20.5, 22.5, 0.7);
    const wave = Math.sin(t * 2.2);
    at(c, 1290, 566, 1, () => lectern(c));
    oval(c, "rgb(0 0 0 / 0.4)", x, 570, 62, 9);
    stand(c, x, 570 + bow * 5, () =>
      girlFront(c, {
        outfit: "formal",
        legs: true,
        lanyard: true,
        step: t > 4 && t < 6 ? Math.sin(t * 9) : 0,
        lookX: -pointing * 0.6 + Math.sin(t * 0.7) * 0.35 * (1 - pointing),
        lookY: bow * 0.7,
        eyes: bow > 0.6 ? 0 : undefined,
        tilt: wave * 0.025 - pointing * 0.03,
        talk: t < 20 ? talking(t) : 0,
        grin: t > 20.3 && bow < 0.6,
        left: mix({ x: 176 + wave * 14, y: 660 - Math.abs(wave) * 50 }, { x: -60, y: 330 + Math.sin(t * 1.7) * 44 }, pointing),
        right: mix({ x: 470 - wave * 30, y: 640 + wave * 44 }, { x: 330, y: 600 }, bow),
      }, t));
  },
};

/* ---------- The road ---------- */

interface Light {
  sky: string[];
  sun: string;
  sunAt: [number, number];
  far: string;
  mid: string[];
  tree: string[];
  road: string[];
  windows: string;
  lamps: number;
}
const EVENING: Light = {
  sky: ["#51407c", "#c0607f", "#f59a6b", "#ffd49a"],
  sun: "rgb(255 226 160)",
  sunAt: [1130, 292],
  far: "#8d5a80",
  mid: ["#6e466c", "#7c4d6d", "#5d3f68", "#854f64"],
  tree: ["#3f4a55", "#4b5a5a"],
  road: ["#554759", "#3c3344"],
  windows: "#ffd98a",
  lamps: 1,
};
const MORNING: Light = {
  sky: ["#6db7e8", "#a8d8f0", "#fbe4c4", "#fff0d6"],
  sun: "rgb(255 244 205)",
  sunAt: [420, 190],
  far: "#a9c8d8",
  mid: ["#e8b9a0", "#f0d2a8", "#c9d8c4", "#dba9ae"],
  tree: ["#4f9566", "#67ad78"],
  road: ["#7b7884", "#64616e"],
  windows: "#e6f5fb",
  lamps: 0,
};

/** Two lanes behind her. Vehicles in one lane share a speed, so they never drive through each other. */
const LANES: { y: number; scale: number; speed: number; cars: { kind: Vehicle; color: string; x: number }[] }[] = [
  {
    y: 526,
    scale: 0.82,
    speed: 38,
    cars: [
      { kind: "bus", color: "#b9525c", x: 260 },
      { kind: "auto", color: "", x: 900 },
      { kind: "car", color: "#dcd8e2", x: 1420 },
      { kind: "bike", color: "#8f4350", x: 1880 },
      { kind: "car", color: "#6c8fb0", x: 2380 },
    ],
  },
  {
    y: 570,
    scale: 0.92,
    speed: -46,
    cars: [
      { kind: "car", color: "#5b958a", x: 60 },
      { kind: "bike", color: "#4f6f9f", x: 640 },
      { kind: "auto", color: "", x: 1240 },
      { kind: "car", color: "#a86a5c", x: 2050 },
    ],
  },
];

function road(c: Ctx, t: number, tools: Tools, key: string, light: Light, speed: number, travelled: number, arrive: number, sign: string) {
  tools.still(`${key}-sky`, (b) => {
    box(b, down(b, 0, 470, ...light.sky), 0, 0, W, H);
    glow(b, ...light.sunAt, 330, light.sun, 0.8);
    oval(b, light.sun, ...light.sunAt, 46);
  });
  tools.strip(`${key}-far`, travelled * 0.08, (b) => {
    for (let i = 0; i < 26; i++) {
      const h = 60 + rand(i) * 120;
      box(b, light.far, i * 62, 440 - h, 54 + rand(i + 9) * 8, h);
    }
    b.globalAlpha = 0.75;
    for (let i = 0; i < 16; i++) oval(b, light.far, 50 + i * 100, 440, 62, 38 + rand(i) * 26);
  });
  c.save();
  c.globalAlpha = key === "morning" ? 0.85 : 0.5;
  for (let i = 0; i < 4; i++) {
    const x = ((i * 520 + 200 - travelled * 0.03 + t * 3) % 2000 + 2000) % 2000 - 200;
    for (const [dx, dy, r] of [[-44, 6, 26], [0, 0, 38], [42, 8, 24]]) oval(c, key === "morning" ? "#fff" : "#f3a4a0", x + dx, 86 + (i % 3) * 44 + dy, r * 1.3, r * 0.72);
  }
  c.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const x = (i * 46 + t * 34) % 1900 - 100;
    const y = 120 + i * 13 + Math.sin(t + i) * 8;
    const flap = Math.sin(t * 7 + i) * 8;
    seg(c, "#4a3a55", 3, { x: x - 12, y: y - flap }, { x, y }, { x: x + 12, y: y - flap });
  }
  c.restore();
  tools.strip(`${key}-mid`, travelled * 0.35, (b) => {
    const names = ["CHAI", "BOOKS", "BAKERY", "ART SHOP", "XEROX"];
    for (let i = 0; i < 8; i++) {
      const h = 170 + rand(i + 3) * 130;
      const x = i * 200 + 8;
      const w = 156 + rand(i + 5) * 28;
      box(b, light.mid[i % 4], x, 474 - h, w, h, [8, 8, 0, 0]);
      for (let r = 0; r < Math.floor((h - 90) / 44); r++)
        for (let k = 0; k < 4; k++) box(b, rand(i * 50 + r * 9 + k) > 0.35 ? light.windows : "rgb(0 0 0 / 0.18)", x + 16 + k * 36, 490 - h + r * 44, 22, 26, 3);
      box(b, "rgb(0 0 0 / 0.28)", x + 12, 412, w - 24, 62);
      for (let k = 0; k < 7; k++) box(b, k % 2 ? "#fff3ea" : ["#d64c7f", "#3f7fc4", "#d99a3a"][i % 3], x + 6 + k * ((w - 12) / 7), 398, (w - 12) / 7, 20, [0, 0, 8, 8]);
      text(b, names[i % 5], x + w / 2, 384, 18, "#fff", "center", 700);
    }
  });
  tools.strip(`${key}-near`, travelled * 0.7, (b) => {
    for (let i = 0; i < 5; i++) {
      const x = 130 + i * 320;
      box(b, "#6b4a3c", x - 8, 372, 16, 112, 4);
      oval(b, light.tree[0], x - 34, 352, 54, 46);
      oval(b, light.tree[0], x + 36, 348, 52, 44);
      oval(b, light.tree[1], x, 318, 62, 54);
      b.lineCap = "round";
      line(b, "#4a4350", 7, `M${x + 160} 484V244q0-20 22-20h34`);
      box(b, light.lamps ? "#fff0c0" : "#d8d4dc", x + 204, 220, 34, 9, 4);
      if (light.lamps) glow(b, x + 220, 236, 120, "rgb(255 220 140)", 0.6);
    }
    box(b, "#cbb9b2", 0, 478, W, 12);
  });
  box(c, down(c, 488, H, ...light.road), 0, 488, W, H - 488);
  box(c, "rgb(255 255 255 / 0.5)", 0, 496, W, 4);
  for (let i = -1; i < 10; i++) box(c, "rgb(255 255 255 / 0.5)", i * 200 - (travelled % 200), 590, 96, 5, 3);

  if (arrive < 1.5) {
    const x = 1010 + arrive * 1500;
    if (sign === "home") {
      box(c, "#f2c9a8", x, 250, 400, 236);
      fillRoof(c, x);
      box(c, "#7a4632", x + 60, 350, 84, 136, [40, 40, 0, 0]);
      oval(c, "#f0c35a", x + 128, 424, 5);
      for (const wx of [190, 290]) {
        box(c, "#fff6ea", x + wx - 7, 303, 84, 84, 5);
        box(c, "#ffd98a", x + wx, 310, 70, 70);
        box(c, "#fff6ea", x + wx + 32, 310, 6, 70);
      }
      glow(c, x + 250, 345, 190, "rgb(255 215 130)", 0.45);
      at(c, x + 380, 486, 0.9, () => plant(c, t));
      at(c, x + 24, 486, 0.8, () => plant(c, t));
    } else {
      box(c, "#f4ddc6", x, 180, 620, 306);
      box(c, "#b8603f", x - 14, 164, 648, 24, 4);
      box(c, "#b8603f", x + 190, 212, 240, 44, 6);
      text(c, "LDRP-ITR", x + 310, 235, 28, "#fff6ea", "center", 700);
      for (let i = 0; i < 6; i++) box(c, "#9fd0e4", x + 26 + i * 100, 280, 66, 78, 4);
      box(c, "#7a4632", x + 262, 388, 96, 98, [8, 8, 0, 0]);
    }
  }

  const span = 2900;
  for (const lane of LANES) {
    for (const v of lane.cars) {
      const x = ((((v.x + t * lane.speed) % span) + span) % span) - 500;
      at(c, x, lane.y, lane.scale, () => vehicle(c, v.kind, t * 9, v.color, light.lamps));
    }
  }
  at(c, 770, 622, 0.54, () => {
    c.translate(0, Math.sin(t * 11) * 0.9 * speed);
    scooter(c, travelled / 30, light.lamps);
    girlRide(c, t, 0.12 + speed * 0.78, 1 - ramp(speed, 0, 0.25));
  });

  c.save();
  c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const k = (t * (0.55 + rand(i) * 0.4) + rand(i + 20)) % 1;
    const x = 1500 - k * 1500;
    const y = 190 + rand(i + 40) * 300;
    c.globalAlpha = Math.sin(k * Math.PI) * 0.45 * speed;
    c.strokeStyle = "#fff";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 46, y - 14, x + 92, y + 14, x + 150, y);
    if (i % 3 === 0) c.bezierCurveTo(x + 186, y - 14, x + 180, y - 38, x + 160, y - 30);
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const k = (t * (0.2 + rand(i) * 0.16) + rand(i + 7)) % 1;
    c.globalAlpha = Math.min(1, Math.sin(k * Math.PI) * 2) * speed;
    oval(c, ["#e58aa5", "#f2b950", "#7db58c"][i % 3], 1650 - k * 1750, 230 + rand(i + 60) * 260 + Math.sin(t * 2.4 + i) * 26, 9, 4.5, t * 3 + i);
  }
  c.restore();
}

function fillRoof(c: Ctx, x: number) {
  c.fillStyle = "#a8483f";
  c.beginPath();
  c.moveTo(x - 34, 256);
  c.lineTo(x + 70, 158);
  c.lineTo(x + 330, 158);
  c.lineTo(x + 434, 256);
  c.fill();
}

const ride = (id: string, caption: string, clock: string, seconds: number, light: Light, sign: string): Scene => ({
  id,
  caption,
  clock,
  seconds,
  focus: 770,
  draw(c, t, tools) {
    const stop = seconds - 4.2;
    const top = 330;
    const speed = ramp(t, 0, 2) * (1 - ramp(t, stop, seconds - 1.2));
    // Distance is the sum of the speed ramps above, so the wheels never slip.
    const ease = (k: number) => k * k * k - (k * k * k * k) / 2;
    const up = 2 * ease(clamp(t / 2)) + Math.max(0, Math.min(t, stop) - 2);
    const slow = 3 * (clamp((t - stop) / 3) - ease(clamp((t - stop) / 3)));
    const travelled = top * (up + slow);
    const total = top * (1 + (stop - 2) + 1.5);
    road(c, t, tools, id, light, speed, travelled, (total - travelled) / 1500, sign);
  },
});

const goHome = ride("evening", "Riding home through evening traffic.", "6:15 pm", 23, EVENING, "home");
const goCollege = ride("morning", "New day. Same road, a little faster: there is a test at ten.", "8:40 am", 19, MORNING, "college");

/* ---------- Home ---------- */

function bedroom(c: Ctx, warm = true) {
  box(c, warm ? down(c, 0, 480, "#e8b7a8", "#f0cbb5") : down(c, 0, 480, "#7a6a9a", "#a48aa5"), 0, 0, W, 484);
  c.globalAlpha = 0.14;
  for (let x = 0; x < W; x += 80) for (let y = 30; y < 470; y += 80) oval(c, "#fff", x + ((y / 80) % 2 | 0) * 40, y, 8);
  c.globalAlpha = 1;
  box(c, down(c, 484, H, "#9a6248", "#7d4c38"), 0, 484, W, H - 484);
  for (let i = 0; i < 9; i++) seg(c, "rgb(60 25 15 / 0.25)", 2, { x: i * 200, y: 490 }, { x: i * 200 - 60 + (i - 4) * 40, y: H });
  box(c, "#fff0e2", 0, 474, W, 12);
  const g = c.createRadialGradient(W / 2, 280, 260, W / 2, 280, 960);
  g.addColorStop(0, "rgb(255 225 180 / 0.16)");
  g.addColorStop(1, "rgb(30 10 30 / 0.42)");
  box(c, g, 0, 0, W, H);
}

function nightWindow(c: Ctx, x: number, y: number, sky: string[], moon: boolean) {
  box(c, "#fff3e6", x - 10, y - 10, 220, 250, 8);
  box(c, down(c, y, y + 230, ...sky), x, y, 200, 230);
  if (moon) {
    for (let i = 0; i < 22; i++) oval(c, "#fff", x + rand(i) * 196, y + rand(i + 30) * 200, 1 + rand(i + 60) * 1.4);
    glow(c, x + 140, y + 58, 80, "rgb(255 250 225)", 0.6);
    oval(c, "#fff8dc", x + 140, y + 58, 22);
  }
  box(c, "#fff3e6", x + 96, y, 8, 230);
  box(c, "#fff3e6", x, y + 110, 200, 8);
  for (const s of [-1, 1]) {
    const cx = x + 100 + s * 122;
    c.fillStyle = "#c9698c";
    c.beginPath();
    c.moveTo(cx - 30, y - 22);
    c.lineTo(cx + 30, y - 22);
    c.quadraticCurveTo(cx + 20 - s * 30, y + 130, cx + 26, y + 262);
    c.lineTo(cx - 28, y + 262);
    c.quadraticCurveTo(cx - 20 - s * 30, y + 130, cx - 30, y - 22);
    c.fill();
  }
  box(c, "#8a4f38", x - 46, y - 30, 292, 10, 5);
}

function easel(c: Ctx) {
  c.lineCap = "round";
  line(c, "#8a5a3c", 9, "M-50 0L-6-250M50 0L6-250M0-120V-10");
  box(c, "#fffaf0", -74, -232, 148, 124, 3);
  oval(c, "#f7b9c8", -20, -176, 40, 30);
  oval(c, "#8fc7dd", 34, -196, 26, 20);
  oval(c, "#f2c14e", 30, -146, 27, 21);
  line(c, "#4f8f63", 6, "M-50-118c12-30 20-34 26-52M10-116c2-20 10-24 16-32");
  box(c, "#8a5a3c", -84, -110, 168, 10, 4);
}

function shelf(c: Ctx, x: number, y: number) {
  box(c, "#8a4f38", x, y, 230, 12, 3);
  ["#3d6aa8", "#d99a3a", "#5f9c7c", "#c43c5e", "#7a5aa8", "#e0b0bd"].forEach((k, i) => box(c, k, x + 12 + i * 22, y - 58 - (i % 3) * 8, 18, 58 + (i % 3) * 8, 2));
  box(c, "#e9b44c", x + 164, y - 40, 26, 34, 4);
  box(c, "#e9b44c", x + 172, y - 8, 10, 8);
  oval(c, "#f7d68a", x + 177, y - 40, 15, 6);
}

const change: Scene = {
  id: "change",
  caption: "Home. Blazer off, comfy clothes on.",
  clock: "7:00 pm",
  seconds: 12,
  focus: (t) => lerp(640, 900, ramp(t, 1, 10)),
  draw(c, t, { still }) {
    still("room", (b) => {
      bedroom(b);
      nightWindow(b, 1220, 90, ["#51407c", "#c0607f", "#f59a6b"], false);
      shelf(b, 960, 160);
      box(b, "#7a4632", 180, 56, 210, 428, [10, 10, 0, 0]);
      box(b, "#8f553c", 196, 72, 178, 412, [6, 6, 0, 0]);
      oval(b, "#f0c35a", 354, 290, 9);
      box(b, "#d6688c", 420, 540, 760, 46, 23);
      box(b, "#f0a9be", 440, 548, 720, 30, 15);
    });
    at(c, 1330, 560, 1, () => easel(c));
    at(c, 1130, 486, 1.1, () => plant(c, t));
    const x = t < 3.6 ? lerp(330, 740, clamp(t / 3.6)) : t < 7 ? 740 : lerp(740, 1090, clamp((t - 7) / 3.4));
    const walking = t < 3.6 || (t > 7 && t < 10.4);
    at(c, x, 556, 1, () =>
      girlWalk(c, t, walking ? t * 7 : 0, t < 5 ? "formal" : "home", (near) => {
        if (t < 3.6) at(c, near.x + 4, near.y + 34, 0.32, () => {
          fill(c, "#f7dfe3", "M78-34C74-122-36-146-92-86c-34 40-28 118 0 154 20 8 44 8 62 0C-24 34-2 0 34-24z");
          c.lineCap = "round";
          line(c, "#d64c7f", 14, "M64-62C40-94-40-104-96-40");
        });
      }),
    );
    // Folding screen that she painted herself.
    for (let i = 0; i < 3; i++) {
      const sx = 624 + i * 82;
      const dy = i % 2 ? 10 : 0;
      box(c, "#8a4f38", sx, 126 + dy, 80, 446, 6);
      box(c, ["#fbe3d2", "#f9d5dc", "#d8e8dc"][i], sx + 7, 134 + dy, 66, 424, 3);
      c.lineCap = "round";
      at(c, sx + 40, 540 + dy, 1, () => {
        line(c, "#5f9c7c", 5, "M0 0C-14-70 16-140-4-230M-2-90q22-14 24-34M0-150q-24-10-24-30");
        [[-4, -244, "#d64c7f"], [24, -132, "#e9a13c"], [-26, -190, "#7a6ac4"], [6, -320, "#e58aa5"]].forEach(([fx, fy, k]) => {
          for (let p = 0; p < 5; p++) oval(c, k as string, (fx as number) + Math.cos(p * 1.257) * 11, (fy as number) + Math.sin(p * 1.257) * 11, 9);
          oval(c, "#ffe08a", fx as number, fy as number, 6);
        });
      });
    }
    const drape = ramp(t, 4.4, 5.2);
    if (drape > 0) {
      at(c, 744, 130 - (1 - drape) * 60, 1, () => {
        c.globalAlpha = drape;
        fill(c, "#2b3866", "M-52-8H52l10 120c-16 8-30 8-42 2L0 20l-20 94c-12 6-26 6-42-2z");
        line(c, "#1c2547", 3, "M-20 114L-8 0M20 114L8 0");
      });
    }
  },
};

function studyRoom(b: Ctx) {
  bedroom(b, false);
  nightWindow(b, 1060, 70, ["#141a44", "#2c2c66", "#51407c"], true);
  shelf(b, 420, 150);
  shelf(b, 420, 262);
  box(b, "#fff3e6", 250, 90, 130, 160, 3);
  oval(b, "#f7b9c8", 300, 150, 34, 28);
  oval(b, "#8fc7dd", 340, 186, 26, 24);
  oval(b, "#f2c14e", 290, 206, 24, 18);
}
const desk = (c: Ctx) => table(c, 380, 860, 462);
function nightShade(c: Ctx, x: number, y: number, strength = 0.62) {
  const g = c.createRadialGradient(x, y, 60, x, y, 640);
  g.addColorStop(0, "rgb(20 12 40 / 0)");
  g.addColorStop(1, `rgb(20 12 40 / ${strength})`);
  box(c, g, 0, 0, W, H);
}

const LOG: [number, string][] = [
  [1.2, "> flashing esp32..."],
  [3, "> sensor MMC5983A found"],
  [5, "> joining home wifi"],
  [7.6, "x timeout, retrying"],
  [11.4, "> wifi connected"],
  [13, "> slot A1: free"],
  [14.6, "> slot A2: occupied"],
];

const hardware: Scene = {
  id: "hardware",
  caption: "SecurePark on the desk: getting an ESP32 to talk to the home router.",
  clock: "8:30 pm",
  seconds: 20,
  focus: 810,
  draw(c, t, { still }) {
    still("study", studyRoom);
    const online = ramp(t, 11, 11.4);
    const joy = during(t, 11.5, 14.5, 0.5);
    const wiring = 1 - ramp(t, 9.6, 10.4);
    const jig = Math.sin(t * 5) * 8;
    box(c, "#4a3f5e", 716, 268, 170, 230, [40, 40, 0, 0]);
    stand(c, 800, 478, () =>
      girlFront(c, {
        outfit: "home",
        lookX: -0.6 * wiring + joy * 0.4,
        lookY: 0.8 - joy * 0.9,
        grin: joy > 0.4,
        calm: true,
        tilt: joy * Math.sin(t * 6) * 0.06,
        left: mix({ x: 205 + jig, y: 704 + jig * 0.4 }, { x: 80, y: 200 + jig }, joy),
        right: mix(mix({ x: 400, y: 700 - Math.max(0, Math.sin(t * 12)) * 9 }, { x: 290 - jig, y: 708 }, wiring), { x: 560, y: 200 - jig }, joy),
      }, t), 690);
    desk(c);
    at(c, 706, 474, 0.95, () => circuit(c, t, online));
    at(c, 930, 470, 0.95, () => laptopBack(c));
    at(c, 1110, 468, 1, () => router(c, t, online));
    at(c, 480, 466, 1, () => lamp(c, 1));
    at(c, 566, 467, 0.9, () => mug(c, t));

    // What her screen says.
    const y = 60;
    box(c, "rgb(24 18 34 / 0.94)", 660, y, 300, 190, 12);
    fill(c, "rgb(24 18 34 / 0.94)", "M900 248l24 26 8-26z");
    for (let i = 0; i < 3; i++) oval(c, ["#ff6a55", "#f0c35a", "#62e596"][i], 680 + i * 17, y + 18, 5);
    LOG.filter(([when]) => t > when).slice(-6).forEach(([when, s], i) => {
      const shown = s.slice(0, Math.ceil((t - when) * 28));
      text(c, shown, 678, y + 46 + i * 23, 15, s[0] === "x" ? "#ff9a86" : s.includes("connected") ? "#7df0aa" : "#e8def5", "left", 500, "ui-monospace, Menlo, monospace");
    });
    nightShade(c, 760, 360, 0.5);
    if (online > 0) {
      c.save();
      c.setLineDash([3, 14]);
      c.lineDashOffset = -t * 40;
      c.lineCap = "round";
      c.globalAlpha = online * 0.9;
      line(c, "#7df0aa", 4, "M740 440C820 350 1010 330 1104 366");
      c.restore();
    }
  },
};

const gate: Scene = {
  id: "gate",
  caption: "GATE prep. One more chapter before bed.",
  clock: "10:45 pm",
  seconds: 18,
  focus: 800,
  draw(c, t, { still }) {
    still("study", studyRoom);
    box(c, "#4a3f5e", 716, 268, 170, 230, [40, 40, 0, 0]);
    const flip = clamp((t - 7) / 1.1);
    const yawn = during(t, 12.6, 15.4, 0.7);
    const write = Math.sin(t * 9) * 7;
    const row = (t * 11) % 60;
    stand(c, 800, 478, () =>
      girlFront(c, {
        outfit: "home",
        lookX: Math.sin(t * 0.8) * 0.4,
        lookY: 0.95 - yawn,
        calm: true,
        eyes: yawn > 0.5 ? 0 : undefined,
        talk: yawn,
        tilt: 0.03 + yawn * 0.06,
        left: mix({ x: 212, y: 706 }, { x: 292, y: 322 }, yawn),
        right: { x: 372 + row + write, y: 700 + write * 0.5 },
      }, t), 690);
    desk(c);
    at(c, 800, 480, 0.98, () => openBook(c, flip));
    c.lineCap = "round";
    const pen = { x: 800 + (372 + row + write - 320) * SCALE * 1.1 + 4, y: 476 };
    seg(c, "#e9b44c", 5, { x: pen.x, y: pen.y - 2 }, { x: pen.x + 14, y: pen.y - 34 });
    at(c, 1050, 466, 1, () => bookStack(c));
    at(c, 480, 466, 1, () => lamp(c, 1));
    at(c, 584, 467, 1, () => {
      if (t < 15.5) cupcake(c);
      else fill(c, "#8f5233", "M-22-10h44l-7 10h-30z");
    });
    at(c, 636, 467, 0.9, () => mug(c, t));
    nightShade(c, 640, 390, 0.66);
    ([["O(n log n)", 640], ["P(A|B)", 860], ["G = (V, E)", 960], ["Ax = b", 700]] as [string, number][]).forEach(([s, x], i) => {
      const k = (t * 0.16 + i * 0.25) % 1;
      c.globalAlpha = Math.sin(k * Math.PI) * 0.75;
      text(c, s, x + Math.sin(t + i) * 10, 250 - k * 170, 23, "#ffe3a6", "center", 600);
      c.globalAlpha = 1;
    });
  },
};

const LIGHTS_OUT = 5;
const lightsOff = (t: number) => ramp(t, LIGHTS_OUT, LIGHTS_OUT + 0.22);
const night: Scene = {
  id: "sleep",
  caption: "Lamp off. Goodnight.",
  clock: "11:50 pm",
  seconds: 20,
  focus: 860,
  dark: (t) => lightsOff(t) * (1 - ramp(t, 17.4, 20)),
  draw(c, t, { still }) {
    const off = lightsOff(t);
    const dawn = ramp(t, 16.5, 20);
    still("bed", (b) => {
      bedroom(b, false);
      nightWindow(b, 330, 70, ["#141a44", "#2c2c66", "#51407c"], true);
      box(b, "#fff3e6", 1240, 110, 130, 150, 3);
      oval(b, "#8fc7dd", 1290, 170, 34, 28);
      oval(b, "#f7b9c8", 1322, 204, 26, 22);
      box(b, "#6b3f2e", 590, 250, 480, 260, [70, 70, 0, 0]);
      box(b, "#7f4d38", 612, 272, 436, 220, [54, 54, 0, 0]);
      box(b, "#f6e9e6", 598, 424, 464, 90, 26);
      box(b, "#6b3f2e", 1090, 420, 140, 150, 6);
      box(b, "#7f4d38", 1102, 440, 116, 44, 4);
      oval(b, "#f0c35a", 1160, 462, 6);
    });
    const down1 = ramp(t, LIGHTS_OUT + 0.7, LIGHTS_OUT + 2.6);
    const grab = during(t, 3.4, LIGHTS_OUT + 0.7, 0.8);
    const breathe = Math.sin(t * 1.25) * 3 * down1;
    at(c, 1160, 420, 0.92, () => lamp(c, 1 - off));
    at(c, 740, 420, 1, () => {
      box(c, "#fff", -90, -46, 180, 66, 30);
      box(c, "#fff", 110, -46, 180, 66, 30);
    });
    box(c, "#fff8f5", 720, 356 + down1 * 18, 220, 74, 32);
    at(c, 830, lerp(516, 590, down1) + breathe * 0.3, SCALE * 1.12, () => {
      c.translate(-320, -690);
      const asleep = down1 > 0.3;
      girlFront(c, {
        outfit: "home",
        lookX: grab * 0.9,
        lookY: 0.2 + (1 - grab) * 0.6,
        calm: true,
        eyes: asleep ? 0 : Math.min(blinkAt(t), t < 3 ? 0.62 : 0.8),
        tilt: down1 * 0.17,
        left: { x: 250, y: 650 },
        right: mix({ x: 390, y: 650 }, { x: 740, y: 420 }, grab),
        rightBend: 1,
      }, t);
    });
    const top = lerp(476, 442, down1) + breathe;
    c.fillStyle = down(c, top, 620, "#8a6fc0", "#6a52a0");
    c.beginPath();
    c.moveTo(574, 640);
    c.lineTo(578, top + 34);
    c.quadraticCurveTo(700, top - 8, 830, top);
    c.quadraticCurveTo(960, top - 8, 1082, top + 34);
    c.lineTo(1086, 640);
    c.fill();
    c.lineCap = "round";
    c.globalAlpha = 0.5;
    for (let i = 0; i < 12; i++) oval(c, i % 2 ? "#f0b6cc" : "#ffe3a6", 610 + (i % 6) * 88 + (i > 5 ? 40 : 0), top + 66 + Math.floor(i / 6) * 54, 9);
    c.globalAlpha = 1;
    box(c, "#f3e8fb", 600, top + 12, 460, 20, 10);

    if (off > 0) {
      c.globalAlpha = off * (1 - dawn);
      box(c, "rgb(6 5 20 / 0.8)", 0, 0, W, H);
      c.globalAlpha = off * (1 - dawn);
      fill(c, down(c, 70, 640, "rgb(174 188 255 / 0.2)", "rgb(174 188 255 / 0.02)"), "M330 70h200L960 640H500z");
      c.globalAlpha = 1;
      glow(c, 470, 128, 120, "rgb(220 228 255)", 0.5 * off * (1 - dawn));
      for (let i = 0; i < 7; i++) {
        const fx = 430 + rand(i) * 800 + Math.sin(t * 0.4 + i * 2) * 60;
        const fy = 150 + rand(i + 9) * 220 + Math.cos(t * 0.5 + i) * 40;
        glow(c, fx, fy, 24, "rgb(255 226 130)", off * (1 - dawn) * (0.35 + 0.35 * Math.sin(t * 1.4 + i * 2)));
      }
    }
    if (down1 > 0.9 && dawn < 0.5) {
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.28 + i / 3) % 1;
        c.globalAlpha = Math.sin(k * Math.PI) * 0.8;
        text(c, "z", 890 + k * 70 + Math.sin(k * 7) * 9, 390 - k * 130, 20 + k * 22, "#d9d2ff", "center", 700);
      }
      c.globalAlpha = 1;
    }
    if (dawn > 0) glow(c, 430, 180, 900, "rgb(255 205 140 / 0.75)", dawn);
  },
};

const exam: Scene = {
  id: "exam",
  caption: "Pen down with a minute to spare. Then it all starts again.",
  clock: "10:00 am",
  seconds: 17,
  focus: 800,
  draw(c, t, { still }) {
    still("exam", examHall);
    wallClock(c, 1035, 110, 10 + t / 17);
    box(c, down(c, 300, 480, "#7a5640", "#563a2a"), 726, 316, 148, 166, [22, 22, 0, 0]);
    const think = during(t, 4.5, 7.4, 0.7);
    const done = ramp(t, 11.8, 12.6);
    const write = Math.sin(t * 11) * 7 * (1 - done);
    const row = (t * 14) % 56;
    const pen = mix(mix({ x: 350 + row + write, y: 702 + write * 0.4 }, { x: 368, y: 344 }, think), { x: 556, y: 204 + Math.sin(t * 5) * 12 }, done);
    stand(c, 800, 480, () =>
      girlFront(c, {
        outfit: "formal",
        lookX: think * 0.7,
        lookY: 0.95 - think * 1.7 - done * 0.95,
        grin: done > 0.5,
        calm: true,
        tilt: think * 0.05 + done * Math.sin(t * 4) * 0.03,
        left: { x: 250, y: 684 },
        right: pen,
      }, t), 690);
    c.lineCap = "round";
    const px = 800 + (pen.x - 320) * SCALE * 1.1;
    const py = 480 + (pen.y - 690) * SCALE;
    table(c, 610, 380);
    fill(c, "#fff", "M738 456h112l14 20H726z");
    for (let i = 0; i < 3; i++) seg(c, "#a79ba0", 2, { x: 742 - i * 3, y: 461 + i * 5 }, { x: 742 + clamp(t / 4 - i * 0.7) * 96, y: 461 + i * 5 });
    seg(c, "#2f5fc4", 5, { x: px + 4, y: py - 2 }, { x: px + 16, y: py - 32 });
    at(c, 930, 468, 0.75, () => mug(c, t));
    if (done > 0) {
      for (let i = 0; i < 26; i++) {
        const k = clamp((t - 12.2) / 3.4 - rand(i) * 0.25);
        if (!k) continue;
        c.globalAlpha = 1 - k;
        at(c, 800 + (rand(i + 5) - 0.5) * 620 * k ** 0.5, 330 - Math.sin(k * Math.PI) * (90 + rand(i + 8) * 120) + k * 90, 1, () => box(c, ["#d64c7f", "#f2b950", "#6fae8d", "#5a92c9", "#8a6fc0"][i % 5], -6, -3, 12, 6, 2), t * 4 + i);
      }
      c.globalAlpha = 1;
    }
  },
};

export const SCENES: Scene[] = [research, present, goHome, change, hardware, gate, night, goCollege, exam];
export const TOTAL = SCENES.reduce((n, s) => n + s.seconds, 0);
export const STARTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((n, s) => n + s.seconds, 0));
