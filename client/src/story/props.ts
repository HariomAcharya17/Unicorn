import { at, box, down, fill, glow, line, oval, rand, seg, text } from "./kit";
import type { Ctx } from "./kit";

function wheel(c: Ctx, x: number, y: number, r: number, spin: number, rim = "#b9bec9") {
  oval(c, "#17151a", x, y, r);
  oval(c, rim, x, y, r * 0.6);
  oval(c, "#3b3942", x, y, r * 0.5);
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  for (let i = 0; i < 5; i++) {
    c.rotate((Math.PI * 2) / 5);
    box(c, rim, -r * 0.07, -r * 0.55, r * 0.14, r * 0.55);
  }
  c.restore();
  oval(c, rim, x, y, r * 0.16);
}

/** Her blue scooter, pointing right. (0, 0) is the ground between the wheels. */
export function scooter(c: Ctx, spin: number, lights: number) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.globalAlpha *= 0.25;
  oval(c, "#1b1020", 0, 4, 235, 12);
  c.globalAlpha /= 0.25;
  seg(c, "#8f96a5", 12, { x: 120, y: -160 }, { x: 165, y: -55 });
  wheel(c, 165, -55, 54, spin);
  wheel(c, -165, -55, 54, spin);
  fill(c, "#3a3942", "M-150-78h100l-4 34h-84z");
  line(c, "#aeb4c1", 17, "M-96-40L-206-54");
  line(c, "#6b7080", 7, "M-150-47L-212-55");

  const blue = down(c, -300, -60, "#4c93ea", "#1f5fc4");
  fill(c, blue, "M104-86C116-138 206-140 226-66l-16-8C194-114 140-114 124-74z");
  fill(c, blue, "M-238-168c-4-20 24-30 60-30h128c14 26 8 86-10 118l-50 10c-14-52-94-58-112-32-10-20-18-46-16-66z");
  fill(c, "#2f3038", "M-66-82H76l-6 24H-58z");
  fill(c, "#50525e", "M-66-84H78v8H-66z");
  fill(c, blue, "M56-66c30-24 34-104 38-182l38-6c14 62 6 144-22 188z");
  line(c, "rgb(255 255 255 / 0.4)", 5, "M118-232c8 50 4 104-10 142M-224-164c20-14 90-14 156-12");

  fill(c, "#201d22", "M-232-198c18-28 66-24 104-20 30 2 70 0 82 10 8 8 4 18-6 20H-214c-12 0-20-4-18-10z");
  line(c, "#4a454e", 3, "M-216-200c50-12 110-2 164-2");
  line(c, "#8f96a5", 8, "M-236-192c-20-8-30-20-20-26 10-4 26 4 40 12");
  fill(c, blue, "M82-258c-2-32 26-46 62-38 18 6 20 28 8 40-18 10-56 12-70-2z");
  oval(c, lights ? "#fff6cf" : "#e9eef5", 152, -276, 9, 15, 0.15);
  line(c, "#201d22", 13, "M98-284l-34-3");
  line(c, "#201d22", 5, "M100-292L88-346");
  oval(c, "#201d22", 84, -352, 11, 16, -0.2);
  box(c, "#e23c3c", -244, -168, 12, 26, 5);
  box(c, "#f5f2ea", -258, -128, 8, 34, 2);
  if (lights) {
    const g = c.createLinearGradient(155, 0, 470, 0);
    g.addColorStop(0, `rgb(255 240 190 / ${0.5 * lights})`);
    g.addColorStop(1, "rgb(255 240 190 / 0)");
    fill(c, g, "M158-290L480-330V-10L158-262z");
    glow(c, -240, -154, 46, "rgb(255 70 60)", 0.6 * lights);
  }
  c.restore();
}

export type Vehicle = "auto" | "car" | "bus" | "bike";

/** Traffic, pointing right, standing on y = 0. */
export function vehicle(c: Ctx, kind: Vehicle, spin: number, color: string, lights: number) {
  c.save();
  c.lineCap = c.lineJoin = "round";
  c.globalAlpha *= 0.22;
  oval(c, "#1b1020", 0, 3, kind === "bus" ? 330 : kind === "bike" ? 120 : 190, 10);
  c.globalAlpha /= 0.22;
  let nose = 190;
  let lampY = -70;
  if (kind === "auto") {
    nose = 158;
    fill(c, "#2f8a53", "M-150-46c-6-60-4-104 6-130h150l48 72 74 14c20 6 30 24 26 44z");
    fill(c, "#f5c52e", "M-152-172c4-50 30-62 78-62H-6c32 0 46 24 66 66l-12 8c-60-12-130-16-200-12z");
    fill(c, "#cfe5ee", "M4-168l34 6 38 62H10z");
    fill(c, "#24322c", "M-128-166H-14v62h-114z");
    oval(c, "#5b3a2c", 14, -132, 15);
    box(c, "#c9b38a", -2, -118, 32, 40, 12);
    line(c, "#f5c52e", 7, "M-148-90H90");
    wheel(c, -104, -34, 33, spin);
    wheel(c, 116, -32, 31, spin);
  } else if (kind === "car") {
    fill(c, color, "M-196-44c-8-34 0-58 18-66l42-10c22-34 44-52 74-54h72c34 0 60 22 86 54l68 14c26 8 34 30 30 62z");
    fill(c, "#bfe0ee", "M-118-120c16-24 32-38 56-38h20v40zM-28-158h36c24 2 42 18 60 40H-28z");
    oval(c, "#4a2e25", 20, -128, 13);
    line(c, "rgb(0 0 0 / 0.18)", 3, "M-36-116v66M64-114c6 24 4 44-2 64");
    box(c, "rgb(255 255 255 / 0.6)", -22, -98, 22, 5, 2);
    wheel(c, -116, -36, 36, spin);
    wheel(c, 118, -36, 36, spin);
  } else if (kind === "bus") {
    nose = 322;
    lampY = -76;
    box(c, color, -320, -292, 640, 256, [26, 34, 16, 12]);
    box(c, "rgb(255 255 255 / 0.85)", -320, -132, 640, 18);
    for (let i = 0; i < 6; i++) {
      box(c, "#bfe0ee", -300 + i * 86, -262, 74, 82, 8);
      if (i % 2 === 0) {
        oval(c, ["#4a2e25", "#6b4433", "#2d1c17"][i / 2], -262 + i * 86, -206, 15);
        box(c, ["#d98a9e", "#7fa8d6", "#e0b45e"][i / 2], -280 + i * 86, -193, 36, 13, [8, 8, 0, 0]);
      }
    }
    box(c, "#d8eff8", 226, -262, 84, 118, 10);
    text(c, "GANDHINAGAR", -60, -92, 26, "#fff", "center", 700);
    wheel(c, -210, -40, 42, spin);
    wheel(c, 206, -40, 42, spin);
  } else {
    nose = 118;
    lampY = -118;
    wheel(c, -84, -42, 41, spin);
    wheel(c, 88, -42, 41, spin);
    line(c, "#4a4b55", 11, "M-84-42L-10-60 40-60 88-42M40-60L62-128");
    fill(c, color, "M-96-112c30-8 60-2 82 4 26-18 56-14 72 2l-8 30-90 8z");
    line(c, "#26252b", 9, "M58-134l-18-8");
    line(c, "#3d4c63", 28, "M-32-124L18-108 12-58");
    line(c, "#d6793d", 40, "M-34-132L-20-196");
    line(c, "#d6793d", 17, "M-16-196L16-160 44-142");
    oval(c, "#26252b", -8, -240, 28, 29);
    fill(c, "#8fb7cc", "M4-250h18c0 12-4 20-10 24H4z");
  }
  if (lights) {
    glow(c, nose - 10, lampY, 70, "rgb(255 236 180)", 0.85 * lights);
    glow(c, -nose + 8, lampY, 40, "rgb(255 80 60)", 0.6 * lights);
  }
  oval(c, "#fff3cd", nose - 14, lampY, 8, 11);
  c.restore();
}

/** Back of her black laptop. (0, 0) is the middle of its base. */
export function laptopBack(c: Ctx, glowing = true) {
  if (glowing) glow(c, 0, -90, 170, "rgb(170 215 255 / 0.55)", 0.6);
  fill(c, "#2c2b31", "M-96-6H96l12 12H-108z");
  box(c, down(c, -118, 0, "#26252b", "#131217"), -90, -118, 180, 114, [9, 9, 3, 3]);
  fill(c, "#d64c7f", "M0-50c-14-11-18-18-14-25 4-6 11-4 14 2 3-6 10-8 14-2 4 7 0 14-14 25z");
  oval(c, "#e9b44c", 50, -36, 9);
  box(c, "#6fae8d", -66, -44, 26, 15, 4);
}

export function lamp(c: Ctx, on: number, shade = "#e9b44c") {
  if (on) glow(c, 0, -120, 260, "rgb(255 214 130 / 0.9)", on * 0.75);
  box(c, "#6b4433", -34, -10, 68, 10, 5);
  box(c, "#6b4433", -5, -96, 10, 90);
  fill(c, on > 0.5 ? "#ffe0a0" : shade, "M-30-168h60l24 76H-54z");
  line(c, "#8a5a44", 2.5, "M26-92v26");
  oval(c, "#8a5a44", 26, -63, 4);
}

export function cupcake(c: Ctx) {
  fill(c, "#8f5233", "M-22-26h44l-7 26h-30z");
  line(c, "#b4744d", 3, "M-11-24l3 22M0-24v22M11-24l-3 22");
  fill(c, "#f6a9c0", "M-27-25c-6-12 4-18 10-18-2-12 8-17 17-23 9 6 19 11 17 23 6 0 16 6 10 18z");
  oval(c, "#c9274f", 0, -69, 7);
  [[-10, -34, "#fff"], [6, -42, "#ffe08a"], [12, -31, "#8fd0b5"], [-3, -50, "#fff"]].forEach(([x, y, k]) => box(c, k as string, x as number, y as number, 7, 3, 1));
}

export function mug(c: Ctx, t: number) {
  line(c, "#4a7fb5", 6, "M17-28c16-2 16 20 0 18");
  box(c, "#5a92c9", -18, -38, 36, 38, [4, 4, 9, 9]);
  c.save();
  c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.45 + i / 3) % 1;
    c.globalAlpha = Math.sin(k * Math.PI) * 0.45;
    line(c, "#fff", 4, "M0 0q6-7 0-14");
    c.translate(0, 0);
    seg(c, "#fff", 4, { x: -8 + i * 8 + Math.sin(k * 6 + i) * 4, y: -46 - k * 34 }, { x: -8 + i * 8 + Math.sin(k * 6 + i + 1) * 4, y: -58 - k * 34 });
  }
  c.restore();
}

/** ESP32 on a breadboard, with a sensor. */
export function circuit(c: Ctx, t: number, online: number) {
  fill(c, "#f4efe6", "M-104-26H104l16 40H-120z");
  c.fillStyle = "#c9bfb0";
  for (let row = 0; row < 3; row++) for (let i = 0; i < 24; i++) c.fillRect(-100 + i * 8.6 - row * 3 + (i / 24) * row * 6, -20 + row * 12, 3, 3);
  box(c, "#1f2a2c", -44, -34, 88, 32, 4);
  box(c, "#b9bec9", -4, -30, 40, 22, 3);
  text(c, "ESP32", 16, -19, 10, "#33363f", "center", 700);
  const lit = online > 0.5 ? 1 : Math.sin(t * 9) > 0 ? 1 : 0.2;
  oval(c, online > 0.5 ? "#58e08a" : "#ff6a55", -32, -22, 4.5);
  glow(c, -32, -22, 34, online > 0.5 ? "rgb(90 230 140)" : "rgb(255 100 80)", lit * 0.8);
  line(c, "#e23c5c", 4, "M-40-6C-60 16-84 8-86-14");
  line(c, "#f0b43c", 4, "M-24-6c-6 20-44 22-52 6");
  line(c, "#3d8fe0", 4, "M40-8c20 20 44 12 46-12");
  box(c, "#6a3fb0", 72, -46, 34, 28, 3);
  oval(c, "#e9e4f5", 89, -32, 7);
}

export function router(c: Ctx, t: number, online: number) {
  c.lineCap = "round";
  line(c, "#2a2930", 6, "M-34-28L-44-92M34-28L44-92");
  box(c, "#38363f", -54, -32, 108, 30, 9);
  for (let i = 0; i < 4; i++) oval(c, rand(i + Math.floor(t * 5)) > 0.3 || online > 0.5 ? "#62e596" : "#3a5a48", -34 + i * 15, -17, 3.4);
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.6 + i / 3) % 1;
    c.save();
    c.globalAlpha = (1 - k) * (0.25 + online * 0.65);
    c.strokeStyle = online > 0.5 ? "#62e596" : "#ffd27a";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(0, -98, 14 + k * 62, -2.35, -0.79);
    c.stroke();
    c.restore();
  }
}

/** Open book lying on a desk. `turn` 0 to 1 flips a page. */
export function openBook(c: Ctx, turn: number) {
  fill(c, "#b3345c", "M-100-30H100l22 46H-122z");
  fill(c, "#fffaf0", "M-94-32C-60-42-20-40 0-32v42c-26-8-74-8-112 2z");
  fill(c, "#fff5e2", "M94-32C60-42 20-40 0-32v42c26-8 74-8 112 2z");
  c.save();
  c.globalAlpha *= 0.55;
  for (let i = 0; i < 4; i++) {
    seg(c, "#8b7a70", 2, { x: -86 - i * 4, y: -25 + i * 8 }, { x: -14, y: -26 + i * 8 });
    if (i < 3) seg(c, "#8b7a70", 2, { x: 14, y: -26 + i * 8 }, { x: 84 + i * 4, y: -25 + i * 8 });
  }
  c.restore();
  if (turn > 0 && turn < 1) {
    const x = Math.cos(turn * Math.PI) * 100;
    const lift = Math.sin(turn * Math.PI) * 56;
    c.fillStyle = "#fffdf6";
    c.beginPath();
    c.moveTo(0, -32);
    c.quadraticCurveTo(x * 0.5, -38 - lift, x, -32 - lift);
    c.lineTo(x * 1.12, 10 - lift);
    c.quadraticCurveTo(x * 0.5, 2 - lift, 0, 10);
    c.fill();
  }
}

export function bookStack(c: Ctx) {
  const books: [string, string, number][] = [["ALGORITHMS", "#3d6aa8", 0], ["OPERATING SYSTEMS", "#5f9c7c", 8], ["GATE CSE", "#c43c5e", -6], ["DISCRETE MATHS", "#d99a3a", 4]];
  books.forEach(([name, color, dx], i) => {
    const y = -26 - i * 27;
    box(c, color, -76 + dx, y, 152, 25, 4);
    box(c, "#fff6e6", 66 + dx, y + 4, 10, 17, 1);
    text(c, name, -6 + dx, y + 13, 12, "#fff", "center", 700);
  });
}

export function plant(c: Ctx, t: number) {
  c.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    at(c, 0, -44, 1, () => fill(c, i % 2 ? "#4f8f63" : "#66a878", "M0 0C-18-30-14-70 0-94 14-70 18-30 0 0z"), (i - 3) * 0.36 + Math.sin(t * 0.8 + i) * 0.025);
  }
  fill(c, "#b5654a", "M-32-48h64l-9 48h-46z");
}
