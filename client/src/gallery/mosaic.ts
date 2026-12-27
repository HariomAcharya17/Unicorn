import * as THREE from "three";

/*
 * Mosaics of glazed and mirrored tiles, set by hand: every tile is cut, coloured and tilted a little
 * differently. The colours and the lotus shapes follow Charmi's own mirror-work plates.
 */
const COBALT = "#27449c";
const TEAL = "#2f8f93";
const SAFFRON = "#e9a23b";
const ROSE = "#c9446f";
const BLUSH = "#f0b3bf";
const LEAF = "#2f7048";
const PLUM = "#7c2547";
const WHITE = "#f5ede4";
const MIRROR = "mirror";

type Keep = <T extends { dispose: () => void }>(x: T) => T;
type Point = [number, number];

function sheets(width: number, height: number) {
  return [0, 1, 2].map(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext("2d")!;
  });
}

export function createMosaics(lit: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial, keep: Keep, sharp: number) {
  let seed = 41;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tone = new THREE.Color();

  /** Colour, shine (green: rough, blue: metal) and height of a sheet, with one tile added at a time. */
  function setter(width: number, height: number, grout: string) {
    const [color, shine, relief] = sheets(width, height);
    color.fillStyle = grout;
    color.fillRect(0, 0, width, height);
    shine.fillStyle = "rgb(0 235 0)";
    shine.fillRect(0, 0, width, height);
    relief.fillStyle = "#000";
    relief.fillRect(0, 0, width, height);
    const path = (c: CanvasRenderingContext2D, p: Point[]) => {
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };
    return {
      color,
      shine,
      relief,
      /** `gap` is the width of the joint around the tile. */
      tile(p: Point[], paint: string, gap: number) {
        const [mx, my] = [p.reduce((n, q) => n + q[0], 0) / p.length, p.reduce((n, q) => n + q[1], 0) / p.length];
        const cut = p.map(([x, y]): Point => {
          const d = Math.hypot(x - mx, y - my) || 1;
          const k = Math.max(0.3, 1 - (gap * (0.75 + rand() * 0.6)) / d);
          return [mx + (x - mx) * k, my + (y - my) * k];
        });
        const mirror = paint === MIRROR;
        tone.set(mirror ? "#dfe3e6" : paint).offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.1, (rand() - 0.5) * (mirror ? 0.1 : 0.12));
        path(color, cut);
        color.fillStyle = `#${tone.getHexString()}`;
        color.fill();
        path(shine, cut);
        shine.fillStyle = mirror ? `rgb(0 ${12 + rand() * 26} 255)` : `rgb(0 ${50 + rand() * 40} 0)`;
        shine.fill();
        path(relief, cut);
        // A sloping fill tilts the tile, so neighbours catch the light at different moments.
        const a = rand() * Math.PI * 2;
        const r = gap * 5;
        const slope = relief.createLinearGradient(mx - Math.cos(a) * r, my - Math.sin(a) * r, mx + Math.cos(a) * r, my + Math.sin(a) * r);
        const t = 150 + rand() * 50;
        slope.addColorStop(0, `rgb(${t - 34} ${t - 34} ${t - 34})`);
        slope.addColorStop(1, `rgb(${t + 40} ${t + 40} ${t + 40})`);
        relief.fillStyle = slope;
        relief.fill();
      },
    };
  }
  function finish({ color, shine, relief }: ReturnType<typeof setter>, repeat = 1, envMap?: THREE.Texture) {
    const [map, orm, bumpMap] = [color, shine, relief].map((c) => {
      const t = keep(new THREE.CanvasTexture(c.canvas));
      t.anisotropy = sharp;
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = repeat;
      return t;
    });
    map.colorSpace = THREE.SRGBColorSpace;
    return lit(new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, bumpMap, roughness: 1, metalness: 1, bumpScale: 1.6, envMap: envMap ?? null, envMapIntensity: 0.75 }));
  }

  /** A lotus in rings of tiles, for a disc whose texture covers its bounding square. */
  function medallion(size: number) {
    const sheet = setter(size, size, "#75665f");
    const R = size / 2;
    const RINGS = 44;
    const paint = (r: number, a: number, i: number): string => {
      if (r < 0.05) return MIRROR;
      if (r < 0.115) return SAFFRON;
      const inner = 0.17 + 0.31 * Math.abs(Math.cos(a * 4)) ** 0.62;
      if (r < 0.5) {
        if (r > inner) return r > 0.455 ? LEAF : TEAL;
        if (r > inner - 0.03) return WHITE;
        const mid = Math.abs(Math.sin(a * 4));
        if (mid < 0.17 && r > 0.2 && r < 0.36) return MIRROR;
        return r < 0.25 ? BLUSH : r < 0.36 ? "#dd7793" : ROSE;
      }
      if (r < 0.522) return WHITE;
      if (r < 0.59) return i % 2 ? SAFFRON : MIRROR;
      if (r < 0.612) return WHITE;
      if (r < 0.89) {
        const outer = 0.64 + 0.245 * Math.abs(Math.cos(a * 8)) ** 0.62;
        if (r > outer) return r > 0.8 && Math.abs(Math.cos(a * 8)) < 0.16 ? MIRROR : LEAF;
        if (r > outer - 0.026) return WHITE;
        if (Math.abs(Math.sin(a * 8)) < 0.36 && r > 0.67 && r < 0.79) return MIRROR;
        return r < 0.72 ? PLUM : "#b32f4d";
      }
      if (r < 0.915) return WHITE;
      return i % 4 === 0 && r > 0.93 && r < 0.965 ? WHITE : COBALT;
    };
    for (let k = 0; k < RINGS; k++) {
      const [r0, r1] = [(k / RINGS) * R, ((k + 1) / RINGS) * R];
      // The number of tiles divides by 16, so the petals stay even.
      const n = k ? Math.max(8, Math.round((Math.PI * (r0 + r1)) / (R / RINGS) / 16) * 16) : 6;
      const turn = k % 2 ? Math.PI / n : 0;
      for (let i = 0; i < n; i++) {
        const [a, b] = [(i / n) * Math.PI * 2 + turn, ((i + 1) / n) * Math.PI * 2 + turn];
        const j = () => 1 + (rand() - 0.5) * 0.006;
        const at = (r: number, t: number): Point => [R + Math.cos(t) * r * j(), R + Math.sin(t) * r * j()];
        sheet.tile([at(r0, a), at(r1, a), at(r1, b), at(r0, b)], paint((r0 + r1) / 2 / R, (a + b) / 2, i), R / RINGS / 7);
      }
    }
    return sheet;
  }

  /** A band with mirrored diamonds between lotus buds; it repeats every `CELL` tiles. */
  function band() {
    const ROWS = 14;
    const CELL = 28;
    const T = 24;
    const sheet = setter(CELL * T, ROWS * T, "#75665f");
    const paint = (i: number, j: number): string => {
      if (j === 0 || j === ROWS - 1) return i % 2 ? SAFFRON : COBALT;
      if (j === 1 || j === ROWS - 2) return WHITE;
      const y = j - (ROWS - 1) / 2;
      const x = ((i + 0.5) % 14) - 7;
      const d = Math.abs(x) + Math.abs(y);
      const rose = Math.floor(i / 14) % 2 === 0;
      if (d < 2.1) return MIRROR;
      if (d < 4.1) return rose ? ROSE : SAFFRON;
      if (d < 5.1) return WHITE;
      const edge = 7 - Math.abs(x) + Math.abs(y);
      if (edge < 2.1) return MIRROR;
      if (edge < 3.2) return BLUSH;
      return y > 0 === rose ? TEAL : COBALT;
    };
    for (let j = 0; j < ROWS; j++)
      for (let i = 0; i < CELL; i++) {
        const w = () => (rand() - 0.5) * T * 0.1;
        const [x, y] = [i * T, j * T];
        sheet.tile([[x + w(), y + w()], [x + T + w(), y + w()], [x + T + w(), y + T + w()], [x + w(), y + T + w()]], paint(i, j), 2.6);
      }
    return sheet;
  }

  let strip: ReturnType<typeof band> | undefined;
  return {
    medallion: (size: number, envMap?: THREE.Texture) => finish(medallion(size), 1, envMap),
    /** `long` and `high` are the size of the surface, so its tiles stay square. */
    band: (long: number, high: number, envMap?: THREE.Texture) => finish((strip ??= band()), Math.max(1, Math.round(long / (high * 2))), envMap),
  };
}
