import * as THREE from "three";

/*
 * A 3D portrait figure of Charmi: she sits on a bench and types on her laptop. Units are metres,
 * +z is the way she faces, and the floor is at 0. Cloth uses scanned weaves from public/gallery.
 */

/** A point of a limb: x, y, z, then half its width and half its depth there. */
type Ring = [number, number, number, number, number?];
/** Moves the surface in or out: `a` is the angle around (0 in front), `t` the way along from 0 to 1. */
type Folds = (a: number, t: number) => number;
interface Loft {
  along?: number;
  around?: number;
  /** Leaves part of each ring open, in turns. */
  from?: number;
  to?: number;
  folds?: Folds;
}

const TAU = Math.PI * 2;
const near = (x: number, at: number, wide: number) => Math.exp(-(((x - at) / wide) ** 2));

/** A smooth body through a row of rings. Its uv is in metres, so cloth has one scale everywhere. */
function loft(rings: Ring[], { along = 40, around = 36, from = 0, to = 1, folds }: Loft = {}) {
  const path = new THREE.CatmullRomCurve3(rings.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const wide = new THREE.CatmullRomCurve3(rings.map(([, , , w, d]) => new THREE.Vector3(w, d ?? w, 0)));
  const long = path.getLength();
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const side = new THREE.Vector3();
  const deep = new THREE.Vector3();
  for (let i = 0; i <= along; i++) {
    const t = i / along;
    const p = path.getPoint(t);
    const way = path.getTangent(t);
    const size = wide.getPoint(t);
    side.set(1, 0, 0).addScaledVector(way, -way.x).normalize();
    deep.crossVectors(side, way).normalize();
    for (let k = 0; k <= around; k++) {
      const turn = from + ((to - from) * k) / around;
      const a = turn * TAU;
      const more = folds ? folds(a, t) : 0;
      const v = p.clone().addScaledVector(side, Math.sin(a) * (size.x + more)).addScaledVector(deep, Math.cos(a) * (size.y + more));
      position.push(v.x, v.y, v.z);
      uv.push(turn * TAU * ((size.x + size.y) / 2), t * long);
      if (i < along && k < around) {
        const n = i * (around + 1) + k;
        index.push(n, n + 1, n + around + 1, n + 1, n + around + 2, n + around + 1);
      }
    }
  }
  if (to - from === 1) {
    for (const end of [0, along]) {
      const p = path.getPoint(end / along);
      const mid = position.length / 3;
      position.push(p.x, p.y, p.z);
      uv.push(0, (end / along) * long);
      for (let k = 0; k < around; k++) {
        const n = end * (around + 1) + k;
        if (end) index.push(n, n + 1, mid);
        else index.push(n + 1, n, mid);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/* ---------- Head ---------- */

const HEAD = { w: 0.0775, h: 0.108, d: 0.093 };
const EYE = { x: 0.0318, y: 0.0005, z: 0.0672, r: 0.0122 };
/** A soft bump in head space, in metres. */
const lump = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);

/** The line of the mouth at a distance from the middle; the corners rise in a smile. */
const smile = (m: number) => -0.0622 + 8 * m * m;
/** Height of the hairline, as a direction. */
const hairline = (x: number) => 0.67 - 0.86 * Math.abs(x) ** 2.5;

/** The surface of the head for a direction. */
function skull(v: THREE.Vector3) {
  const low = Math.max(0, -v.y);
  const jaw = 1 - 0.2 * low ** 2.6;
  const out = new THREE.Vector3(v.x * HEAD.w * jaw * (1 + 0.06 * near(v.y, -0.3, 0.32)), v.y * HEAD.h, v.z * HEAD.d);
  if (v.z <= 0) {
    out.z *= 1 + 0.06 * Math.max(0, v.y);
    return out;
  }
  const { x, y } = out;
  const m = Math.abs(x);
  const fade = THREE.MathUtils.smoothstep(v.z, 0.05, 0.4);
  let z = 0;
  // The face is flatter than a ball.
  z -= 0.006 * near(y, -0.045, 0.05) * near(m, 0, 0.05);
  // Nose: bridge, tip, wings, and nostrils below.
  z += 0.0065 * lump(x, y, 0, 0.004, 0.0075, 0.017);
  z += 0.0125 * lump(x, y, 0, -0.016, 0.0085, 0.017);
  z += 0.0105 * lump(x, y, 0, -0.0285, 0.0098, 0.0085);
  z += 0.0068 * lump(m, y, 0.0118, -0.0315, 0.0052, 0.006);
  z -= 0.0045 * lump(m, y, 0.0062, -0.0392, 0.0036, 0.0028);
  // Brow, eye sockets and the hollow for the eyeballs.
  z += 0.0016 * lump(m, y, 0.03, 0.0175, 0.02, 0.0065);
  z -= 0.0062 * lump(m, y, 0.0318, 0.0005, 0.0165, 0.0105);
  z -= 0.009 * lump(m, y, EYE.x, EYE.y, 0.0088, 0.0052);
  // Cheeks, and the fold a smile leaves beside them.
  z += 0.0058 * lump(m, y, 0.038, -0.033, 0.019, 0.016);
  z -= 0.0013 * near(m - 0.0225 - (-0.036 - y) * 0.42, 0, 0.0034) * near(y, -0.047, 0.012);
  // Lips closed in a smile: groove, upper lip, the line between, lower lip.
  const mouth = y - smile(m);
  const across = THREE.MathUtils.smoothstep(0.031 - m, 0, 0.013);
  z -= 0.001 * lump(x, y, 0, -0.049, 0.0032, 0.005);
  z += 0.0036 * near(mouth, 0.0034, 0.0032) * across;
  z += 0.0044 * near(mouth, -0.0045, 0.0042) * across;
  z -= 0.0026 * near(mouth, 0, 0.0009) * across;
  z -= 0.0022 * near(m, 0.0315, 0.003) * near(mouth, 0, 0.004);
  z -= 0.0026 * lump(x, y, 0, -0.078, 0.02, 0.0042);
  z += 0.0052 * lump(x, y, 0, -0.091, 0.0165, 0.0105);
  out.z += z * fade;
  return out;
}

/** Skin of the face. The canvas covers the front of the head: directions x from -1 to 1, y from 1 to -1. */
function paintSkin(size: number, random: () => number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  // Work in metres on the head.
  c.setTransform(size / 2 / HEAD.w, 0, 0, -size / 2 / HEAD.h, size / 2, size / 2);
  c.fillStyle = "#c38d6b";
  c.fillRect(-1, -1, 2, 2);
  const glow = (x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) => {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
    g.addColorStop(0.5, `rgb(${rgb} / ${alpha * 0.5})`);
    g.addColorStop(1, `rgb(${rgb} / 0)`);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  glow(0, 0.045, 0.06, 0.04, "208 156 122", 0.55);
  glow(0, -0.012, 0.016, 0.035, "214 160 128", 0.5);
  glow(0, -0.09, 0.03, 0.02, "202 146 114", 0.5);
  for (const s of [-1, 1]) {
    glow(s * 0.04, -0.03, 0.03, 0.026, "206 112 92", 0.36);
    glow(s * EYE.x, 0.001, 0.024, 0.017, "128 78 58", 0.36);
    glow(s * EYE.x, 0.014, 0.018, 0.007, "150 98 72", 0.4);
    glow(s * 0.0065, -0.039, 0.0045, 0.0034, "58 24 18", 0.85);
    glow(s * 0.012, -0.032, 0.008, 0.008, "176 96 76", 0.35);
  }
  glow(0, -0.028, 0.012, 0.01, "190 106 84", 0.35);
  // Pores and small changes of tone.
  for (let i = 0; i < 26000; i++) {
    const dark = random() < 0.55;
    c.fillStyle = dark ? `rgb(110 62 44 / ${random() * 0.09})` : `rgb(240 196 164 / ${random() * 0.08})`;
    const r = 0.00018 + random() * 0.0005;
    c.fillRect((random() * 2 - 1) * HEAD.w, (random() * 2 - 1) * HEAD.h, r, r);
  }
  // Lips.
  const HALF = 0.0305;
  const area = (top: (m: number) => number, bottom: (m: number) => number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    for (let k = -1; k <= 1.001; k += 0.04) c.lineTo(k * HALF, smile(k * HALF) + top(Math.abs(k * HALF)));
    for (let k = 1; k >= -1.001; k -= 0.04) c.lineTo(k * HALF, smile(k * HALF) + bottom(Math.abs(k * HALF)));
    c.fill();
  };
  const round = (m: number, power: number) => Math.max(0, 1 - (m / HALF) ** 2) ** power;
  c.filter = `blur(${size / 900}px)`;
  area((m) => 0.0064 * round(m, 0.7) - 0.0011 * near(m, 0, 0.0036), () => 0, "#a9605a");
  area(() => 0, (m) => -0.0086 * round(m, 0.7), "#b96e66");
  c.filter = "none";
  c.strokeStyle = "rgb(82 32 30 / 0.8)";
  c.lineWidth = 0.0008;
  c.beginPath();
  for (let k = -1.05; k <= 1.051; k += 0.05) c.lineTo(k * HALF, smile(k * HALF));
  c.stroke();
  glow(0, -0.067, 0.012, 0.0024, "236 170 156", 0.4);
  // Brows, hair by hair.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 420; i++) {
      const k = random();
      const x = 0.0125 + k * 0.0365;
      const thick = 0.0052 * (1 - k) ** 0.5 * (0.55 + 0.45 * Math.min(1, k * 7));
      const y = 0.0165 + 0.0042 * Math.sin(Math.min(1, k * 1.25) * 1.75) + (random() - 0.5) * thick - (k > 0.75 ? (k - 0.75) * 0.018 : 0);
      const lean = 1.15 - k * 1.05;
      const long = 0.0034 + random() * 0.0025;
      c.strokeStyle = `rgb(24 14 10 / ${0.25 + random() * 0.4})`;
      c.lineWidth = 0.00022 + random() * 0.00016;
      c.beginPath();
      c.moveTo(s * x, y);
      c.lineTo(s * (x + Math.cos(lean) * long), y + Math.sin(lean) * long * 0.7);
      c.stroke();
    }
  }
  // Scalp: dark under the hair, with a soft edge and fine short hairs along it.
  const line = (x: number) => hairline(x / HEAD.w) * HEAD.h;
  c.fillStyle = "#0b0706";
  c.filter = `blur(${size / 170}px)`;
  c.beginPath();
  c.moveTo(-0.1, 0.2);
  for (let k = -1; k <= 1.001; k += 0.04) c.lineTo(k * HEAD.w, line(k * HEAD.w) + 0.0015);
  c.lineTo(0.1, 0.2);
  c.fill();
  c.filter = "none";
  for (let i = 0; i < 1500; i++) {
    const x = (random() * 2 - 1) * 0.07;
    const y = line(x) + (random() - 0.62) * 0.006;
    const long = 0.004 + random() * 0.006;
    c.strokeStyle = `rgb(14 9 7 / ${0.25 + random() * 0.45})`;
    c.lineWidth = 0.00016 + random() * 0.00014;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.sign(x) * long * 0.4, y + long * 0.7, x + Math.sign(x) * long, y + long * 0.75);
    c.stroke();
  }
  // Two small marks she has.
  for (const [x, y, r] of [[0.0335, 0.036, 0.00055], [-0.0375, -0.026, 0.0004]]) {
    c.fillStyle = "rgb(72 36 26 / 0.75)";
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  return canvas;
}

function paintEye() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.translate(128, 128);
  c.fillStyle = "#e4dad2";
  c.fillRect(-128, -128, 256, 256);
  const iris = c.createRadialGradient(0, 0, 14, 0, 0, 57);
  iris.addColorStop(0, "#20110b");
  iris.addColorStop(0.55, "#4a2a1a");
  iris.addColorStop(0.85, "#321a10");
  iris.addColorStop(1, "#120a07");
  c.fillStyle = iris;
  c.beginPath();
  c.arc(0, 0, 57, 0, 7);
  c.fill();
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU;
    c.strokeStyle = i % 2 ? "rgb(120 74 46 / 0.35)" : "rgb(20 10 6 / 0.35)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
    c.lineTo(Math.cos(a + 0.05) * 50, Math.sin(a + 0.05) * 50);
    c.stroke();
  }
  c.fillStyle = "#050303";
  c.beginPath();
  c.arc(0, 0, 22, 0, 7);
  c.fill();
  return canvas;
}

/** Her hair as separate strands: parted in the middle, combed behind the ears, long over her right shoulder. */
function comb(count: number, random: () => number) {
  const SEG = 18;
  const position = new Float32Array(count * (SEG + 1) * 6);
  const normal = new Float32Array(position.length);
  const color = new Float32Array(position.length);
  const index: number[] = [];
  const spread = (n: number) => (random() + random() - 1) * n;
  const dir = new THREE.Vector3();
  const root = new THREE.Vector3();
  const tuck = new THREE.Vector3();
  let at = 0;
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 1 : -1;
    const front = random() < 0.45;
    const q = random();
    if (front) {
      const x = 0.004 + q * 0.86;
      const y = hairline(x) + spread(0.035);
      root.set(s * x, y, Math.sqrt(Math.max(0.02, 1 - x * x - y * y)));
    } else {
      const a = 0.72 - q * 2.5;
      root.set(s * (0.001 + random() * 0.02), Math.cos(a), Math.sin(a));
    }
    root.normalize();
    // Front strands go forward over one shoulder, the others down the back.
    const back = front ? q * 0.4 : 0.15 + q * 0.85;
    tuck.set(s * (1 - back * 0.25), 0.06 - back * 0.4 + spread(0.1), -0.22 - back * 0.75).normalize();
    const layer = random();
    const path: THREE.Vector3[] = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      dir.copy(root).lerp(tuck, t).normalize();
      const p = skull(dir);
      const puff = 0.0035 + (0.009 + layer * 0.009) * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5) * (0.65 + 0.5 * Math.max(0, dir.y));
      path.push(p.addScaledVector(dir, puff));
    }
    const forward = s < 0 && random() < 0.8 && back < 0.8;
    const end = 0.36 + Math.sqrt(random()) * 0.12;
    if (forward) {
      const x = -0.1 + spread(0.03);
      path.push(new THREE.Vector3(-0.092 + spread(0.01), -0.1, -0.018 + spread(0.022)), new THREE.Vector3(x - 0.006, -0.175, 0.062 + spread(0.03)), new THREE.Vector3(x + 0.004, -0.28, 0.122 + layer * 0.02), new THREE.Vector3(x * 0.92 + spread(0.012), -end, 0.13 + layer * 0.018 + spread(0.01)));
    } else {
      const x = s * random() * 0.1;
      path.push(new THREE.Vector3(s * (0.09 - back * 0.03) + spread(0.012), -0.1, -0.075 - back * 0.03 + spread(0.02)), new THREE.Vector3(x + s * 0.012, -0.185, -0.12 - layer * 0.02), new THREE.Vector3(x, -0.29, -0.158 - layer * 0.02), new THREE.Vector3(x * 0.85, -end, -0.17 - layer * 0.018));
    }
    const curve = new THREE.CatmullRomCurve3(path);
    const wide = 0.0004 + random() * 0.0006;
    const stray = random() < 0.05 ? 0.006 : 0;
    const wave = random() * TAU;
    const shade = 0.5 + random() * 0.9;
    const warm = random() < 0.18 ? 1.5 : 1;
    for (let k = 0; k <= SEG; k++) {
      const t = k / SEG;
      const p = curve.getPoint(t);
      const way = curve.getTangent(t);
      p.x += Math.sin(wave + t * 7) * (0.0022 + stray) * t;
      p.z += Math.cos(wave * 1.7 + t * 6) * (0.0022 + stray) * t;
      p.y += stray * Math.sin(Math.min(1, t * 3) * Math.PI) * 0.7;
      // Outward from the middle of the hair, so all strands together catch light like one soft body.
      dir.set(p.x, Math.max(0, p.y) * 0.9, p.z + (p.y < -0.1 ? (p.z > 0 ? -0.02 : 0.02) : 0)).normalize();
      dir.x += spread(0.25);
      dir.normalize();
      const flat = new THREE.Vector3().crossVectors(way, dir).normalize().multiplyScalar(wide * (t > 0.9 ? (1 - t) * 10 : 1));
      for (const e of [-1, 1]) {
        position.set([p.x + flat.x * e, p.y + flat.y * e, p.z + flat.z * e], at);
        normal.set([dir.x, dir.y, dir.z], at);
        color.set([0.016 * shade * warm, 0.0105 * shade, 0.0085 * shade], at);
        at += 3;
      }
      if (k < SEG) {
        const n = (i * (SEG + 1) + k) * 2;
        index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setIndex(index);
  return g;
}

export interface Sitter {
  group: THREE.Group;
  /** Moves her to a time in seconds. `look` is where the visitor is, from -1 (her right) to 1. */
  pose: (time: number, look: number) => void;
  dispose: () => void;
}

/** `simple` uses fewer strands and a coarser head, for phones. `ready` is called when a cloth scan has loaded. */
export function createSitter(simple = false, ready: () => void = () => {}): Sitter {
  const group = new THREE.Group();
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    trash.push(x);
    return x;
  };
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paint = (options: THREE.MeshPhysicalMaterialParameters) => keep(new THREE.MeshPhysicalMaterial(options));
  const loader = new THREE.TextureLoader();
  /** A scanned weave; `size` is the width of one tile in metres. */
  const weave = (file: string, size: number) => {
    const t = keep(loader.load(`/gallery/${file}-normal.jpg`, ready));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(1 / size);
    t.anisotropy = 8;
    return t;
  };
  const drawing = (canvas: HTMLCanvasElement) => {
    const t = keep(new THREE.CanvasTexture(canvas));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  const wool = weave("wool", 0.14);
  const jersey = weave("jersey", 0.1);
  const navy = paint({ color: "#161f3b", roughness: 0.9, normalMap: wool, normalScale: new THREE.Vector2(0.7, 0.7), sheen: 0.35, sheenColor: new THREE.Color("#3f4d78"), sheenRoughness: 0.55, side: THREE.DoubleSide });
  const lining = paint({ color: "#0e1427", roughness: 0.9, normalMap: wool });
  const white = paint({ color: "#e6e3dd", roughness: 0.92, normalMap: jersey, normalScale: new THREE.Vector2(0.6, 0.6) });
  const black = paint({ color: "#121316", roughness: 0.92, normalMap: wool, normalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.25, sheenColor: new THREE.Color("#4a4e58"), sheenRoughness: 0.6 });
  const mesh = paint({ color: "#111214", roughness: 0.85, normalMap: jersey, normalScale: new THREE.Vector2(1.2, 1.2) });
  const rubber = paint({ color: "#0b0b0c", roughness: 0.6 });
  const yellow = paint({ color: "#f2c318", roughness: 0.5 });
  const blue = paint({ color: "#1f5fd0", roughness: 0.5 });
  const lace = paint({ color: "#1b1c1f", roughness: 0.8 });
  const skin = paint({ color: "#c38d6b", roughness: 0.56, sheen: 0.25, sheenColor: new THREE.Color("#e08a68"), sheenRoughness: 0.45 });
  const nail = paint({ color: "#d49a86", roughness: 0.25, clearcoat: 0.6 });
  const gold = paint({ color: "#d9a850", metalness: 1, roughness: 0.25 });
  const slate = paint({ color: "#1f262e", roughness: 0.42, specularIntensity: 0.6 });
  const metal = paint({ color: "#26282c", metalness: 0.75, roughness: 0.34 });
  const horn = paint({ color: "#0b0d14", roughness: 0.3, clearcoat: 0.5 });

  const add = (to: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const m = new THREE.Mesh(keep(geometry), material);
    m.castShadow = m.receiveShadow = true;
    to.add(m);
    return m;
  };
  const ball = (to: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
    const m = add(to, new THREE.SphereGeometry(1, 32, 24), material);
    m.position.set(x, y, z);
    m.scale.set(rx, ry, rz);
    return m;
  };
  const tube = (to: THREE.Object3D, material: THREE.Material, r: number, points: [number, number, number][], closed = false) =>
    add(to, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed), points.length * 8, r, 8, closed), material);

  /* Legs: trousers with a pressed crease, folds at the hip and knee, and a break over the shoe. */
  const trouser =
    (s: number): Folds =>
    (a, t) => {
      const turn = Math.atan2(Math.sin(a), Math.cos(a));
      let d = 0.0035 * near(turn, 0, 0.16) * THREE.MathUtils.smoothstep(t, 0.3, 0.5);
      d += 0.0026 * near(t, 0.07, 0.07) * Math.sin(t * 150 + turn * 2.4 * s);
      d += 0.0028 * near(t, 0.49, 0.055) * Math.sin(t * 170 + Math.abs(turn) * 2.2) * (0.35 + 0.65 * Math.abs(Math.sin(turn / 2)));
      d += 0.0026 * near(t, 0.72, 0.16) * Math.sin(t * 46 + turn * 2 + s);
      d += 0.0022 * near(t, 0.95, 0.04) * Math.sin(t * 110 + turn * 1.6);
      return d;
    };
  for (const s of [-1, 1]) {
    add(group, loft([[s * 0.083, 0.572, -0.13, 0.092, 0.08], [s * 0.088, 0.577, 0.04, 0.089, 0.079], [s * 0.092, 0.572, 0.22, 0.077, 0.071], [s * 0.095, 0.55, 0.345, 0.067, 0.064], [s * 0.097, 0.485, 0.4, 0.06, 0.06], [s * 0.099, 0.35, 0.398, 0.057, 0.062], [s * 0.101, 0.21, 0.39, 0.052, 0.058], [s * 0.104, 0.072, 0.39, 0.052, 0.068]], { along: 130, around: 56, folds: trouser(s) }), black);

    // Sports shoe: knitted upper, laces, and a black sole with a yellow and a blue line around it.
    const shoe = new THREE.Group();
    shoe.position.set(s * 0.106, 0, 0.45);
    shoe.rotation.y = s * 0.09;
    group.add(shoe);
    const sole = (grow: number, from: number, tall: number, material: THREE.Material, bevel = 0) => {
      const out: THREE.Vector2[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * TAU;
        const z = Math.sin(a) * (0.138 + grow);
        const k = z / 0.138;
        const half = 0.0385 + 0.0065 * near(k, 0.42, 0.5) - 0.004 * near(k, -0.25, 0.3) + grow;
        out.push(new THREE.Vector2(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * half - s * 0.004 * near(k, 0.8, 0.5), -z));
      }
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(out), { depth: tall, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 1 });
      const m = add(shoe, g, material);
      m.rotation.x = -Math.PI / 2;
      m.position.y = from;
      // The toe curves up.
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.012 * Math.max(0, (-p.getY(i) - 0.07) / 0.068) ** 2);
      g.computeVertexNormals();
    };
    sole(0, 0.004, 0.022, rubber, 0.004);
    sole(0.0013, 0.0145, 0.0032, blue);
    sole(0.0015, 0.0196, 0.0032, yellow);
    add(shoe, loft([[0, 0.05, -0.132, 0.018, 0.02], [0, 0.062, -0.115, 0.031, 0.036], [0, 0.066, -0.07, 0.036, 0.042], [0, 0.058, -0.01, 0.0375, 0.036], [0, 0.047, 0.05, 0.041, 0.027], [-s * 0.002, 0.041, 0.098, 0.038, 0.019], [-s * 0.004, 0.039, 0.126, 0.026, 0.0115], [-s * 0.004, 0.039, 0.136, 0.012, 0.006]], { along: 60, around: 40 }), mesh);
    // Toe guard, tongue, collar and heel tab.
    add(shoe, loft([[0, 0.037, 0.07, 0.0415, 0.011], [-s * 0.003, 0.04, 0.104, 0.034, 0.011], [-s * 0.004, 0.044, 0.126, 0.018, 0.006], [-s * 0.004, 0.044, 0.133, 0.005, 0.003]], { along: 24 }), rubber);
    add(shoe, loft([[0, 0.071, 0.035, 0.017, 0.006], [0, 0.092, -0.015, 0.019, 0.007], [0, 0.118, -0.045, 0.019, 0.006]], { along: 20 }), mesh);
    tube(shoe, lace, 0.006, Array.from({ length: 14 }, (_, i): [number, number, number] => [Math.sin((i / 14) * TAU) * 0.033, 0.1 + Math.cos((i / 14) * TAU) * 0.004, -0.076 + Math.cos((i / 14) * TAU) * 0.042]), true);
    add(shoe, loft([[0, 0.05, -0.139, 0.012, 0.004], [0, 0.1, -0.128, 0.01, 0.004]], { along: 10 }), yellow).scale.set(0.8, 1, 1);
    for (let i = 0; i < 5; i++) {
      const z = 0.044 - i * 0.0165;
      const y = 0.0775 + i * 0.0068;
      for (const k of [-1, 1]) tube(shoe, lace, 0.0022, [[k * 0.021, y - 0.006, z], [k * 0.008, y + 0.0015, z - 0.004], [-k * 0.012, y + 0.004, z - 0.011], [-k * 0.02, y + 0.001, z - 0.0165]]);
    }
    for (const k of [-1, 1]) tube(shoe, lace, 0.0021, [[0, 0.108, -0.03], [k * 0.014, 0.115, -0.018], [k * 0.026, 0.105, -0.008], [k * 0.02, 0.099, -0.02], [0, 0.107, -0.03]]);
  }

  /* Upper body, which breathes and leans a little. */
  const body = new THREE.Group();
  body.position.set(0, 0.56, -0.05);
  group.add(body);
  ball(body, black, 0, 0.02, 0, 0.17, 0.085, 0.138);
  add(
    body,
    loft([[0, 0.045, 0, 0.165, 0.124], [0, 0.09, 0.004, 0.162, 0.122], [0, 0.18, 0.012, 0.15, 0.113], [0, 0.29, 0.024, 0.16, 0.125], [0, 0.37, 0.03, 0.168, 0.131], [0, 0.44, 0.026, 0.165, 0.106], [0, 0.492, 0.016, 0.128, 0.08], [0, 0.522, 0.013, 0.074, 0.058]], {
      along: 110,
      around: 90,
      folds: (a, t) => {
        const turn = Math.atan2(Math.sin(a), Math.cos(a));
        return 0.0034 * near(t, 0.16, 0.14) * Math.sin(t * 78 + turn * 3) + 0.0022 * near(t, 0.45, 0.16) * Math.sin(turn * 9 + t * 30) + 0.0014 * Math.sin(turn * 14 + t * 9) * near(t, 0.75, 0.15);
      },
    }),
    white,
  );
  tube(body, white, 0.0042, Array.from({ length: 16 }, (_, i): [number, number, number] => [Math.sin((i / 16) * TAU) * 0.079, 0.518 - Math.cos((i / 16) * TAU) * 0.012, 0.014 + Math.cos((i / 16) * TAU) * 0.062]), true);

  // The blazer hangs open: rings start at the front, so the gap is around zero turns.
  const coat: Ring[] = [[0, -0.055, -0.008, 0.2, 0.156], [0, 0.04, -0.004, 0.188, 0.144], [0, 0.18, 0.004, 0.168, 0.129], [0, 0.29, 0.016, 0.175, 0.139], [0, 0.37, 0.022, 0.183, 0.142], [0, 0.44, 0.02, 0.184, 0.118], [0, 0.503, 0.008, 0.142, 0.089], [0, 0.542, -0.002, 0.08, 0.063]];
  const drape: Folds = (a, t) => {
    const out = 0.0024 * near(t, 0.38, 0.13) * Math.sin(t * 95 + Math.sin(a) * 5) * (0.4 + 0.6 * Math.abs(Math.sin(a)));
    return out + 0.0055 * near(t, 0.06, 0.13) * Math.sin(a * 5 + 1) + 0.003 * near(t, 0.68, 0.1) * Math.sin(t * 70 + a * 3);
  };
  add(body, loft(coat, { along: 120, around: 110, from: 0.1, to: 0.9, folds: drape }), navy);
  add(body, loft(coat.map(([x, y, z, w, d]): Ring => [x, y, z, w - 0.004, d! - 0.004]), { along: 60, around: 60, from: 0.102, to: 0.898, folds: drape }), lining).material.side = THREE.BackSide;
  for (const s of [-1, 1]) {
    // Turned edge, lapel and collar with the notch between them.
    add(body, loft([[s * 0.124, -0.054, 0.122, 0.007, 0.005], [s * 0.115, 0.08, 0.117, 0.007, 0.005], [s * 0.104, 0.2, 0.111, 0.007, 0.005]], { along: 40, around: 16 }), navy);
    add(body, loft([[s * 0.103, 0.185, 0.112, 0.006, 0.005], [s * 0.112, 0.25, 0.128, 0.022, 0.0055], [s * 0.12, 0.33, 0.139, 0.037, 0.006], [s * 0.118, 0.392, 0.132, 0.046, 0.006], [s * 0.103, 0.425, 0.118, 0.035, 0.0055]], { along: 50, around: 28 }), navy);
    add(body, loft([[s * 0.112, 0.432, 0.116, 0.03, 0.006], [s * 0.092, 0.468, 0.094, 0.03, 0.007], [s * 0.076, 0.51, 0.05, 0.022, 0.009], [s * 0.066, 0.545, 0.0, 0.014, 0.012], [s * 0.034, 0.556, -0.05, 0.02, 0.012], [0, 0.557, -0.064, 0.02, 0.012]], { along: 50, around: 24 }), navy);
    // Pocket flap.
    const flap = add(body, new THREE.BoxGeometry(0.085, 0.034, 0.004), navy);
    flap.position.set(s * 0.166, 0.055, 0.08);
    flap.rotation.y = s * 0.92;
  }
  for (const y of [0.165, 0.075]) {
    const button = add(body, new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 28), horn);
    button.position.set(0.112, y, 0.123);
    button.rotation.set(Math.PI / 2, 0, -0.5);
  }
  const welt = add(body, new THREE.BoxGeometry(0.062, 0.013, 0.004), navy);
  welt.position.set(0.15, 0.315, 0.1);
  welt.rotation.set(0, 0.85, 0.08);

  // Neck.
  add(body, loft([[0, 0.485, 0.01, 0.074, 0.05], [0, 0.525, 0.012, 0.049, 0.045], [0, 0.565, 0.018, 0.042, 0.043], [0, 0.62, 0.026, 0.043, 0.048]], { along: 40, around: 48, folds: (a, t) => 0.0024 * near(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - (0.25 + t * 1.5), 0, 0.16) * (1 - t) }), skin);

  /* Arms reach the keyboard; each hand types on its own. */
  const hands: { hand: THREE.Group; tips: THREE.Object3D[] }[] = [];
  for (const s of [-1, 1]) {
    add(
      body,
      loft([[s * 0.07, 0.464, 0.004, 0.046, 0.055], [s * 0.128, 0.457, 0.005, 0.05, 0.058], [s * 0.171, 0.425, 0.005, 0.05, 0.057], [s * 0.197, 0.362, 0.006, 0.047, 0.053], [s * 0.219, 0.27, 0.014, 0.043, 0.046], [s * 0.23, 0.19, 0.05, 0.044, 0.045], [s * 0.196, 0.155, 0.14, 0.041, 0.04], [s * 0.145, 0.15, 0.222, 0.036, 0.034], [s * 0.124, 0.15, 0.256, 0.034, 0.032]], {
        along: 150,
        around: 48,
        folds: (a, t) => {
          const elbow = 0.0036 * near(t, 0.57, 0.1) * Math.sin(t * 118 + a * 1.2) * (0.45 + 0.55 * Math.cos(a - s * 0.6));
          return elbow + 0.0014 * near(t, 0.3, 0.12) * Math.sin(t * 60 + a * 2 * s) + 0.0016 * near(t, 0.88, 0.09) * Math.sin(t * 130 + a);
        },
      }),
      navy,
    );
    for (let i = 0; i < 3; i++) ball(body, horn, s * (0.165 - i * 0.009), 0.143 + 0.002 * i, 0.232 + i * 0.0085, 0.0042, 0.0042, 0.0042);
    const hand = new THREE.Group();
    hand.position.set(s * 0.112, 0.146, 0.272);
    hand.rotation.y = -s * 0.42;
    body.add(hand);
    add(hand, loft([[0, 0.004, -0.03, 0.024, 0.02], [0, 0.003, 0.0, 0.025, 0.0185], [0, 0.002, 0.028, 0.034, 0.0155], [0, -0.001, 0.056, 0.0345, 0.012], [0, -0.003, 0.066, 0.029, 0.008]], { along: 30 }), skin);
    const tips = [-1.5, -0.5, 0.5, 1.5].map((k) => {
      const finger = new THREE.Group();
      const long = 1 - 0.09 * Math.abs(k + s * 0.5);
      finger.position.set(k * 0.0168, 0, 0.061 - Math.abs(k) * 0.003);
      finger.rotation.y = k * 0.05;
      hand.add(finger);
      add(finger, loft([[0, -0.001, -0.006, 0.0082, 0.0085], [0, 0.0035, 0.014 * long, 0.0076, 0.0076], [0, 0.001, 0.028 * long, 0.0074, 0.0072], [0, -0.0075, 0.041 * long, 0.0066, 0.0064], [0, -0.0145, 0.049 * long, 0.004, 0.0044]], { along: 22, around: 18 }), skin);
      const tip = ball(finger, nail, 0, -0.0065, 0.0475 * long, 0.0046, 0.0022, 0.0056);
      tip.rotation.x = 0.75;
      return finger;
    });
    add(hand, loft([[-s * 0.021, -0.003, 0.004, 0.0105, 0.011], [-s * 0.035, -0.006, 0.026, 0.0092, 0.0095], [-s * 0.04, -0.012, 0.045, 0.0078, 0.0076], [-s * 0.039, -0.015, 0.056, 0.0045, 0.0045]], { along: 22, around: 18 }), skin);
    hands.push({ hand, tips });
  }

  /* Laptop on her lap. */
  const laptop = new THREE.Group();
  laptop.position.set(0, 0.668, 0.29);
  group.add(laptop);
  add(laptop, new THREE.BoxGeometry(0.33, 0.013, 0.225), metal).rotation.x = 0.03;
  const lid = new THREE.Group();
  lid.position.set(0, 0.008, 0.112);
  lid.rotation.x = 0.34;
  laptop.add(lid);
  add(lid, new THREE.BoxGeometry(0.33, 0.212, 0.007), metal).position.y = 0.106;
  const glass = add(lid, new THREE.PlaneGeometry(0.31, 0.19), keep(new THREE.MeshBasicMaterial({ color: "#a9c6ee" })));
  glass.position.set(0, 0.108, -0.0042);
  glass.rotation.y = Math.PI;
  glass.castShadow = false;
  add(lid, new THREE.CircleGeometry(0.014, 32), paint({ color: "#c9ced6", metalness: 0.9, roughness: 0.2 })).position.set(0, 0.112, 0.004);

  /* Head. */
  const head = new THREE.Group();
  head.position.set(0, 0.67, 0.04);
  body.add(head);
  const ground = new THREE.SphereGeometry(1, simple ? 180 : 320, simple ? 130 : 230);
  const at = ground.attributes.position;
  const flat = ground.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    // Bring most of the grid to the face, where the detail is.
    v.fromBufferAttribute(at, i).normalize();
    const down = Math.acos(v.y);
    const turn = Math.atan2(v.x, v.z);
    v.setFromSphericalCoords(1, down + 0.32 * Math.sin(2 * down), turn - 0.62 * Math.sin(turn));
    const p = skull(v);
    at.setXYZ(i, p.x, p.y, p.z);
    // Behind the ears the picture only holds plain skin, so squeeze the uv to its edge there.
    flat.setXY(i, v.z > 0 ? THREE.MathUtils.clamp(0.5 + p.x / 2 / HEAD.w, 0.002, 0.998) : v.x > 0 ? 0.998 : 0.002, 0.5 + p.y / 2 / HEAD.h);
  }
  ground.computeVertexNormals();
  const complexion = drawing(paintSkin(simple ? 1024 : 2048, random));
  add(head, ground, paint({ map: complexion, bumpMap: complexion, bumpScale: 0.6, roughness: 0.6, specularIntensity: 0.75, sheen: 0.2, sheenColor: new THREE.Color("#e08a68"), sheenRoughness: 0.45 }));

  // Eyes: a ball each, and lids that slide over it.
  const eyes: { ball: THREE.Mesh; upper: THREE.Group }[] = [];
  const iris = paint({ map: drawing(paintEye()), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 });
  const lidSkin = paint({ color: "#9c6a4e", roughness: 0.55, side: THREE.DoubleSide });
  const lash = paint({ color: "#050303", roughness: 1, specularIntensity: 0 });
  for (const s of [-1, 1]) {
    const socket = new THREE.Group();
    socket.position.set(s * EYE.x, EYE.y, EYE.z);
    socket.rotation.set(0, s * 0.13, s * 0.06);
    head.add(socket);
    const g = new THREE.SphereGeometry(EYE.r, 40, 30);
    const [p, uv] = [g.attributes.position, g.attributes.uv];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) > 0 ? 0.5 + p.getX(i) / 2.2 / EYE.r : 0.01, 0.5 + p.getY(i) / 2.2 / EYE.r);
    const eyeball = add(socket, g, iris);
    eyeball.castShadow = false;
    const shell = EYE.r * 1.075;
    const upper = new THREE.Group();
    socket.add(upper);
    add(upper, new THREE.SphereGeometry(shell, 40, 16, 0, TAU, 0, Math.PI / 2), lidSkin).castShadow = false;
    const line = add(upper, new THREE.TorusGeometry(shell * 1.005, 0.00062, 6, 40, Math.PI), lash);
    line.rotation.x = Math.PI / 2;
    for (let i = 0; i < 26; i++) {
      const a = 0.35 + (i / 25) * 2.45;
      const x = Math.cos(a) * shell;
      const z = Math.sin(a) * shell;
      tube(upper, lash, 0.00017, [[x, 0, z], [x * 1.09, -0.0002, z * 1.14], [x * 1.17, 0.0022, z * 1.24]]).castShadow = false;
    }
    const lower = add(socket, new THREE.SphereGeometry(shell * 0.995, 40, 16, 0, TAU, Math.PI / 2, Math.PI / 2), lidSkin);
    lower.rotation.x = 0.24;
    lower.castShadow = false;
    eyes.push({ ball: eyeball, upper });
  }

  for (const s of [-1, 1]) {
    // Ear with a rim and a hollow, and a flower stud.
    const ear = new THREE.Group();
    ear.position.set(s * 0.0765, -0.012, -0.008);
    ear.rotation.set(0.12, s * 0.45, -s * 0.12);
    head.add(ear);
    ball(ear, skin, 0, 0, 0, 0.0065, 0.0255, 0.0155);
    tube(ear, skin, 0.0032, [[s * 0.004, -0.018, 0.004], [s * 0.0055, -0.006, -0.012], [s * 0.006, 0.012, -0.0145], [s * 0.006, 0.0245, -0.005], [s * 0.005, 0.021, 0.008], [s * 0.004, 0.008, 0.011]]);
    ball(ear, skin, s * 0.002, -0.0225, 0.004, 0.0055, 0.0075, 0.0075);
    for (let k = 0; k < 7; k++) {
      const a = (k / 6) * TAU;
      const r = k === 6 ? 0 : 0.0036;
      ball(ear, gold, s * 0.0078, -0.0225 + Math.sin(a) * r, 0.005 + Math.cos(a) * r, 0.0021, 0.0021, 0.0021);
    }
  }

  // Glasses: large, softly squared.
  const glasses = new THREE.Group();
  glasses.position.set(0, -0.006, 0.0985);
  glasses.rotation.x = 0.07;
  head.add(glasses);
  const lens = paint({ color: "#e8f0fa", transparent: true, opacity: 0.05, roughness: 0.1, envMapIntensity: 0.15, specularIntensity: 0.3, depthWrite: false });
  const bend = (x: number) => -((x / 0.075) ** 2) * 0.017;
  for (const s of [-1, 1]) {
    const rim = Array.from({ length: 48 }, (_, i): [number, number, number] => {
      const a = (i / 48) * TAU;
      const soft = (n: number) => Math.sign(n) * Math.abs(n) ** 0.8;
      const x = s * (0.0345 + soft(Math.cos(a)) * 0.0272 * (1 + 0.05 * Math.sin(a)));
      return [x, soft(Math.sin(a)) * 0.0226, bend(x)];
    });
    tube(glasses, slate, 0.0015, rim, true);
    const pane = add(glasses, new THREE.CircleGeometry(1, 40), lens);
    pane.scale.set(0.0268, 0.0222, 1);
    pane.position.set(s * 0.0345, 0, bend(0.0345) - 0.0005);
    pane.rotation.y = s * 0.2;
    pane.castShadow = false;
    tube(glasses, slate, 0.0015, [[s * 0.0605, 0.0125, bend(0.0605)], [s * 0.0705, 0.013, -0.02], [s * 0.078, 0.011, -0.06], [s * 0.0795, 0.008, -0.105]]);
  }
  tube(glasses, slate, 0.0013, [[-0.0082, 0.005, 0], [0, 0.0082, 0.0014], [0.0082, 0.005, 0]]);

  // Under the strands lies a dark body of hair, so no skin shows through; it also casts the shadow.
  const under = paint({ color: "#070505", roughness: 0.75, side: THREE.DoubleSide });
  const cap = new THREE.SphereGeometry(1, 160, 110);
  const hairAt = cap.attributes.position;
  for (let i = 0; i < hairAt.count; i++) {
    v.fromBufferAttribute(hairAt, i).normalize();
    const line = hairline(v.x) + 0.035;
    const over = THREE.MathUtils.smoothstep(v.y - line, 0, 0.12);
    const back = THREE.MathUtils.smoothstep(-v.z, 0.05, 0.25) * THREE.MathUtils.smoothstep(v.y, -0.7, -0.5);
    const p = skull(v).multiplyScalar(0.95 + (0.115 - 0.06 * near(v.x, 0, 0.16)) * Math.max(over, back));
    hairAt.setXYZ(i, p.x, p.y, p.z);
  }
  cap.computeVertexNormals();
  add(head, cap, under);
  add(head, loft([[0, 0.0, -0.06, 0.07, 0.04], [0, -0.09, -0.085, 0.078, 0.03], [0, -0.19, -0.128, 0.086, 0.018], [0, -0.3, -0.163, 0.078, 0.012], [0, -0.4, -0.172, 0.06, 0.006]]), under);
  add(head, loft([[-0.082, -0.05, -0.03, 0.005, 0.014], [-0.092, -0.11, -0.012, 0.006, 0.012], [-0.106, -0.18, 0.058, 0.012, 0.007], [-0.098, -0.28, 0.12, 0.017, 0.004], [-0.09, -0.36, 0.13, 0.008, 0.002]]), under);
  const strands = add(head, comb(simple ? 3000 : 8500, random), paint({ vertexColors: true, roughness: 0.46, specularIntensity: 0.7, side: THREE.DoubleSide }));
  strands.castShadow = false;

  const pose = (time: number, look: number) => {
    // Most of the time she reads the screen; now and then she looks up at the visitor.
    const cycle = time % 13;
    const up = THREE.MathUtils.smoothstep(cycle, 7.6, 8.8) * (1 - THREE.MathUtils.smoothstep(cycle, 11.4, 12.5));
    const breath = Math.sin(time * 1.5);
    body.rotation.x = 0.06 - up * 0.03 + breath * 0.004;
    body.scale.setScalar(1 + breath * 0.0018);
    head.rotation.set(0.25 - up * 0.27 + Math.sin(time * 0.7) * 0.012, up * look * 0.5 + (1 - up) * Math.sin(time * 0.43) * 0.06, Math.sin(time * 0.31) * 0.02 + up * 0.03);
    const busy = 1 - up * 0.85;
    hands.forEach(({ hand, tips }, i) => {
      hand.position.x = (i ? 1 : -1) * 0.112 + Math.sin(time * 1.9 + i * 2) * 0.006 * busy;
      tips.forEach((tip, k) => {
        tip.rotation.x = Math.max(0, Math.sin(time * (9 + i) + k * 2.1 + i)) * 0.24 * busy;
      });
    });
    const open = Math.min(1, Math.abs((time % 3.9) - 0.12) / 0.1);
    const read = (1 - up) * 0.2;
    eyes.forEach(({ ball: eyeball, upper }, i) => {
      eyeball.rotation.set(0.03 + read, up * look * 0.18 - (i ? 0.13 : -0.13) + (1 - up) * Math.sin(time * 1.1) * 0.07, 0);
      upper.rotation.x = -(0.2 - read * 0.9) * open + 0.34 * (1 - open);
    });
  };
  pose(0, 0);

  return { group, pose, dispose: () => trash.forEach((x) => x.dispose()) };
}
