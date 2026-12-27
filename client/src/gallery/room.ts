import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { furnish } from "./furniture";
import type { Piece, Place } from "./furniture";
import { PETALS, createFlorist } from "./flowers";
import type { Bloom } from "./flowers";
import { ARCH, createGarden } from "./garden";
import { createMosaics } from "./mosaic";
import { createHologram } from "./holograms";
import type { Hologram } from "./holograms";
import { createSitter } from "./sitter";
import { rooms, stops } from "./works";
import type { Work } from "./works";

/*
 * The walk on the home page, in metres. It starts in an ivory salon, goes down a staircase and then
 * from room to room; the way forward is -z. Every room shows its works in its own way:
 * framed pictures, holograms in a studio lounge, glass easels, stone slabs, a turning stage and a
 * garden. The library is left sideways, through a sliding bookcase.
 *
 * Wall lamps are lights that every surface knows about (see `lit`), so they can be switched one by
 * one without new shaders. Three spotlights and one sun follow the visitor for the shadows.
 */

const EYE = 1.65;
/** Floor of the lower rooms, and the line on which all doors lie. */
const LOW = -3.06;
const AXIS = 6.6;
/** The library is left through a sliding bookcase to the right, so the rooms after it lie further east. */
const EAST = AXIS + 8.8;
const axis = (r: number) => (r > 2 ? EAST : AXIS);
const DOOR = { w: 2.4, h: 2.9 };
/** Back wall of the salon, and where the stairs start and end. */
const WALL = -7;
const STAIRS = [-7.7, -13.1];
const LANDING = -15.4;
/** How many lamps light the surfaces at once: the nearest ones. */
const LAMPS = 8;

/** From the door to the first work, from one to the next, and from the last to the next door. */
const PLAN = [
  { lead: 0, gap: 0, tail: 0, wide: 0, high: 5 },
  { lead: 7.4, gap: 3.4, tail: 9.4, wide: 14.4, high: 4.6 },
  { lead: 7, gap: 3.4, tail: 6, wide: 8.4, high: 5.2 },
  { lead: 12.5, gap: 3.5, tail: 5, wide: 11, high: 6.2 },
  { lead: 8.4, gap: 0, tail: 8, wide: 13, high: 5.6 },
  { lead: 7, gap: 3, tail: 9, wide: 15, high: 6 },
];
/** Where each room starts and ends. */
const ENDS: [number, number][] = [];
PLAN.forEach((p, r) => {
  const start = r === 0 ? 6 : r === 1 ? LANDING : ENDS[r - 1][1];
  ENDS.push([start, r === 0 ? LANDING : start - p.lead - (rooms[r].works.filter((w) => !w.art).length - 1) * p.gap - p.tail]);
});

/** Light of each room by day and by night: sky, reflections, spotlights, sun, exposure and bloom. */
const MOODS: { fill: [number, number]; env: [number, number]; spots: [number, number]; sun: [number, number]; bloom: number; sky: string; ground: string }[] = [
  { fill: [0.95, 0.42], env: [0.34, 0.2], spots: [9, 26], sun: [1.5, 0], bloom: 0.1, sky: "#fff3e0", ground: "#b08a5c" },
  { fill: [0.62, 0.4], env: [0.36, 0.25], spots: [0, 0], sun: [0, 0], bloom: 0.26, sky: "#fff0ea", ground: "#6b4a55" },
  { fill: [0.82, 0.55], env: [0.4, 0.28], spots: [30, 38], sun: [0, 0], bloom: 0.12, sky: "#fff2e4", ground: "#7d6656" },
  { fill: [0.92, 0.5], env: [0.46, 0.3], spots: [26, 34], sun: [0, 0], bloom: 0.18, sky: "#ffeae2", ground: "#7a5750" },
  { fill: [0.95, 0.45], env: [0.4, 0.24], spots: [24, 34], sun: [0, 0], bloom: 0.12, sky: "#fff0f2", ground: "#84688a" },
  { fill: [0.78, 0.45], env: [0.34, 0.2], spots: [5, 24], sun: [2.5, 0], bloom: 0.14, sky: "#eef2ff", ground: "#7c8a5c" },
];

const SANS = '"Geist", system-ui, sans-serif';
const damp = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);
const smooth = (k: number) => k * k * (3 - 2 * k);
const { lerp, clamp, smoothstep } = THREE.MathUtils;

function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [""];
  for (const word of text.split(" ")) {
    const next = `${lines[lines.length - 1]} ${word}`.trim();
    if (c.measureText(next).width > width && lines[lines.length - 1]) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}
function board(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  return { canvas, c: canvas.getContext("2d")! };
}
/** The bookcase that hides the passage out of the library: its wall, and where it starts and ends. */
const GATE = { x: AXIS + PLAN[2].wide / 2, from: ENDS[2][1] + 3.3, to: ENDS[2][1] + 0.3, open: 0 };
/** The turntable with the certificates. */
const STAGE = { x: EAST, z: ENDS[4][0] - PLAN[4].lead, r: 1.75 };

/** Height of the ground under the visitor. */
const ground = (x: number, z: number) => ((x < AXIS - 1.4 && z > LANDING) || z > STAIRS[0] ? 0 : LOW * clamp((STAIRS[0] - z) / (STAIRS[0] - STAIRS[1]), 0, 1));

export type Hit = { stop: number } | { lamp: number };
export interface GalleryRoom {
  /** Where the visitor is, in stops from the start. */
  walk: (stop: number) => void;
  /** Steps up to one work, or back again with null. */
  focus: (stop: number | null) => void;
  /** The work or lamp under a point of the canvas, if any. */
  pick: (x: number, y: number) => Hit | null;
  look: (x: number, y: number) => void;
  hover: (hit: Hit | null) => void;
  /** Switches one lamp. */
  toggle: (lamp: number) => void;
  /** Whether any lamp of a room is on, and switching all of them. */
  lampsOn: (room: number) => boolean;
  setLamps: (room: number, on: boolean) => void;
  setNight: (night: boolean) => void;
  setMoving: (moving: boolean) => void;
  resize: () => void;
  /** Moves everything on by `dt` seconds and draws. */
  frame: (dt: number) => void;
  dispose: () => void;
}

interface Lamp {
  at: THREE.Vector3;
  room: number;
  on: boolean;
  glow: number;
  power: number;
  tint: THREE.Color;
  shade: THREE.MeshBasicMaterial;
}
/** Something the visitor can step up to. */
interface Exhibit {
  at: THREE.Vector3;
  facing: THREE.Vector3;
  w: number;
  h: number;
}

/** Throws when the browser has no WebGL. */
export function createRoom(canvas: HTMLCanvasElement, night: boolean, moving: boolean): GalleryRoom {
  // A phone stays a phone when it is turned sideways.
  const phone = matchMedia("(max-width: 700px), (pointer: coarse) and (max-height: 500px)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);
  const detail = phone ? 720 : 1280;
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => {
    trash.push(x);
    return x;
  };

  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const around = keep(pmrem.fromScene(studio, 0.05));
  scene.environment = around.texture;
  studio.dispose();
  pmrem.dispose();

  let dark = Number(night);
  let dirty = 3;
  let clock = 8.4;

  /* ---------- Materials ---------- */

  const uLamps = { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) };
  const uTints = { value: Array.from({ length: LAMPS }, () => new THREE.Color()) };
  const uMirror = { value: null as THREE.Texture | null };
  const uScreen = { value: new THREE.Vector2(1, 1) };
  interface Extra {
    /** Bounds of the room, for soft shade where its sides meet. */
    box?: THREE.Vector4;
    /** Strength of the reflection of a polished floor. */
    mirror?: { value: number };
    /** Takes only the grain of the scan, not its colour. */
    grain?: number;
  }
  /** Lets a material receive the wall lamps. */
  function lit<T extends THREE.MeshStandardMaterial>(material: T, { box, mirror, grain }: Extra = {}) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uLamps, uTints, uMirror, uScreen, uBox: { value: box }, uShine: mirror });
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 place = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          place = instanceMatrix * place;
        #endif
        vAt = (modelMatrix * place).xyz;`,
      );
      let f = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        varying vec3 vAt;
        uniform vec4 uLamps[${LAMPS}];
        uniform vec3 uTints[${LAMPS}];
        ${box ? "uniform vec4 uBox;" : ""}
        ${mirror ? "uniform sampler2D uMirror; uniform vec2 uScreen; uniform float uShine;" : ""}`,
      );
      if (grain)
        f = f.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
          float tone = dot(diffuseColor.rgb / max(diffuse, vec3(0.001)), vec3(0.33));
          diffuseColor.rgb = diffuse * mix(1.0, tone / 0.37, ${grain.toFixed(2)});`,
        );
      f = f.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        ${box ? "vec4 gap = exp(-abs(vec4(vAt.y - uBox.x, uBox.y - vAt.y, vAt.x - uBox.z, uBox.w - vAt.x)) * 2.4); diffuseColor.rgb *= 1.0 - 0.32 * clamp(gap.x + gap.y + gap.z + gap.w - 1.0, 0.0, 1.0) - 0.12 * max(gap.x, gap.y);" : ""}
        vec3 wn = inverseTransformDirection(normal, viewMatrix);
        for (int i = 0; i < ${LAMPS}; i++) {
          if (uLamps[i].w < 0.002) continue;
          vec3 to = uLamps[i].xyz - vAt;
          float d2 = dot(to, to);
          float d = sqrt(d2);
          // A wall lamp throws its light up and down more than forwards.
          float cone = 0.55 + 0.75 * abs(to.y) / d;
          float facing = 0.12 + 0.88 * max(dot(wn, to) / d, 0.0);
          totalEmissiveRadiance += diffuseColor.rgb * uTints[i] * (uLamps[i].w * cone * facing / (0.12 + d2 * 0.9)) * (1.0 - 0.45 * metalnessFactor);
        }`,
      );
      if (mirror)
        f = f.replace(
          "#include <opaque_fragment>",
          `vec2 across = gl_FragCoord.xy / uScreen;
          vec2 bend = (normal - normalize(vNormal)).xy * 0.05;
          vec2 spot = vec2(1.0 - across.x, across.y) + vec2(-bend.x, bend.y);
          vec3 seen = (textureLod(uMirror, spot, 1.2).rgb + textureLod(uMirror, spot + vec2(0.0, 0.005), 2.2).rgb + textureLod(uMirror, spot - vec2(0.0, 0.005), 2.2).rgb) / 3.0;
          float grazing = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
          outgoingLight += min(seen, vec3(1.6)) * (0.07 + 0.75 * grazing) * (1.15 - roughnessFactor) * uShine;
          #include <opaque_fragment>`,
        );
      shader.fragmentShader = f;
    };
    material.customProgramCacheKey = () => `lit${Number(Boolean(box))}${Number(Boolean(mirror))}${grain ?? 0}`;
    return keep(material);
  }
  const loader = new THREE.TextureLoader();
  const scan = (file: string, color = false) => {
    const t = loader.load(`/gallery/${file}.jpg`, () => {
      dirty = 3;
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = sharp;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return keep(t);
  };
  const S = THREE.MeshStandardMaterial;
  const plasterColor = scan("plaster-color", true);
  const plasterNormal = scan("plaster-normal");
  const oak = { map: scan("oak-color", true), normalMap: scan("oak-normal"), roughnessMap: scan("oak-arm") };
  const grain = scan("walnut-color", true);
  /** Painted walls of one room. */
  const shell = (color: string, r: number, half: number, floor: number, high: number, x = AXIS) =>
    lit(new S({ color, map: plasterColor, normalMap: plasterNormal, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.9, envMapIntensity: 0.6 }), { box: new THREE.Vector4(floor, floor + high, x - half, x + half), grain: r === 1 ? 0.2 : 0.3 });
  const gold = lit(new S({ color: "#d3a24c", metalness: 1, roughness: 0.3, envMapIntensity: 2.2 }));
  const brass = lit(new S({ color: "#b48a4a", metalness: 0.9, roughness: 0.38, envMapIntensity: 2 }));
  const walnut = lit(new S({ map: grain, color: "#8a5a3c", roughness: 0.42, envMapIntensity: 0.9 }));
  const lacquer = lit(new S({ color: "#ead9d2", roughness: 0.36, envMapIntensity: 0.8 }));
  const hide = lit(new S({ color: "#3a2620", roughness: 0.55, envMapIntensity: 0.6 }));
  const iron = lit(new S({ color: "#7d5650", roughness: 0.38, metalness: 0.85, envMapIntensity: 1.1 }));
  const steel = lit(new S({ color: "#d3b3aa", roughness: 0.28, metalness: 1, envMapIntensity: 1.6 }));
  const stone = lit(new S({ color: "#4a2f3d", roughness: 0.38, normalMap: plasterNormal, normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 0.9 }));
  const ivory = lit(new S({ color: "#f1ebe2", roughness: 0.5, envMapIntensity: 0.7 }));
  const glass = keep(new THREE.MeshPhysicalMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.1, roughness: 0.05, envMapIntensity: 0.8, depthWrite: false }));

  /** Polished marble with soft veins, drawn once. */
  function marble(base: string, vein: string) {
    const { canvas: image, c } = board(1024, 1024);
    c.fillStyle = base;
    c.fillRect(0, 0, 1024, 1024);
    let seed = 9;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.strokeStyle = vein;
    for (let i = 0; i < 70; i++) {
      let [x, y] = [r() * 1024, r() * 1024];
      let a = 0.7 + r() * 0.5;
      c.lineWidth = 0.6 + r() ** 3 * 7;
      c.globalAlpha = 0.04 + r() * 0.16;
      c.filter = `blur(${(r() * 3).toFixed(1)}px)`;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 40; k++) {
        a += (r() - 0.5) * 0.7;
        x += Math.cos(a) * 16;
        y += Math.sin(a) * 16;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.filter = "none";
    // Joints of the tiles.
    c.globalAlpha = 0.35;
    c.lineWidth = 2;
    c.strokeRect(0, 0, 1024, 1024);
    const t = keep(new THREE.CanvasTexture(image));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = sharp;
    return t;
  }

  /* ---------- Building blocks ---------- */

  const groups = rooms.map(() => {
    const g = new THREE.Group();
    scene.add(g);
    return g;
  });
  const cube = keep(new THREE.BoxGeometry(1, 1, 1));
  const plane = keep(new THREE.PlaneGeometry(1, 1));
  const mesh = (r: number, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = shadow;
    groups[r].add(o);
    return o;
  };
  /** A block given by its limits, with its scan at true scale (`tile` metres). */
  function block(r: number, m: THREE.Material, [x0, x1]: number[], [y0, y1]: number[], [z0, z1]: number[], tile = 2.6) {
    const [w, h, d] = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
    const g = keep(new THREE.BoxGeometry(w, h, d));
    const uv = g.attributes.uv;
    const n = g.attributes.normal;
    const p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const [x, y, z] = [p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2, p.getZ(i) + (z0 + z1) / 2];
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / tile, -z / tile);
      else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / tile, y / tile);
      else uv.setXY(i, x / tile, y / tile);
    }
    return mesh(r, g, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  }
  const floors: THREE.Mesh[] = [];
  const shineHigh = { value: 1 };
  const shineLow = { value: 0 };
  function ground2(r: number, material: THREE.MeshStandardMaterial, x: number[], z: number[], y: number, tile: number) {
    const f = block(r, material, x, [y - 0.1, y], z, tile);
    f.castShadow = false;
    floors.push(f);
  }
  const dummy = new THREE.Object3D();
  /** Many copies of one shape; `at` places each. */
  function copies(r: number, g: THREE.BufferGeometry, m: THREE.Material, count: number, at: (o: THREE.Object3D, i: number) => void, shadow = false) {
    const all = new THREE.InstancedMesh(g, m, count);
    for (let i = 0; i < count; i++) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      at(dummy, i);
      dummy.updateMatrix();
      all.setMatrixAt(i, dummy.matrix);
    }
    all.castShadow = shadow;
    all.receiveShadow = true;
    all.frustumCulled = false;
    groups[r].add(all);
    return all;
  }

  /* Drawn text. */
  function print(r: number, image: HTMLCanvasElement, w: number, h: number, color = "#ffffff") {
    const map = keep(new THREE.CanvasTexture(image));
    map.anisotropy = sharp;
    const m = keep(new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false }));
    const o = new THREE.Mesh(plane, m);
    o.scale.set(w, h, 1);
    groups[r].add(o);
    return { o, m };
  }
  /** Soft shade around letters that float in front of a busy room. */
  const halo = (c: CanvasRenderingContext2D, blur: number) => {
    c.shadowColor = "rgb(0 0 0 / 0.85)";
    c.shadowBlur = blur;
  };
  /** Big lettering with its lines below; 3.5 m wide. */
  function lettering(r: number, twoLines = false, center = false) {
    const room = rooms[r];
    const { canvas: image, c } = board(1024, 700);
    c.fillStyle = "#fff";
    if (center && r < 5) halo(c, 26);
    c.textAlign = center ? "center" : "left";
    const x = center ? 512 : 10;
    let size = twoLines ? 196 : 178;
    c.letterSpacing = "-7px";
    c.font = `600 ${size}px ${SANS}`;
    const lines = twoLines ? room.heading.split(" ") : [room.heading];
    size *= Math.min(1, 980 / Math.max(...lines.map((t) => c.measureText(t).width)));
    c.font = `600 ${size}px ${SANS}`;
    lines.forEach((t, k) => c.fillText(t, x, 190 + k * size * 0.96));
    c.letterSpacing = "0px";
    c.font = `500 48px ${SANS}`;
    const top = 190 + (lines.length - 1) * size * 0.96 + 92;
    room.lines.flatMap((t) => wrap(c, t, 940)).forEach((t, k) => c.fillText(t, x + (center ? 0 : 6), top + k * 62));
    return image;
  }
  /** Title and note of a work, and the figure if there is one. */
  function caption(work: Work, width: number, center = false, withFigure = false) {
    const px = 1400 / width;
    const { canvas: image, c } = board(1400, (withFigure ? 0.74 : 0.56) * px);
    c.fillStyle = "#fff";
    if (withFigure) {
      // Holograms carry their text on a dark pane, so it reads in front of furniture and lights.
      c.fillStyle = "rgb(38 18 34 / 0.94)";
      c.beginPath();
      c.roundRect(4, 4, image.width - 8, image.height - 8, 26);
      c.fill();
      c.strokeStyle = "rgb(214 184 255 / 0.75)";
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = "#fff";
    }
    c.textAlign = center ? "center" : "left";
    const x = center ? 700 : 0;
    let size = 0.25 * px;
    c.font = `600 ${size}px ${SANS}`;
    size *= Math.min(1, 1380 / c.measureText(work.title).width);
    c.font = `600 ${size}px ${SANS}`;
    c.fillText(work.title, x, 0.27 * px);
    c.font = `500 ${0.12 * px}px ${SANS}`;
    // Long notes are set a little smaller, and only then cut at a word.
    c.font = `500 ${0.12 * px * clamp(1390 / c.measureText(work.note).width, 0.68, 1)}px ${SANS}`;
    c.fillText(wrap(c, work.note, 1390)[0], x, 0.45 * px);
    c.font = `500 ${0.12 * px}px ${SANS}`;
    if (withFigure && work.figure) c.fillText(work.figure, x, 0.65 * px, 1390);
    return { image, w: width, h: withFigure ? 0.74 : 0.56 };
  }
  const carved: { o: THREE.Mesh; m: THREE.MeshBasicMaterial; y: number; reach: number }[] = [];
  /** A small gilded line that appears softly as the visitor comes near. */
  function carve(r: number, text: string, x: number, y: number, z: number, turn = 0, color = "#7d5a22") {
    const { canvas: image, c } = board(1024, 96);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.letterSpacing = "2px";
    c.font = `500 50px ${SANS}`;
    c.fillText(text, 512, 62);
    const { o, m } = print(r, image, 2.9, 0.272, color);
    o.position.set(x, y, z);
    o.rotation.y = turn;
    carved.push({ o, m, y, reach: r === 1 || r === 4 ? 8.5 : 5.5 });
  }

  /* Lamps. */
  const lamps: Lamp[] = [];
  const switches: THREE.Mesh[] = [];
  const parts = {
    plate: keep(new THREE.CapsuleGeometry(0.036, 0.26, 6, 20)),
    knob: keep(new THREE.SphereGeometry(0.034, 24, 16)),
    stem: keep(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 12)),
    shade: keep(new THREE.CylinderGeometry(0.062, 0.04, 0.15, 28, 1, true)),
    rim: keep(new THREE.TorusGeometry(0.052, 0.006, 8, 32).rotateX(Math.PI / 2)),
    bulb: keep(new THREE.SphereGeometry(0.03, 16, 12)),
  };
  const unseen = keep(new THREE.MeshBasicMaterial());
  function lamp(r: number, x: number, y: number, z: number, turn: number, { power = 0.5, tint = "#ffb765" } = {}) {
    const g = new THREE.Group();
    const shade = keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const add = (shape: THREE.BufferGeometry, m: THREE.Material, dy: number, out: number) => {
      const o = new THREE.Mesh(shape, m);
      o.position.set(0, dy, out);
      g.add(o);
      return o;
    };
    add(parts.plate, gold, 0, 0.02);
    add(parts.knob, gold, 0, 0.1);
    add(parts.stem, gold, 0, 0.1);
    for (const s of [1, -1]) {
      add(parts.shade, shade, s * 0.13, 0.1).rotation.x = s > 0 ? 0 : Math.PI;
      add(parts.bulb, shade, s * 0.13, 0.1);
      add(parts.rim, gold, s * 0.056, 0.1);
      add(parts.rim, gold, s * 0.204, 0.1).scale.setScalar(1.18);
    }
    g.position.set(x, y, z);
    g.rotation.y = turn;
    groups[r].add(g);
    const reach = new THREE.Mesh(cube, unseen);
    reach.visible = false;
    reach.scale.set(0.4, 0.66, 0.34);
    reach.position.z = 0.12;
    reach.userData = { lamp: lamps.length, room: r };
    g.add(reach);
    switches.push(reach);
    const at = new THREE.Vector3(x + Math.sin(turn) * 0.2, y, z + Math.cos(turn) * 0.2);
    lamps.push({ at, room: r, on: true, glow: 1, power, tint: new THREE.Color(tint), shade });
  }

  /* Doors. */
  const doors: { z: number; to: number; leaves: THREE.Group[]; open: number }[] = [];
  /** A wall across the way with a framed opening. */
  function portal(r: number, m: THREE.Material, z: number, half: number, high: number, w: number, h: number) {
    const b = LOW;
    const x = axis(r);
    for (const o of [block(r, m, [x - half, x - w / 2], [b, b + high], [z, z - 0.3]), block(r, m, [x + w / 2, x + half], [b, b + high], [z, z - 0.3]), block(r, m, [x - w / 2, x + w / 2], [b + h, b + high], [z, z - 0.3])]) o.castShadow = false;
    for (const s of [-1, 1]) block(r, gold, [x + s * (w / 2 - 0.02), x + s * (w / 2 + 0.1)], [b, b + h + 0.1], [z + 0.05, z - 0.35]);
    block(r, gold, [x - w / 2 - 0.1, x + w / 2 + 0.1], [b + h, b + h + 0.12], [z + 0.05, z - 0.35]);
  }
  /** A wall across the way with a double door; `r` is the room in front of it. */
  function doorway(r: number, m: THREE.Material, leaf: THREE.Material, z: number, half: number, high: number, sign: string) {
    const b = LOW;
    const x = axis(r);
    portal(r, m, z, half, high, DOOR.w, DOOR.h);
    const leaves = [-1, 1].map((s) => {
      const hinge = new THREE.Group();
      hinge.position.set(x + s * (DOOR.w / 2 - 0.02), b, z - 0.15);
      const w = DOOR.w / 2 - 0.03;
      const add = (mat: THREE.Material, dx: number, y: number, dz: number, sx: number, sy: number, sz: number, g: THREE.BufferGeometry = cube) => {
        const o = new THREE.Mesh(g, mat);
        o.position.set(-s * dx, y, dz);
        o.scale.set(sx, sy, sz);
        hinge.add(o);
      };
      add(leaf, w / 2, DOOR.h / 2, 0, w, DOOR.h - 0.02, 0.07);
      for (const [y, h] of [[0.62, 0.8], [1.95, 1.5]]) {
        for (const k of [-1, 1]) {
          add(gold, w / 2, y + (k * h) / 2, 0.038, w * 0.7, 0.018, 0.014);
          add(gold, w / 2 + k * w * 0.35, y, 0.038, 0.018, h, 0.014);
        }
      }
      add(gold, w - 0.09, 1.1, 0.075, 0.022, 0.42, 0.022);
      groups[r].add(hinge);
      return hinge;
    });
    doors.push({ z, to: r + 1, leaves, open: 0 });
    const { canvas: image, c } = board(1024, 150);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = `600 104px ${SANS}`;
    c.letterSpacing = "-2px";
    c.fillText(sign, 512, 108);
    return print(r, image, 2.6, 0.38);
  }

  /* Works. */
  const exhibits: (Exhibit | undefined)[] = [];
  const targets: THREE.Mesh[] = [];
  const captions: (THREE.Object3D | undefined)[] = [];
  const jobs: (() => Promise<void> | void)[] = [];
  const inks: { m: THREE.MeshBasicMaterial; r: number }[] = [];
  /** A picture frame with sloping, stepped sides around an opening of w by h. */
  function moulding(w: number, h: number, wide: number) {
    const outline = (path: THREE.Path, x: number, y: number) => path.moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).lineTo(-x, -y);
    const outer = new THREE.Shape();
    outline(outer, w / 2 + wide, h / 2 + wide);
    const hole = new THREE.Path();
    outline(hole, w / 2 - 0.02, h / 2 - 0.02);
    outer.holes.push(hole);
    return keep(new THREE.ExtrudeGeometry(outer, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 4 }));
  }
  /** A stand for one work: a group that faces the visitor, with the picture at its middle. */
  function exhibit(i: number, x: number, y: number, z: number, turn: number, w: number, h: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    groups[stops[i].room].add(g);
    exhibits[i] = { at: g.position.clone(), facing: new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)), w, h };
    const add = (shape: THREE.BufferGeometry, m: THREE.Material, dx: number, dy: number, dz: number, scale?: number[]) => {
      const o = new THREE.Mesh(shape, m);
      o.position.set(dx, dy, dz);
      if (scale) o.scale.set(scale[0], scale[1], scale[2]);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
      return o;
    };
    return { g, add };
  }
  function picture(i: number, add: ReturnType<typeof exhibit>["add"], w: number, h: number, z: number, glow = 0, shape: THREE.BufferGeometry = plane) {
    const work = stops[i].work!;
    const { canvas: image, c } = work.shape >= 1 ? board(detail, detail / work.shape) : board(detail * work.shape, detail);
    c.fillStyle = "#efeae1";
    c.fillRect(0, 0, image.width, image.height);
    const map = keep(new THREE.CanvasTexture(image));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = sharp;
    const m = lit(new S({ map, roughness: 0.45, envMapIntensity: 0.35, emissiveMap: glow ? map : null, emissive: glow ? "#ffffff" : "#000000", emissiveIntensity: glow }));
    const o = add(shape, m, 0, 0, z, [w, h, 1]);
    o.castShadow = false;
    o.userData.stop = i;
    targets.push(o);
    jobs.push(async () => {
      await work.paint(c, image.width, image.height);
      map.needsUpdate = true;
      renderer.initTexture(map);
    });
  }
  const title = (i: number, g: THREE.Group, y: number, z: number, width: number, { center = false, figure = false, color = "#ffffff", x = 0 } = {}) => {
    const { image, w, h } = caption(stops[i].work!, width, center, figure);
    const { o, m } = print(stops[i].room, image, w, h, color);
    g.add(o);
    o.position.set(x, y, z);
    o.userData.stop = i;
    targets.push(o);
    captions[i] = o;
    return m;
  };
  const indexOf = (r: number, k: number) => stops.findIndex((s) => s.room === r) + 1 + k;
  /** Place of work k of a lower room: left and right in turn, angled towards the visitor. */
  const slot = (r: number, k: number, off: number) => {
    const s = k % 2 ? 1 : -1;
    return { s, x: axis(r) + s * off, z: ENDS[r][0] - PLAN[r].lead - k * PLAN[r].gap };
  };

  const mosaics = createMosaics((m) => lit(m), keep, sharp);
  const round = keep(new THREE.CircleGeometry(0.5, 96));

  /* ---------- Salon and stairs ---------- */

  const left = -9.2;
  const right = 9.6;
  {
    const H = PLAN[0].high;
    const wall = shell("#f4eee8", 0, (right - left) / 2, 0, H, (left + right) / 2);
    const arch = [AXIS - 1.35, AXIS + 1.35];
    block(0, wall, [left, arch[0]], [0, H], [WALL, WALL - 0.4]);
    block(0, wall, [arch[1], right], [0, H], [WALL, WALL - 0.4]);
    block(0, wall, arch, [3.25, H], [WALL, WALL - 0.4]);
    block(0, wall, [right, right + 0.3], [0, H], [6, WALL]);
    // Tall windows on the left, for the sun.
    for (const [z0, z1] of [[6, 3.6], [2, 0.4], [-1.2, -2.8], [-4.4, WALL]]) block(0, wall, [left - 0.3, left], [0, H], [z0, z1]);
    block(0, wall, [left - 0.3, left], [0, 0.6], [6, WALL]);
    block(0, wall, [left - 0.3, left], [4.3, H], [6, WALL]);
    for (const z of [2.8, -0.4, -3.6]) {
      block(0, ivory, [left - 0.2, left - 0.12], [0.6, 4.3], [z - 0.03, z + 0.03]);
      for (const y of [1.8, 3]) block(0, ivory, [left - 0.2, left - 0.12], [y - 0.02, y + 0.02], [z - 0.8, z + 0.8]);
    }
    block(0, ivory, [left - 0.3, right + 0.3], [H, H + 0.2], [6, WALL]);
    ground2(0, lit(new S({ ...oak, roughness: 0.75, envMap: around.texture, envMapIntensity: 0.015 }), { mirror: shineHigh }), [left, right], [6, STAIRS[0]], 0, 2.8);
    // Dado, rail and cornice with gilded lines.
    for (const [x0, x1] of [[left, arch[0] - 0.16], [arch[1] + 0.16, right]]) {
      block(0, ivory, [x0, x1], [0, 0.16], [WALL, WALL + 0.05]);
      block(0, ivory, [x0, x1], [0.16, 0.86], [WALL, WALL + 0.015]);
      block(0, ivory, [x0, x1], [0.86, 0.94], [WALL, WALL + 0.06]);
      block(0, gold, [x0, x1], [0.89, 0.915], [WALL, WALL + 0.074]);
      block(0, gold, [x0, x1], [0.155, 0.175], [WALL, WALL + 0.058]);
      const n = Math.max(1, Math.round((x1 - x0) / 1.43));
      const each = (x1 - x0) / n;
      copies(0, cube, gold, n * 4, (o, i) => {
        const x = x0 + (Math.floor(i / 4) + 0.5) * each;
        const [dx, y, w, h] = [[0, 0.3, each * 0.8, 0.02], [0, 0.74, each * 0.8, 0.02], [-each * 0.4, 0.52, 0.02, 0.46], [each * 0.4, 0.52, 0.02, 0.46]][i % 4];
        o.position.set(x + dx, y, WALL + 0.022);
        o.scale.set(w, h, 0.02);
      });
    }
    block(0, ivory, [left, right], [H - 0.42, H - 0.3], [WALL, WALL + 0.12]);
    block(0, gold, [left, right], [H - 0.46, H - 0.43], [WALL, WALL + 0.07]);
    block(0, gold, [left, right], [H - 0.3, H - 0.27], [WALL, WALL + 0.16]);
    for (const x of [arch[0] - 0.08, arch[1] + 0.08]) block(0, gold, [x - 0.07, x + 0.07], [0, 3.33], [WALL + 0.05, WALL - 0.42]);
    block(0, gold, [arch[0] - 0.15, arch[1] + 0.15], [3.25, 3.37], [WALL + 0.05, WALL - 0.42]);

    // Name, bench and Charmi.
    const name = print(0, lettering(0, true), 3.5, 2.392);
    name.o.position.set(-4.5, 2.38, WALL + 0.03);
    inks.push({ m: name.m, r: 0 });
    block(0, hide, [-5.45, -3.55], [0.39, 0.49], [-6.6, -6.12]);
    block(0, walnut, [-5.47, -3.53], [0.34, 0.39], [-6.61, -6.11]);
    for (const x of [-5.32, -3.68]) block(0, walnut, [x - 0.03, x + 0.03], [0, 0.34], [-6.58, -6.14]);

    const spots = [-0.35, 3.1];
    rooms[0].works.forEach((work, k) => {
      const i = indexOf(0, k);
      const w = Math.min(2.3, 1.78 * work.shape);
      const h = w / work.shape;
      const { g, add } = exhibit(i, spots[k], 1.94, WALL + 0.03, 0, w, h);
      picture(i, add, w, h, 0.012, 0.12);
      add(moulding(w, h, 0.085), work.framed ? walnut : gold, 0, 0, 0);
      inks.push({ m: title(i, g, h / 2 + 0.4, 0, 2.6, { x: (2.6 - w) / 2 }), r: 0 });
    });
    rooms[0].carved.forEach((t, k) => carve(0, t, [-1.9, 1.4][k], 3.86, WALL + 0.03));
    for (const x of [-7.2, -2.1, 1.35, 4.88, 8.35]) lamp(0, x, 2.2, WALL, 0);

    // Stairs with a runner, brass rods and handrails.
    const N = 18;
    const well = shell("#f1e9df", 0, 1.35, LOW, 7.2);
    for (const s of [-1, 1]) {
      block(0, well, [AXIS + s * 1.35, AXIS + s * 1.65], [LOW, 4.2], [WALL - 0.4, LANDING]);
      const slope = (y: number, radius: number) => {
        const curve = new THREE.CatmullRomCurve3([[0, y, STAIRS[0] + 0.5], [0, y, STAIRS[0] - 0.1], [0, LOW + y, STAIRS[1] - 0.1], [0, LOW + y, STAIRS[1] - 1]].map(([, py, z]) => new THREE.Vector3(AXIS + s * 1.27, py, z)), false, "catmullrom", 0.05);
        mesh(0, keep(new THREE.TubeGeometry(curve, 60, radius, 12)), gold, 0, 0, 0);
      };
      slope(0.92, 0.024);
      copies(0, parts.knob, gold, 6, (o, i) => {
        const z = STAIRS[0] - 0.2 - i * 1.05;
        o.position.set(AXIS + s * 1.31, ground(AXIS, z) + 0.9, z);
      });
      lamp(0, AXIS + s * 1.35, 1.35, -9.3, (-s * Math.PI) / 2, { power: 0.42 });
      lamp(0, AXIS + s * 1.35, -0.35, -12.4, (-s * Math.PI) / 2, { power: 0.42 });
    }
    block(0, well, [AXIS - 1.65, AXIS + 1.65], [4.2, 4.4], [WALL - 0.4, LANDING]);
    const pale = lit(new S({ map: marble("#ece6dd", "#8d7f70"), roughness: 0.3, envMapIntensity: 0.6 }));
    const runner = lit(new S({ color: "#8e4458", roughness: 0.95, normalMap: scan("wool-normal"), envMapIntensity: 0.3 }));
    const [rise, run] = [-LOW / N, (STAIRS[0] - STAIRS[1]) / N];
    const z = (i: number) => STAIRS[0] - (i + 0.5) * run;
    copies(0, cube, pale, N, (o, i) => {
      o.position.set(AXIS, -(i + 1) * rise - 0.4, z(i));
      o.scale.set(2.7, 0.8, run);
    }, true);
    copies(0, cube, runner, N * 2, (o, i) => {
      const k = Math.floor(i / 2);
      if (i % 2) o.position.set(AXIS, -(k + 0.5) * rise, z(k) + run / 2 - 0.004);
      else o.position.set(AXIS, -(k + 1) * rise + 0.004, z(k));
      o.scale.set(1.35, i % 2 ? rise : 0.012, i % 2 ? 0.02 : run);
    });
    copies(0, keep(new THREE.CylinderGeometry(0.009, 0.009, 1.5, 10).rotateZ(Math.PI / 2)), gold, N, (o, i) => o.position.set(AXIS, -(i + 1) * rise + 0.02, z(i) + run / 2 - 0.02));
    ground2(0, lit(new S({ map: marble("#ece6dd", "#8d7f70"), roughness: 0.3, envMap: around.texture, envMapIntensity: 0.03 }), { mirror: shineLow }), [AXIS - 1.35, AXIS + 1.35], [STAIRS[1], LANDING], LOW, 1.35);
    // A lotus of tiles waits at the foot of the stairs.
    const lotus = mesh(0, round, mosaics.medallion(phone ? 768 : 1280, around.texture), AXIS, LOW + 0.004, (STAIRS[1] + LANDING) / 2 - 0.05, false);
    lotus.rotation.x = -Math.PI / 2;
    lotus.scale.setScalar(2.05);
    lotus.receiveShadow = true;
    const sign = doorway(0, well, walnut, LANDING, 1.6, 7.2, rooms[1].heading);
    sign.o.position.set(AXIS, LOW + DOOR.h + 0.42, LANDING + 0.03);
    inks.push({ m: sign.m, r: 0 });
  }
  const sitter = createSitter(phone, () => {
    dirty = 3;
  });
  sitter.group.position.set(-4, 0, -6.35);
  groups[0].add(sitter.group);
  // A small warm lamp for her face, which the ceiling lights leave in shadow.
  const kind = new THREE.PointLight("#ffe2c0", 0.7, 1.7, 2);
  kind.position.set(-3.75, 1.4, -5.5);
  scene.add(kind);

  /** Floor, ceiling, side walls and the door of a lower room. */
  function hall(r: number, wall: THREE.Material, ceiling: THREE.Material, floor: THREE.MeshStandardMaterial, tile: number, leaf: THREE.Material, ink: string) {
    const { wide, high } = PLAN[r];
    const [z0, z1] = ENDS[r];
    const x = axis(r);
    for (const s of r === 2 ? [-1] : [-1, 1]) block(r, wall, [x + (s * wide) / 2, x + s * (wide / 2 + 0.3)], [LOW, LOW + high], [z0 - 0.3, z1]).castShadow = false;
    block(r, ceiling, [x - wide / 2, x + wide / 2], [LOW + high, LOW + high + 0.2], [z0 - 0.3, z1]).castShadow = false;
    ground2(r, floor, [x - wide / 2, x + wide / 2], [z0, z1], LOW, tile);
    // The library has no door at its end: its way out is behind the books.
    if (r === 2) block(r, wall, [x - wide / 2, x + wide / 2], [LOW, LOW + high], [z1, z1 - 0.3]);
    else {
      const sign = doorway(r, wall, leaf, z1, wide / 2, high, rooms[r + 1].heading);
      sign.o.position.set(x, LOW + DOOR.h + 0.42, z1 + 0.03);
      sign.m.color.set(ink);
    }
    return { wide, high, z0, z1 };
  }
  /** The room's name, hung above the way on two thin wires. */
  function hang(r: number, y: number, back: number, color: string) {
    const { o, m } = print(r, lettering(r, false, true), phone ? 2.7 : 3.5, phone ? 1.845 : 2.392, color);
    o.position.set(axis(r), LOW + y - 0.75, ENDS[r][0] - back);
    return m;
  }

  /* ---------- Flowers ---------- */

  const florist = createFlorist((m) => lit(m), keep);
  /** A full bouquet; (x, y, z) is the rim of its vase. */
  function bouquet(r: number, x: number, y: number, z: number, wide = 0.2, count = phone ? 14 : 24, first = 0) {
    const blooms = Array.from({ length: count }, (_, i): Bloom => {
      // Evenly over a dome.
      const up = 1 - (i + 0.5) / count * 0.95;
      const a = i * 2.39996;
      const flat = Math.sqrt(1 - up * up);
      const to = new THREE.Vector3(Math.cos(a) * flat, up, Math.sin(a) * flat);
      return { x: x + to.x * wide, y: y + 0.02 + to.y * wide * 0.85, z: z + to.z * wide, to, size: wide * (0.72 + 0.22 * Math.sin(i * 5.1)), color: PETALS[(first + ((i * 7) % 5)) % PETALS.length] };
    });
    groups[r].add(florist(blooms, 2, true));
  }

  /** Sends scans that arrive late to the graphics card, so they do not stop the walk when they come into view. */
  async function prepare(set: THREE.Object3D) {
    set.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material as THREE.MeshStandardMaterial;
      for (const map of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) if (map) renderer.initTexture(map);
    });
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(mirror);
    const ready = renderer.compileAsync(set, camera, scene);
    renderer.setRenderTarget(before);
    await ready;
  }
  const finish = (raw: THREE.MeshStandardMaterial) =>
    lit(new S({ map: raw.map, normalMap: raw.normalMap, normalScale: raw.normalScale, roughnessMap: raw.roughnessMap, metalnessMap: raw.metalnessMap, metalness: raw.metalness, roughness: raw.roughness, alphaTest: raw.alphaTest, side: raw.side, envMap: around.texture, envMapIntensity: 0.55 }));

  // Roses on slim pedestals between the pictures of the first hall.
  {
    const spots = rooms[0].works.slice(1).map((_, k) => (exhibits[k + 1]!.at.x + exhibits[k + 2]!.at.x) / 2);
    const z = WALL + 0.5;
    const pearl = lit(new S({ map: marble("#f1e6e1", "#c9a5a5"), roughness: 0.28, envMapIntensity: 0.7 }));
    spots.forEach((x, k) => {
      block(0, pearl, [x - 0.17, x + 0.17], [0.06, 0.5], [z - 0.17, z + 0.17]);
      block(0, gold, [x - 0.19, x + 0.19], [0, 0.06], [z - 0.19, z + 0.19]);
      block(0, gold, [x - 0.18, x + 0.18], [0.5, 0.52], [z - 0.18, z + 0.18]);
      bouquet(0, x, 0.52 + 0.32, z, 0.21, phone ? 16 : 30, k * 2);
    });
    jobs.push(async () => {
      try {
        const set = await furnish("vase", spots.map((x) => ({ x, y: 0.52, z, turn: 0 })), finish, keep);
        await prepare(set);
        if (alive) groups[0].add(set);
      } catch {
        // The flowers stand on their own.
      }
    });
  }

  /* ---------- Projects: a studio with lounges along the walls and holograms down the middle ---------- */

  /** Light above each lounge; it goes with the lamps of the room. */
  const bayLights: Lamp[] = [];
  const holograms: { h: Hologram; stop: number; grow: number; base: THREE.Group; beam: THREE.MeshBasicMaterial; label: THREE.MeshBasicMaterial }[] = [];
  {
    const concrete = shell("#8d6a70", 1, PLAN[1].wide / 2, LOW, PLAN[1].high);
    const dark2 = lit(new S({ color: "#4a3440", roughness: 0.7 }));
    const { wide, high, z0, z1 } = hall(1, concrete, dark2, lit(new S({ map: marble("#8a6b74", "#d9bcb6"), roughness: 0.2, envMap: around.texture, envMapIntensity: 0.03 }), { mirror: shineLow }), 2, lacquer, "#fff1ea");
    const seam = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#b99cff").multiplyScalar(1.6) }));
    const white = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0dc").multiplyScalar(1.5) }));
    const softbox = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff6ea").multiplyScalar(1.15) }));
    const long = z0 - z1;
    // Two unbroken lines of light lead through the room.
    for (const s of [-1, 1]) {
      block(1, white, [AXIS + s * (wide / 2 - 0.4), AXIS + s * (wide / 2 - 0.32)], [LOW + high - 0.012, LOW + high], [z0 - 0.6, z1 + 0.4]);
      block(1, steel, [AXIS + s * 3.02, AXIS + s * 3.04], [LOW, LOW + 0.004], [z0 - 0.4, z1 + 0.3]);
      // Warm light washes the wall from a cove at its foot.
      block(1, white, [AXIS + s * (wide / 2), AXIS + s * (wide / 2 - 0.05)], [LOW + 0.05, LOW + 0.075], [z0 - 0.4, z1 + 0.2]);
    }
    // A lounge for every bay: walnut wall with a screen, a rug, a soft light above and clear glass between the bays.
    const bays = rooms[1].works.slice(0, phone ? 4 : 6).map((work, k) => {
      const { s, z } = slot(1, k, 0);
      return { s, x: AXIS + s * 5.05, z: z - 3.4, cover: work.hologram! };
    });
    const { canvas: smudge, c: sc } = board(128, 128);
    const soft = sc.createRadialGradient(64, 64, 6, 64, 64, 64);
    soft.addColorStop(0, "rgb(0 0 0 / 0.85)");
    soft.addColorStop(0.5, "rgb(0 0 0 / 0.5)");
    soft.addColorStop(1, "rgb(0 0 0 / 0)");
    sc.fillStyle = soft;
    sc.fillRect(0, 0, 128, 128);
    const shade2 = keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(smudge)), transparent: true, depthWrite: false }));
    const rug = lit(new S({ color: "#d8bfb8", roughness: 1, normalMap: scan("wool-normal"), envMapIntensity: 0.3 }));
    const rugEdge = lit(new S({ color: "#8e5566", roughness: 1, envMapIntensity: 0.2 }));
    const VASE = 0.7;
    const places: Record<Piece, Place[]> = { chair: [], table: [], plant: [], vase: [], tea: [], vinca: [] };
    const FLOOR = LOW + 0.02;
    const clear = keep(new S({ color: "#f3dfe4", transparent: true, opacity: 0.045, roughness: 0.05, envMapIntensity: 0.2, depthWrite: false }));
    const slat = lit(new S({ color: "#d9b6b4", roughness: 0.5, envMapIntensity: 0.7 }));
    const slatBack = lit(new S({ color: "#a8787f", roughness: 0.7, envMapIntensity: 0.5 }));
    const SLATS = 34;
    for (const [k, q] of bays.entries()) {
      const { s } = q;
      const edge = AXIS + s * (wide / 2);
      block(1, rugEdge, [q.x - 1.75, q.x + 1.75], [LOW, LOW + 0.014], [q.z - 1.85, q.z + 1.85]).castShadow = false;
      block(1, rug, [q.x - 1.69, q.x + 1.69], [LOW, FLOOR], [q.z - 1.79, q.z + 1.79], 0.5).castShadow = false;
      const put = (piece: Piece, x: number, z: number, turn: number, wide2: number, size = 1) => {
        places[piece].push({ x: q.x + s * x, y: FLOOR, z: q.z + z, turn, size });
        const under = mesh(1, plane, shade2, q.x + s * x, FLOOR + 0.003, q.z + z, false);
        under.rotation.x = -Math.PI / 2;
        under.scale.set(wide2, wide2, 1);
      };
      put("chair", -0.75, -0.95, s * 0.25, 1.7);
      put("chair", 0.95, -0.35, -s * 0.95, 1.7);
      put("table", -0.3, 0.72, k * 0.7, 1.9, 0.78);
      if (!phone) put("plant", 1.35, -1.75, k * 1.9, 1.5, 1.7);
      // Roses in a white vase, and tea for two.
      const [tx, tz] = [q.x - s * 0.3, q.z + 0.72];
      places.vase.push({ x: tx + s * 0.12, y: FLOOR + 0.38, z: tz - 0.12, turn: k, size: VASE });
      bouquet(1, tx + s * 0.12, FLOOR + 0.38 + 0.225, tz - 0.12, 0.17, phone ? 12 : 20, k);
      places.tea.push({ x: tx - s * 0.22, y: FLOOR + 0.383, z: tz + 0.08, turn: -s * 0.5, size: 0.9 });
      // The screen shows the project of this bay.
      const display = keep(new THREE.MeshBasicMaterial({ color: "#0a0c0f" }));
      block(1, iron, [edge - s * 0.08, edge - s * 0.13], [LOW + 1.42, LOW + 3.28], [q.z - 1.42, q.z + 1.42]);
      const screen = mesh(1, plane, display, edge - s * 0.134, LOW + 2.35, q.z, false);
      screen.rotation.y = (-s * Math.PI) / 2;
      screen.scale.set(2.76, 1.8, 1);
      jobs.push(async () => {
        const map = keep(await new THREE.TextureLoader().loadAsync(`/gallery/works/${q.cover}.jpg`));
        map.colorSpace = THREE.SRGBColorSpace;
        map.anisotropy = sharp;
        // Fill the screen without stretching the picture.
        const { width, height } = map.image as HTMLImageElement;
        const share = width / height / (2.76 / 1.8);
        map.repeat.set(Math.min(1, 1 / share), Math.min(1, share));
        map.offset.set((1 - map.repeat.x) / 2, (1 - map.repeat.y) / 2);
        renderer.initTexture(map);
        display.map = map;
        display.color.setScalar(0.8);
        display.needsUpdate = true;
      });
      block(1, softbox, [q.x - 0.75, q.x + 0.75], [LOW + high - 0.16, LOW + high - 0.13], [q.z - 1.9, q.z + 1.9]);
      block(1, iron, [q.x - 0.79, q.x + 0.79], [LOW + high - 0.145, LOW + high - 0.02], [q.z - 1.94, q.z + 1.94]);
      block(1, slatBack, [edge, edge - s * 0.03], [LOW + 0.12, LOW + 3.5], [q.z - 2.5, q.z + 2.5]);
      copies(1, cube, slat, SLATS, (o, i) => {
        o.position.set(edge - s * 0.055, LOW + 1.81, q.z - 2.45 + (i / (SLATS - 1)) * 4.9);
        o.scale.set(0.05, 3.38, 0.07);
      });
      block(1, white, [edge - s * 0.02, edge - s * 0.07], [LOW + 3.52, LOW + 3.545], [q.z - 2.5, q.z + 2.5]);
      for (const d of [-3.2, 3.2]) {
        block(1, clear, [edge, AXIS + s * 3.5], [LOW, LOW + 2.7], [q.z + d - 0.01, q.z + d + 0.01]).castShadow = false;
      }
      bayLights.push({ at: new THREE.Vector3(q.x - s * 0.4, LOW + 3.3, q.z + 0.9), room: 1, on: true, glow: 1, power: 0.6, tint: new THREE.Color("#fff0dd"), shade: unseen });
    }
    jobs.unshift(async () => {
      await Promise.all(
        (Object.keys(places) as Piece[]).map(async (piece) => {
          if (!places[piece].length) return;
          try {
            const set = await furnish(piece, places[piece], finish, keep);
            if (!alive) return;
            await prepare(set);
            if (alive) groups[1].add(set);
          } catch {
            // The room works without this piece.
          }
        }),
      );
    });
    hang(1, 3.35, 5.4, "#fff6ea");
    rooms[1].carved.forEach((t, k) => {
      const s = k % 2 ? 1 : -1;
      carve(1, t, AXIS + s * (wide / 2 - 0.02), LOW + 3.85, bays[k].z, (-s * Math.PI) / 2, "#e0c48c");
    });
    for (let k = 0; k < 6; k++) {
      const s = k % 2 ? 1 : -1;
      lamp(1, AXIS + s * (wide / 2), LOW + 2.1, z0 - 2 - (Math.floor(k / 2) * (long - 9.4)) / 2 - (k === 0 || k === 1 ? 0 : 0.4), (-s * Math.PI) / 2, { power: 0.5, tint: "#ffcf94" });
    }

    // The art wall: her paintings around the door, and her mirror-work plates in rings of mosaic.
    {
      const face = z1 + 0.02;
      const lotus = mosaics.medallion(phone ? 1024 : 1536, around.texture);
      const frieze = mosaics.band(wide, 0.34, around.texture);
      for (const y of [3.86, 0.24]) {
        for (const [x0, x1] of y > 1 ? [[-wide / 2, wide / 2]] : [[-wide / 2, -1.32], [1.32, wide / 2]]) {
          const g = keep(new THREE.PlaneGeometry(x1 - x0, 0.34));
          const uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * (x1 - x0)) / wide);
          mesh(1, g, frieze, AXIS + (x0 + x1) / 2, LOW + y, face, false).receiveShadow = true;
          for (const d of [-0.18, 0.18]) block(1, gold, [AXIS + x0, AXIS + x1], [LOW + y + d - 0.01, LOW + y + d + 0.01], [face - 0.02, face + 0.02]);
        }
      }
      const x = [0, -6.15, -4.5, -2.56, 2.56, 4.5, 6.15];
      const ring = keep(new THREE.TorusGeometry(0.5, 0.016, 12, 120));
      let n = 0;
      rooms[1].works.forEach((work, k) => {
        if (!work.art) return;
        const first = n === 0;
        const flat = work.art === "flat";
        const h = flat ? 1.5 : 1.42;
        const w = h * work.shape;
        const i = indexOf(1, k);
        const { g, add } = first ? exhibit(i, AXIS - wide / 2 + 0.03, LOW + 1.72, z1 + 2.5, Math.PI / 2, w, h) : exhibit(i, AXIS + x[n], LOW + 1.72, face + 0.01, 0, w, h);
        n++;
        if (flat) {
          picture(i, add, w, h, 0.02, 0.34);
          add(moulding(w, h, 0.07), n % 2 ? gold : lacquer, 0, 0, 0);
          title(i, g, h / 2 + 0.33, 0.02, 1.42, { color: "#fff6f0" });
        } else {
          add(round, lotus, 0, 0, 0.004, [2.14, 2.14, 1]).castShadow = false;
          picture(i, add, w, h, 0.035, 0.34, round);
          add(ring, gold, 0, 0, 0.03, [h + 0.03, h + 0.03, 1.6]);
          add(ring, gold, 0, 0, 0.01, [2.16, 2.16, 1]);
          title(i, g, 1.07 + 0.26, 0.02, 1.9, { color: "#fff6f0", center: true });
        }
      });
      // One more lotus on the wall across from the first painting.
      const across = mesh(1, round, lotus, AXIS + wide / 2 - 0.02, LOW + 1.85, z1 + 2.5, false);
      across.rotation.y = -Math.PI / 2;
      across.scale.setScalar(2.1);
      const rim = mesh(1, ring, gold, AXIS + wide / 2 - 0.02, LOW + 1.85, z1 + 2.5, false);
      rim.rotation.y = -Math.PI / 2;
      rim.scale.setScalar(2.12);
      carve(1, "Painted by Charmi Padh", AXIS, LOW + 4.27, face, 0, "#f0d49a");
      for (const s of [-1, 1]) {
        bayLights.push({ at: new THREE.Vector3(AXIS + s * 3.6, LOW + 3.9, z1 + 2.4), room: 1, on: true, glow: 1, power: 0.5, tint: new THREE.Color("#fff1e2"), shade: unseen });
        block(1, softbox, [AXIS + s * 3.6 - 1.9, AXIS + s * 3.6 + 1.9], [LOW + high - 0.16, LOW + high - 0.13], [z1 + 1.9, z1 + 2.5]);
        block(1, iron, [AXIS + s * 3.6 - 1.94, AXIS + s * 3.6 + 1.94], [LOW + high - 0.145, LOW + high - 0.02], [z1 + 1.86, z1 + 2.54]);
      }
    }

    // Rings on top of the projector, drawn once and shared.
    const { canvas: image, c } = board(512, 512);
    c.translate(256, 256);
    c.strokeStyle = "#fff";
    for (const [r, w, a0, a1] of [[246, 3, 0, 6.3], [226, 8, 0.2, 1.4], [226, 8, 2.3, 3.5], [226, 8, 4.4, 5.6], [176, 2, 0, 6.3], [120, 2, 0, 6.3]]) {
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 0, r, a0, a1);
      c.stroke();
    }
    for (let i = 0; i < 90; i++) {
      c.rotate(Math.PI / 45);
      c.lineWidth = i % 5 ? 1.2 : 3;
      c.beginPath();
      c.moveTo(0, 184);
      c.lineTo(0, i % 5 ? 194 : 208);
      c.stroke();
    }
    const rings = keep(new THREE.CanvasTexture(image));
    rings.anisotropy = sharp;
    const fade = board(4, 128);
    const g2 = fade.c.createLinearGradient(0, 128, 0, 0);
    g2.addColorStop(0, "rgb(255 255 255 / 0.55)");
    g2.addColorStop(1, "rgb(255 255 255 / 0)");
    fade.c.fillStyle = g2;
    fade.c.fillRect(0, 0, 4, 128);
    const falloff = keep(new THREE.CanvasTexture(fade.canvas));
    const foot = keep(new THREE.CylinderGeometry(0.42, 0.56, 0.62, 64));
    const lip = keep(new THREE.TorusGeometry(0.5, 0.016, 8, 72).rotateX(Math.PI / 2));
    const top = keep(new THREE.CylinderGeometry(0.52, 0.5, 0.07, 64));
    const cone = keep(new THREE.CylinderGeometry(0.72, 0.46, 1.2, 64, 1, true));
    rooms[1].works.forEach((work, k) => {
      if (!work.hologram) return;
      const i = indexOf(1, k);
      const { s, x, z } = slot(1, k, 1.75);
      const turn = -s * 0.42;
      const base = LOW + 0.72;
      const { g, add } = exhibit(i, x, base + 0.72, z, turn, 1.5, 1.7);
      add(foot, iron, 0, -1.13, 0);
      add(top, steel, 0, -0.76, 0);
      add(lip, seam, 0, -0.79, 0);
      const spin = keep(new THREE.MeshBasicMaterial({ map: rings, color: new THREE.Color("#b99cff").multiplyScalar(1.4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const disc = add(plane, spin, 0, -0.715, 0, [1, 1, 1]);
      disc.rotation.x = -Math.PI / 2;
      disc.name = "disc";
      const beam = keep(new THREE.MeshBasicMaterial({ map: falloff, color: "#a07cff", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      add(cone, beam, 0, -0.12, 0).castShadow = false;
      const h = createHologram(work.hologram, base, keep);
      h.group.position.y = -0.7;
      g.add(h.group);
      const label = title(i, g, 1.12, 0, 2.3, { center: true, figure: true, color: "#f8efff" });
      const catcher = new THREE.Mesh(cube, unseen);
      catcher.visible = false;
      catcher.scale.set(1.3, 1.5, 1.1);
      catcher.userData.stop = i;
      g.add(catcher);
      targets.push(catcher);
      holograms.push({ h, stop: i, grow: 0, base: g, beam, label });
    });
  }
  /** Two cool lights that stay with the nearest holograms, so these light the room. */
  const projector = [0, 1].map((): Lamp => ({ at: new THREE.Vector3(), room: 1, on: true, glow: 0, power: 0.42, tint: new THREE.Color("#b08cff"), shade: unseen }));

  /* ---------- Research: a library ---------- */

  const orrery = new THREE.Group();
  const slider = new THREE.Group();
  {
    const painted = lit(new S({ color: "#d6c1b3", roughness: 0.55, envMapIntensity: 0.6 }));
    const rosewood = lit(new S({ map: grain, color: "#5b3a3f", roughness: 0.55, envMapIntensity: 0.5 }));
    const green = shell("#83987f", 2, PLAN[2].wide / 2, LOW, PLAN[2].high);
    const { wide, high, z0, z1 } = hall(2, green, rosewood, lit(new S({ ...oak, color: "#e0bfa2", roughness: 0.7, envMap: around.texture, envMapIntensity: 0.015 }), { mirror: shineLow }), 2.8, lacquer, "#fff3da");
    const deep = 0.36;
    const LEVELS = 8;
    let seed = 21;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const cloth = lit(new S({ roughness: 0.75, envMapIntensity: 0.5 }));
    const spines = ["#c98a94", "#e7cfc4", "#8fa58a", "#b98aa6", "#d9b48a", "#8d6f8e", "#efe2d2", "#a45f70", "#7f93a6", "#cdb5cf"].map((x) => new THREE.Color(x));
    const hue = new THREE.Color();
    /** A full bookcase, `long` metres wide; its back is on z = 0 and it faces +z. */
    function bookcase(long: number) {
      const g = new THREE.Group();
      const add = (o: THREE.Object3D) => {
        g.add(o);
        return o;
      };
      const bays = Math.max(1, Math.round(long / 1.5));
      const bay = long / bays;
      add(
        copies(2, cube, painted, bays + 1, (o, i) => {
          o.position.set(-long / 2 + i * bay, 1.65, deep / 2);
          o.scale.set(0.06, 3.3, deep);
        }, true),
      );
      add(
        copies(2, cube, painted, LEVELS + 1, (o, i) => {
          const end = i === LEVELS - 1 || !i;
          o.position.set(0, i === LEVELS ? 1.65 : 0.1 + i * 0.455, i === LEVELS ? 0.01 : deep / 2);
          o.scale.set(long, i === LEVELS ? 3.2 : end ? 0.1 : 0.035, i === LEVELS ? 0.02 : i === LEVELS - 1 ? deep + 0.12 : deep);
        }),
      );
      const strip = new THREE.Mesh(cube, gold);
      strip.position.set(0, 3.265, deep + 0.068);
      strip.scale.set(long, 0.03, 0.015);
      add(strip);
      const books: number[][] = [];
      for (let level = 0; level < LEVELS - 1; level++)
        for (let b = 0; b < bays; b++) {
          let x = 0.05;
          const stopAt = bay - 0.05 - (rand() < 0.35 ? rand() * 0.5 : 0);
          while (x < stopAt - 0.06) {
            const w = 0.022 + rand() * 0.035;
            const h = 0.25 + rand() * 0.12;
            books.push([-long / 2 + b * bay + x + w / 2, 0.12 + level * 0.455 + h / 2, deep / 2 + 0.02 + rand() * 0.02, w, h, 0.24 + rand() * 0.04]);
            x += w + 0.002;
          }
        }
      const all = copies(2, cube, cloth, books.length, (o, i) => {
        o.position.set(books[i][0], books[i][1], books[i][2]);
        o.scale.set(books[i][3], books[i][4], books[i][5]);
      });
      books.forEach((_, i) => all.setColorAt(i, hue.copy(spines[Math.floor(rand() * spines.length)]).multiplyScalar(0.7 + rand() * 0.6)));
      add(all);
      groups[2].add(g);
      return g;
    }
    const long = z0 - z1 - 1.2;
    const bays = Math.round(long / 1.5);
    const bay = long / bays;
    const side = (s: number) => AXIS + s * (wide / 2 - deep / 2);
    const stand = (g: THREE.Group, x: number, z: number, turn: number) => {
      g.position.set(x, LOW, z);
      g.rotation.y = turn;
    };
    stand(bookcase(long), AXIS - wide / 2, z0 - 0.75 - long / 2, Math.PI / 2);
    const fixed = z0 - 0.75 - GATE.from;
    stand(bookcase(fixed), AXIS + wide / 2, z0 - 0.75 - fixed / 2, -Math.PI / 2);
    stand(bookcase(wide - 1.2), AXIS - 0.1, z1, 0);
    // The last part on the right is the way out: it slides aside, and a passage leads to the next room.
    slider.add(bookcase(GATE.from - GATE.to));
    slider.children[0].rotation.y = -Math.PI / 2;
    slider.position.set(GATE.x, LOW, (GATE.from + GATE.to) / 2);
    groups[2].add(slider);
    const { canvas: image, c } = board(1024, 150);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = `600 104px ${SANS}`;
    c.fillText(rooms[3].heading, 512, 108);
    const sign = print(2, image, 2.6, 0.38, "#f0dcb0");
    sign.o.position.set(GATE.x - 0.02, LOW + 3.72, (GATE.from + GATE.to) / 2);
    sign.o.rotation.y = -Math.PI / 2;
    const wx = [GATE.x, GATE.x + 0.3];
    block(2, green, wx, [LOW, LOW + high], [z0 - 0.3, GATE.from]);
    block(2, green, wx, [LOW + 3.32, LOW + high], [GATE.from, z1]);
    block(2, green, wx, [LOW, LOW + high], [GATE.to, z1 - 0.3]);
    for (const z of [GATE.from, GATE.to]) block(2, gold, [GATE.x + 0.02, GATE.x + 0.34], [LOW, LOW + 3.3], [z - 0.035, z + 0.035]);
    {
      const [x0, x1] = [GATE.x + 0.3, EAST + 1.6];
      const panel = lit(new S({ map: grain, color: "#cfb5a6", roughness: 0.45, envMapIntensity: 0.8 }));
      block(2, panel, [x0 + 0.75, x1], [LOW, LOW + 3.4], [GATE.from, GATE.from + 0.2], 1.6);
      block(2, panel, [x0, EAST - 1.51], [LOW, LOW + 3.4], [z1 + 0.06, z1 + 0.01], 1.6);
      block(2, panel, [x1, x1 + 0.2], [LOW, LOW + 3.4], [GATE.from + 0.2, z1], 1.6);
      block(2, painted, [x0, x1 + 0.2], [LOW + 3.4, LOW + 3.5], [GATE.from + 0.2, z1]);
      ground2(2, lit(new S({ ...oak, color: "#e0bfa2", roughness: 0.7, envMap: around.texture, envMapIntensity: 0.015 }), { mirror: shineLow }), [GATE.x, x1], [GATE.from, z1], LOW, 2.8);
      for (const y of [0.5, 2.9]) block(2, gold, [x0 + 0.75, x1], [LOW + y, LOW + y + 0.02], [GATE.from, GATE.from - 0.012]);
      const glow = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffce8c").multiplyScalar(2) }));
      for (const z of [GATE.from - 0.02, z1 + 0.08]) block(2, glow, [x0 + 0.8, z > z1 + 1 ? x1 : EAST - 1.5], [LOW + 0.03, LOW + 0.05], [z, z - 0.015]);
      lamp(2, EAST - 3.6, LOW + 2, GATE.from, Math.PI, { power: 0.7, tint: "#ffd3a0" });
      lamp(2, EAST + 1.6, LOW + 2, (GATE.from + z1) / 2, -Math.PI / 2, { power: 0.7, tint: "#ffd3a0" });
    }
    // Runner in the middle and beams above.
    block(2, lit(new S({ color: "#9a6672", roughness: 0.95, normalMap: scan("wool-normal"), envMapIntensity: 0.2 })), [AXIS - 0.95, AXIS + 0.95], [LOW, LOW + 0.012], [z0 - 1, z1 + 1], 0.5);
    for (const s of [-1, 1]) block(2, brass, [AXIS + s * 0.9, AXIS + s * 0.88], [LOW, LOW + 0.014], [z0 - 1, z1 + 1]);
    copies(2, cube, rosewood, bays, (o, i) => {
      o.position.set(AXIS, LOW + high - 0.14, z0 - 0.75 - (i + 0.5) * bay);
      o.scale.set(wide, 0.28, 0.2);
    });
    // A brass orrery turns below the ceiling.
    orrery.position.set(AXIS, LOW + 4.25, z0 - PLAN[2].lead - 1.6);
    [0.85, 0.68, 0.5].forEach((r, k) => {
      const arm = new THREE.Group();
      arm.rotation.set(0.5 + k * 0.5, k, 0.3 * k);
      arm.add(new THREE.Mesh(keep(new THREE.TorusGeometry(r, 0.011, 10, 96)), brass));
      const ball = new THREE.Mesh(parts.knob, k === 1 ? steel : gold);
      ball.position.x = r;
      ball.scale.setScalar(1.7);
      arm.add(ball);
      orrery.add(arm);
    });
    const sun = new THREE.Mesh(parts.knob, gold);
    sun.scale.setScalar(4);
    orrery.add(sun);
    groups[2].add(orrery);
    block(2, brass, [AXIS - 0.01, AXIS + 0.01], [LOW + 4.25, LOW + high], [orrery.position.z - 0.01, orrery.position.z + 0.01]);
    hang(2, 3.35, 5.2, "#f7e6c0");
    rooms[2].carved.forEach((t, k) => carve(2, t, AXIS + (k % 2 ? 1 : -1) * (wide / 2 - 0.02), LOW + 3.75, z0 - 5 - k * 5, k % 2 ? -Math.PI / 2 : Math.PI / 2, "#d9b56e"));
    for (let k = 0; k < 6; k++) lamp(2, side(k % 2 ? 1 : -1) - (k % 2 ? 1 : -1) * (deep / 2 + 0.01), LOW + 2.3, z0 - 0.75 - Math.round(((Math.floor(k / 2) + 0.4) * (bays - 2)) / 3) * bay, k % 2 ? -Math.PI / 2 : Math.PI / 2, { power: 0.5, tint: "#ffb35c" });

    // Papers: lit sheets held between two panes of glass on brass easels.
    const pane = keep(new THREE.MeshStandardMaterial({ color: "#33272e", transparent: true, opacity: 0.82, roughness: 0.2, envMapIntensity: 0.5 }));
    const rod = keep(new THREE.CylinderGeometry(0.014, 0.014, 1, 12));
    rooms[2].works.forEach((work, k) => {
      const i = indexOf(2, k);
      const { s, x, z } = slot(2, k, 1.85);
      const w = 1.75;
      const h = w / work.shape;
      const { g, add } = exhibit(i, x, LOW + 1.62, z, -s * 0.5, w, h);
      picture(i, add, w, h, 0.004, 0.5);
      add(cube, pane, 0, h / 2 + 0.28, -0.006, [w + 0.03, 0.5, 0.01]).castShadow = false;
      add(cube, brass, 0, 0, -0.012, [w + 0.03, h + 0.03, 0.012]);
      add(cube, glass, 0, 0.13, -0.04, [w + 0.3, h + 0.72, 0.034]).castShadow = false;
      for (const d of [-1, 1]) {
        add(rod, brass, d * (w / 2 + 0.17), -0.1, 0, [1, h + 1.5 - 0.1, 1]);
        add(cube, brass, d * (w / 2 + 0.17), -1.6, 0, [0.05, 0.03, 0.5]);
      }
      add(rod, brass, 0, -h / 2 - 0.24, 0, [1, w + 0.34, 1]).rotation.z = Math.PI / 2;
      title(i, g, h / 2 + 0.25, 0.03, w, { color: "#fff3d8" });
    });
  }

  /* ---------- Experience: stone, steel and a ring of plasma ---------- */

  const uPlasma = { uTime: { value: 0 } };
  {
    const clay = shell("#a87f79", 3, PLAN[3].wide / 2, LOW, PLAN[3].high, EAST);
    portal(3, clay, ENDS[3][0], PLAN[3].wide / 2, PLAN[3].high, 2.8, 3.1);
    const { wide, high, z0, z1 } = hall(3, clay, lit(new S({ color: "#5a3b3c", roughness: 0.7 })), lit(new S({ map: marble("#b08a80", "#ecd2c6"), roughness: 0.25, envMap: around.texture, envMapIntensity: 0.03 }), { mirror: shineLow }), 1.8, lacquer, "#fff0e4");
    const zr = z0 - 9;
    const yr = LOW + 1.85;
    const plasma = keep(
      new THREE.ShaderMaterial({
        uniforms: uPlasma,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vE; void main() { vUv = uv; vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = -e.xyz; gl_Position = projectionMatrix * e; }",
        fragmentShader: /* glsl */ `
          uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vE;
          float wave(vec2 p) { return sin(p.x * 31.4159 + sin(p.y * 12.566 + uTime * 1.7) * 1.4 + uTime * 2.3) * 0.5 + 0.5; }
          void main() {
            // Field lines wind around the ring.
            vec2 p = vec2(vUv.x + vUv.y / 3.0, vUv.y);
            float a = wave(vec2(p.x * 1.0, p.y)) * 0.5 + wave(vec2(-vUv.x * 2.0 + vUv.y, vUv.y * 2.0)) * 0.35 + pow(wave(p * vec2(4.0, 1.0)), 5.0) * 0.8;
            float core = pow(abs(dot(normalize(vN), normalize(vE))), 1.4);
            vec3 c = mix(vec3(0.95, 0.22, 0.42), vec3(1.0, 0.62, 0.28), a) * (0.35 + a) + vec3(0.5, 0.4, 0.9) * (1.0 - core) * 0.4;
            gl_FragColor = vec4(c * 0.95, (0.2 + 0.5 * core) * (0.35 + 0.65 * a));
          }`,
      }),
    );
    mesh(3, keep(new THREE.TorusGeometry(1.78, 0.17, 28, 160)), plasma, EAST, yr, zr, false);
    const thin = mesh(3, keep(new THREE.TorusGeometry(1.78, 0.07, 16, 160)), plasma, EAST, yr, zr, false);
    thin.name = "core";
    // Steel vessel behind it and the coils around it.
    mesh(3, keep(new THREE.TorusGeometry(2.12, 0.07, 16, 120)), steel, EAST, yr, zr + 0.24);
    mesh(3, keep(new THREE.TorusGeometry(2.12, 0.07, 16, 120)), steel, EAST, yr, zr - 0.24);
    const COILS = 18;
    copies(3, keep(new THREE.TorusGeometry(0.33, 0.045, 12, 40)), brass, COILS, (o, i) => {
      const a = ((i + 0.5) / COILS) * Math.PI * 2;
      o.position.set(EAST + Math.cos(a) * 1.78, yr + Math.sin(a) * 1.78, zr);
      o.rotation.set(Math.PI / 2, 0, 0);
      o.rotation.order = "ZXY";
      o.rotation.z = a;
    }, true);
    for (const s of [-1, 1]) block(3, iron, [EAST + s * 1.95, EAST + s * 2.5], [LOW, LOW + 1.1], [zr + 0.35, zr - 0.35]);
    // Columns with a slit of warm light.
    const ember = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9a52").multiplyScalar(2) }));
    const n = Math.round((z0 - z1) / 3.4);
    const step = (z0 - z1) / n;
    copies(3, cube, lacquer, n * 2, (o, i) => {
      o.position.set(EAST + (i % 2 ? 1 : -1) * (wide / 2 - 0.2), LOW + high / 2, z0 - (Math.floor(i / 2) + 0.5) * step);
      o.scale.set(0.4, high, 0.9);
    });
    copies(3, cube, ember, n * 2, (o, i) => {
      o.position.set(EAST + (i % 2 ? 1 : -1) * (wide / 2 - 0.41), LOW + high / 2, z0 - (Math.floor(i / 2) + 0.5) * step);
      o.scale.set(0.012, high - 0.8, 0.03);
    });
    hang(3, 3.75, 5.4, "#ffe9d2");
    rooms[3].carved.forEach((t) => carve(3, t, EAST, LOW + 3.85, z1 + 0.03, 0, "#f0b98a"));
    for (let k = 0; k < 6; k++) lamp(3, EAST + (k % 2 ? 1 : -1) * (wide / 2), LOW + 2.3, z0 - Math.round(((Math.floor(k / 2) + 0.5) * n) / 3) * step, k % 2 ? -Math.PI / 2 : Math.PI / 2, { power: 0.6, tint: "#ff9d5c" });

    // Workplaces: a tall slab each, with the photo set into the stone.
    rooms[3].works.forEach((work, k) => {
      const i = indexOf(3, k);
      const { s, x, z } = slot(3, k, 2.05);
      const w = 1.95;
      const h = w / work.shape;
      const { g, add } = exhibit(i, x, LOW + 1.68, z, -s * 0.48, w, h);
      add(cube, stone, 0, -0.09, -0.13, [w + 0.36, 3.18, 0.22]);
      picture(i, add, w, h, 0.004, work.framed ? 0 : 0.35);
      for (const d of [-1, 1]) {
        add(cube, brass, 0, (d * (h + 0.02)) / 2, -0.005, [w + 0.04, 0.02, 0.035]);
        add(cube, brass, (d * (w + 0.02)) / 2, 0, -0.005, [0.02, h + 0.04, 0.035]);
      }
      title(i, g, h / 2 + 0.36, 0.004, w, { color: "#fff1e2" });
    });
  }

  /* ---------- Certificates: a turning stage with a crystal slab for each ---------- */

  const stageTurn = new THREE.Group();
  const honours = rooms[4].works.length;
  /** Which certificate faces the visitor, eased from one to the next. */
  let shown = 0;
  /** Turns the stage, and tells the camera where each slab is now. */
  function turnStage() {
    const u = clamp(at - indexOf(4, 0), 0, honours - 1);
    const next = Math.floor(u) + smooth(smooth(u - Math.floor(u)));
    if (Math.abs(next - shown) > 0.0002) renderer.shadowMap.needsUpdate = true;
    shown = next;
    stageTurn.rotation.y = (shown / honours) * Math.PI * 2;
    for (let k = 0; k < honours; k++) {
      const e = exhibits[indexOf(4, k)]!;
      const a = ((shown - k) / honours) * Math.PI * 2;
      e.facing.set(Math.sin(a), 0, Math.cos(a));
      e.at.set(STAGE.x + e.facing.x * STAGE.r, LOW + 1.72, STAGE.z + e.facing.z * STAGE.r);
    }
  }
  {
    const plum = shell("#95849a", 4, PLAN[4].wide / 2, LOW, PLAN[4].high, EAST);
    const { wide, high, z0, z1 } = hall(4, plum, lit(new S({ color: "#4b3550", roughness: 0.8, envMapIntensity: 0.4 })), lit(new S({ map: marble("#a58ba8", "#ead6de"), roughness: 0.2, envMap: around.texture, envMapIntensity: 0.03 }), { mirror: shineLow }), 1.8, lacquer, "#fff0d8");
    const n = Math.round((z0 - z1) / 2);
    const step = (z0 - z1) / n;
    // Gilded panels on the walls.
    copies(4, cube, gold, n * 2 * 4, (o, i) => {
      const s = i % 2 ? 1 : -1;
      const k = Math.floor(i / 2) % 4;
      const z = z0 - (Math.floor(i / 8) + 0.5) * step;
      const [dz, y, d, h] = [[0, 0.5, step * 0.8, 0.022], [0, 4.7, step * 0.8, 0.022], [-step * 0.4, 2.6, 0.022, 4.2], [step * 0.4, 2.6, 0.022, 4.2]][k];
      o.position.set(EAST + s * (wide / 2 - 0.012), LOW + y, z + dz);
      o.scale.set(0.024, h, d);
    });
    for (const s of [-1, 1]) block(4, gold, [EAST + s * (wide / 2), EAST + s * (wide / 2 - 0.12)], [LOW + high - 0.3, LOW + high - 0.26], [z0 - 0.3, z1]);
    hang(4, 5.05, PLAN[4].lead, "#ffedc9");
    rooms[4].carved.forEach((t, k) => carve(4, t, EAST + (k % 2 ? 1 : -1) * (wide / 2 - 0.02), LOW + 3.6, STAGE.z - step / 2 + 1, k % 2 ? -Math.PI / 2 : Math.PI / 2, "#e2bd78"));
    for (let k = 0; k < 8; k++) lamp(4, EAST + (k % 2 ? 1 : -1) * (wide / 2), LOW + 2.2, z0 - Math.round(((Math.floor(k / 2) + 0.5) * n) / 4) * step, k % 2 ? -Math.PI / 2 : Math.PI / 2, { power: 0.6 });

    const pearl = lit(new S({ map: marble("#efe3df", "#c79f9f"), roughness: 0.25, envMapIntensity: 0.7 }));
    // The stage: stone steps with a line of light, a gilded ring above and a lit column in the middle.
    const glow = keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf8a").multiplyScalar(1.9) }));
    const disc = (r: number, y: number, h: number, m: THREE.Material) => mesh(4, keep(new THREE.CylinderGeometry(r, r, h, 120)), m, STAGE.x, LOW + y, STAGE.z);
    disc(2.75, 0.05, 0.1, pearl);
    disc(2.62, 0.11, 0.02, glow).castShadow = false;
    disc(2.6, 0.17, 0.1, pearl);
    disc(2.62, 0.215, 0.012, gold);
    for (const [r, y] of [[2.3, 4.95], [2.05, 5.1]]) mesh(4, keep(new THREE.TorusGeometry(r, 0.03, 10, 140).rotateX(Math.PI / 2)), gold, STAGE.x, LOW + y, STAGE.z);
    mesh(4, keep(new THREE.TorusGeometry(2.18, 0.018, 8, 140).rotateX(Math.PI / 2)), glow, STAGE.x, LOW + 4.95, STAGE.z, false);
    const FINS = 28;
    stageTurn.position.set(STAGE.x, 0, STAGE.z);
    stageTurn.add(
      copies(4, cube, gold, FINS, (o, i) => {
        const a = (i / FINS) * Math.PI * 2;
        o.position.set(Math.sin(a) * 0.52, LOW + 1.85, Math.cos(a) * 0.52);
        o.rotation.y = a;
        o.scale.set(0.02, 3.2, 0.1);
      }),
    );
    const column = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.4, 0.4, 3.1, 48)), keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcb86").multiplyScalar(0.85) })));
    column.position.y = LOW + 1.8;
    stageTurn.add(column);
    groups[4].add(stageTurn);
    const crystal = keep(new THREE.MeshPhysicalMaterial({ color: "#e9dfe6", transparent: true, opacity: 0.16, roughness: 0.04, envMapIntensity: 1.2, depthWrite: false }));
    const inlay = lit(new S({ color: "#3a2338", roughness: 0.3, envMapIntensity: 0.7 }));
    rooms[4].works.forEach((work, k) => {
      const i = indexOf(4, k);
      const w = 1.62;
      const h = w / work.shape;
      const a = (-k / honours) * Math.PI * 2;
      const { g, add } = exhibit(i, Math.sin(a) * STAGE.r, LOW + 1.72, Math.cos(a) * STAGE.r, a, w, h);
      stageTurn.add(g);
      add(cube, inlay, 0, 0.02, -0.02, [w + 0.12, 2.1, 0.03]);
      add(cube, crystal, 0, -0.06, -0.085, [w + 0.3, 2.62, 0.09]).castShadow = false;
      picture(i, add, w, h, 0.004, 0.22);
      for (const d of [-1, 1]) {
        add(cube, gold, 0, (d * (h + 0.018)) / 2, 0, [w + 0.036, 0.018, 0.02]);
        add(cube, gold, (d * (w + 0.018)) / 2, 0, 0, [0.018, h + 0.036, 0.02]);
      }
      add(cube, stone, 0, -1.42, -0.02, [w + 0.4, 0.16, 0.3]);
      add(cube, glow, 0, -1.335, 0.04, [w + 0.2, 0.012, 0.012]).castShadow = false;
      title(i, g, h / 2 + 0.27, 0.004, w, { color: "#fff0d2" });
      const { canvas: image, c } = board(256, 128);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = `500 74px ${SANS}`;
      c.fillText(`${k + 1} / ${honours}`, 128, 88);
      const { o } = print(4, image, 0.42, 0.21, "#d9b274");
      g.add(o);
      o.position.set(0, -h / 2 - 0.2, 0.004);
    });
  }

  /* ---------- Contact: a garden ---------- */

  const helloInk: THREE.MeshBasicMaterial[] = [];
  /** Middle of the paved circle, and where the walk ends. */
  const LAWN = { z: ENDS[5][0] - 14.4, end: ENDS[5][0] - 11 };
  const garden = createGarden({ x: EAST, z: LAWN.z, door: ENDS[5][0] - 0.3, low: LOW, eye: new THREE.Vector3(EAST, LOW + EYE, LAWN.end), phone, dark, renderer, gold, florist, mosaics, lit: (m) => lit(m), keep });
  groups[5].add(garden.group);
  {
    const r = 5;
    const { wide } = PLAN[r];
    const [z0] = ENDS[r];
    const half = wide / 2;
    const pavilion = shell("#f4e6e0", r, half, LOW, PLAN[r].high, EAST);
    for (const s of [-1, 1]) block(r, pavilion, [EAST + s * 1.3, EAST + s * half], [LOW, LOW + 4.4], [z0 - 0.3, z0 - 0.6]);
    block(r, pavilion, [EAST - 1.3, EAST + 1.3], [LOW + DOOR.h + 0.12, LOW + 4.4], [z0 - 0.3, z0 - 0.6]);
    // The greeting hangs in the flower arch, on an ivory board.
    const back = LAWN.z - ARCH.back + 0.1;
    const hello = hang(r, phone ? 2.3 : 2.14, z0 - back - 0.05, "#3b1f2c");
    helloInk.push(hello);
    const paper = lit(new S({ color: "#fbf3ee", roughness: 0.7, envMapIntensity: 0.5 }));
    const wideBoard = phone ? 2.5 : 3.1;
    const tallBoard = phone ? 1 : 1.24;
    block(r, paper, [EAST - wideBoard / 2, EAST + wideBoard / 2], [LOW + 2 - tallBoard / 2, LOW + 2 + tallBoard / 2], [back, back - 0.04]);
    block(r, gold, [EAST - wideBoard / 2 - 0.02, EAST + wideBoard / 2 + 0.02], [LOW + 1.98 - tallBoard / 2, LOW + 2.02 + tallBoard / 2], [back - 0.01, back - 0.035]);
    for (const s of [-1, 1]) block(r, gold, [EAST + s * wideBoard * 0.36 - 0.005, EAST + s * wideBoard * 0.36 + 0.005], [LOW + 2 + tallBoard / 2, LOW + 2.95], [back - 0.015, back - 0.025]);
    rooms[r].carved.forEach((t) => {
      carve(r, t, EAST, LOW + 3.75, z0 - 0.62, Math.PI, "#7d5a22");
    });
    for (const s of [-1, 1]) {
      lamp(r, EAST + s * 2.6, LOW + 2.2, z0 - 0.6, Math.PI, { power: 0.5 });
      // Lanterns on posts beside the way.
      for (const [x, z] of [[2.5, z0 - 5.2], [3.95, LAWN.z - 2.9]]) {
        block(r, brass, [EAST + s * x - 0.025, EAST + s * x + 0.025], [LOW, LOW + 2.1], [z - 0.025, z + 0.025]);
        lamp(r, EAST + s * x, LOW + 2.2, z, (-s * Math.PI) / 2.6, { power: 0.8 });
      }
    }
    const leg = keep(new THREE.CylinderGeometry(0.02, 0.014, 1, 12));
    rooms[r].works.forEach((work, k) => {
      const i = indexOf(r, k);
      const { s, x, z } = slot(r, k, 1.8);
      const h = work.shape < 1 ? 1.65 : 1.4;
      const w = h * work.shape;
      const { g: easel, add } = exhibit(i, x, LOW + 1.6, z, -s * 0.48, w, h);
      picture(i, add, w, h, 0.012, 0.12);
      add(moulding(w, h, 0.07), walnut, 0, 0, 0);
      add(cube, walnut, 0, -h / 2 - 0.09, 0.04, [w + 0.3, 0.045, 0.12]);
      for (const d of [-1, 1]) add(leg, walnut, d * (w * 0.32 + 0.08), -0.35, -0.05, [1, 2.5, 1]).rotation.z = d * 0.07;
      add(leg, walnut, 0, -0.4, -0.38, [1, 2.4, 1]).rotation.x = 0.24;
      add(cube, stone, 0, h / 2 + 0.4, -0.01, [1.95, 0.52, 0.03]);
      add(cube, brass, 0, h / 2 + 0.4, -0.014, [1.98, 0.55, 0.024]);
      title(i, easel, h / 2 + 0.38, 0.012, 1.85, { color: "#fff0d2" });
    });
  }

  /* ---------- Light ---------- */

  const fill = new THREE.HemisphereLight("#fff3e0", "#b08a5c", 1);
  const sun = new THREE.DirectionalLight("#ffdca6", 0);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 50 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(fill, sun, sun.target);
  const beams = Array.from({ length: phone ? 2 : 3 }, () => {
    const light = new THREE.SpotLight("#ffe0b0", 0, 9, 0.52, 0.65, 2);
    light.castShadow = true;
    light.shadow.mapSize.setScalar(phone ? 512 : 1024);
    light.shadow.camera.near = 0.4;
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.02;
    light.shadow.radius = 6;
    scene.add(light, light.target);
    return { light, stop: -1 };
  });

  /* ---------- Path ---------- */

  const path = stops.map((s, i) => {
    const pos = new THREE.Vector3();
    const aim = new THREE.Vector3();
    const e = exhibits[i];
    const [z0, z1] = ENDS[s.room];
    const mid = axis(s.room);
    const way = stops.slice(0, i).filter((x) => x.room === s.room && x.passage).length;
    if (s.room === 0) {
      const k = i;
      if (k === 0) {
        pos.set(-3.1, 0, 0.3);
        aim.set(-2, 1.95, WALL);
      } else if (e) {
        pos.set(e.at.x - 1.3, 0, -2.3);
        aim.set(e.at.x + 0.45, 1.95, WALL);
      } else {
        pos.set([5.6, AXIS, AXIS][way], 0, [-3.6, -8.1, -12.6][way]);
        aim.set(AXIS, [0.9, -1.7, LOW + 1.7][way], [-9.5, -14, LANDING - 2][way]);
      }
    } else if (s.room === 4 && e) {
      // The visitor stands still here, and the stage turns.
      pos.set(mid, 0, STAGE.z + STAGE.r + 3.15);
      aim.set(mid, LOW + 1.82, STAGE.z);
    } else if (e && s.work?.art) {
      // In front of each painting, a little towards the middle of the room.
      pos.copy(e.at).addScaledVector(e.facing, s.work.art === "round" ? 4.7 : 3.5).setY(0);
      pos.x = lerp(mid, pos.x, 0.86);
      aim.copy(e.at).setY(LOW + (s.work.art === "round" ? 2.06 : 1.9));
    } else if (e) {
      const side = Math.sign(e.at.x - mid);
      pos.set(mid + side * (s.room === 1 ? 0.75 : -0.55), 0, e.at.z + [0, 3.4, 3, 3.3, 0, 3.1][s.room]);
      aim.set(mid + side * [0, 2.15, 1.2, 1.5, 0, 1.2][s.room], LOW + (s.room === 1 ? 1.84 : 1.78), e.at.z - 0.2);
    } else if (i === stops.length - 1) {
      // The walk ends in the circle of benches, in front of the flower arch.
      pos.set(mid, 0, LAWN.end);
      aim.set(mid, LOW + 1.95, LAWN.z - ARCH.back);
    } else if (s.room === 2 && s.passage) {
      // Turn right, wait for the bookcase, go through the passage and turn left again.
      const z = (GATE.from + GATE.to) / 2;
      pos.set([GATE.x - 6.3, GATE.x - 0.6, EAST - 0.7][way], 0, [z + 0.5, z, z + 0.1][way]);
      aim.set([GATE.x, EAST + 1, EAST + 0.3][way], LOW + [2.15, 1.7, 1.7][way], [z, z - 0.1, z1 - 4][way]);
    } else if (s.room === 4 && s.passage && !way) {
      // Around the stage.
      pos.set(mid + 4.5, 0, STAGE.z - 0.4);
      aim.set(mid + 0.8, LOW + 1.75, z1);
    } else if (s.passage) {
      pos.set(mid, 0, z1 + 2.7);
      aim.set(mid, LOW + 1.75, z1 - 2);
    } else {
      pos.set(mid, 0, z0 - 0.5);
      aim.set(mid, LOW + [0, 2.3, 2.3, 2.62, 2.75, 2.3][s.room], z0 - 6);
    }
    return { pos, aim };
  });
  const END = path.length - 1;
  const cubic = (a: number, b: number, c: number, d: number, k: number) => {
    const [m0, m1] = [(c - a) * 0.42, (d - b) * 0.42];
    const k2 = k * k;
    const k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * b + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * c + (k3 - k2) * m1;
  };
  function along(key: "pos" | "aim", u: number, out: THREE.Vector3) {
    const i = clamp(Math.floor(u), 0, END - 1);
    // Slower at the works, quicker between them.
    const k = lerp(u - i, smooth(u - i), 0.55);
    const p = (n: number) => path[clamp(n, 0, END)][key];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return out.set(cubic(a.x, b.x, c.x, d.x, k), cubic(a.y, b.y, c.y, d.y, k), cubic(a.z, b.z, c.z, d.z, k));
  }

  /* ---------- Picture ---------- */

  const mirror = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));
  uMirror.value = mirror.texture;
  const composer = keep(new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.55, 2);
  composer.addPass(keep(bloom));
  composer.addPass(new OutputPass());

  const below = new THREE.PerspectiveCamera();
  below.matrixAutoUpdate = false;
  below.matrixWorldAutoUpdate = false;
  const flipX = new THREE.Matrix4().makeScale(-1, 1, 1);
  const flipY = new THREE.Matrix4();
  /** The room as the floor sees it. Mirrored left to right too, which keeps surfaces facing the right way. */
  function reflect() {
    const level = camera.position.y > 0.4 ? 0 : LOW;
    shineHigh.value = smoothstep(camera.position.y, 0.5, 1.3);
    shineLow.value = 1 - smoothstep(camera.position.y, -1, 0.3);
    camera.updateMatrixWorld();
    flipY.makeScale(1, -1, 1).setPosition(0, level * 2, 0);
    below.projectionMatrix.copy(camera.projectionMatrix);
    below.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    below.matrixWorldInverse.copy(flipX).multiply(camera.matrixWorldInverse).multiply(flipY);
    below.matrixWorld.copy(below.matrixWorldInverse).invert();
    for (const f of floors) f.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, below);
    renderer.setRenderTarget(null);
    for (const f of floors) f.visible = true;
  }

  let aspect = 1;
  let goal = 0;
  let at = 0;
  let glowing = -99;
  let focused: number | null = null;
  let close = 0;
  let closeTo = 1;
  let arrive = moving ? 0 : 1;
  let still = !moving;
  let wantDark = night;
  /** The room the visitor is in, and how much of each room's mood applies. */
  let here = 0;
  const mood = rooms.map((_, r) => Number(r === 0));
  const shares = rooms.map(() => 1);
  const eyes = { x: 0, y: 0, tx: 0, ty: 0 };
  const from = new THREE.Vector3();
  const target = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const tone = new THREE.Color();

  function pose() {
    const narrow = aspect < 0.9;
    along("pos", at, from);
    along("aim", at, target);
    from.y = ground(from.x, from.z) + EYE;
    if (narrow) {
      // A tall screen sees less to the sides: turn more towards the work and stand further back.
      const i = clamp(Math.round(at), 0, END);
      const e = exhibits[i];
      const near = Math.max(0, 1 - Math.abs(at - i) * 1.6);
      if (e) target.lerp(a.set(e.at.x, e.at.y + 0.2, e.at.z), near * 0.9);
      if (i === 0) target.x = lerp(target.x, -4.4, near);
      if (i === 0) from.x = lerp(from.x, -4.4, near);
      if (e && stops[i].room === 0) from.x = lerp(from.x, e.at.x, near * 0.8);
      b.copy(from).sub(target).setY(0).normalize();
      from.addScaledVector(b, 0.75 * near * Number(stops[i].room > 0 && Boolean(e)));
    }
    if (close > 0.0005) {
      const e = exhibits[closeTo]!;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      // Leaves room for the text: beside the work, or under it on phones.
      const back = narrow ? Math.max(e.w / 2 / (half * aspect * 0.86), e.h / 2 / (half * 0.42)) : Math.max(e.h / 2 / (half * 0.74), e.w / 2 / (half * aspect * 0.56));
      const slide = narrow ? 0 : half * aspect * back * 0.34;
      const k = smooth(close);
      a.set(e.at.x + e.facing.x * back + e.facing.z * slide, e.at.y - (narrow ? half * back * 0.42 : 0), e.at.z + e.facing.z * back - e.facing.x * slide);
      b.copy(a).addScaledVector(e.facing, -back);
      from.lerp(a, k);
      target.lerp(b, k);
    }
    if (arrive < 1) from.z += 5 * (1 - smooth(1 - (1 - arrive) ** 2));
    camera.position.copy(from);
    camera.lookAt(target);
    const free = 1 - close * 0.7;
    camera.rotateY(-eyes.x * 0.05 * free);
    camera.rotateX(-eyes.y * 0.03 * free);
  }

  const near: { lamp: Lamp; d: number }[] = [];
  /** Moves rooms, doors and lights to where the visitor is. */
  function follow(dt: number) {
    const z = from.z;
    here = Math.max(0, ENDS.findIndex(([, end], r) => z > end - 0.15 || r === ENDS.length - 1));
    // The mood changes while walking down the stairs, or in the doorway.
    let total = 0;
    rooms.forEach((_, r) => {
      const start = r === 1 ? LANDING + 1 : ENDS[r][0];
      const end = r === 0 ? LANDING + 1 : ENDS[r][1];
      mood[r] = (r ? smoothstep(-z, -start - 1.4, -start + 1.4) : 1) * (r < rooms.length - 1 ? 1 - smoothstep(-z, -end - 1.4, -end + 1.4) : 1);
      total += mood[r];
    });
    const sum = (pick: (m: (typeof MOODS)[number]) => number) => MOODS.reduce((n, m, r) => n + (pick(m) * mood[r]) / total, 0);
    const day = (pair: [number, number]) => lerp(pair[0], pair[1], dark);

    let changed = false;
    doors.forEach((door) => {
      const open = smooth(clamp((5 - (z - door.z)) / 3.6, 0, 1));
      if (Math.abs(open - door.open) > 0.0005) changed = true;
      door.open = open;
      door.leaves.forEach((leaf, s) => (leaf.rotation.y = (s ? -1 : 1) * open * 1.75));
      groups[door.to].visible = open > 0.001;
    });
    // The bookcase moves back a little, then from left to right into the wall.
    const wait = smoothstep(GATE.from + 2.4 - z, 0, 1.4);
    const gate = z < GATE.to ? 1 : wait * clamp((5 - (GATE.x - from.x)) / 3, 0, 1);
    if (Math.abs(gate - GATE.open) > 0.0005) changed = true;
    GATE.open = gate;
    slider.position.x = GATE.x + smooth(clamp(gate / 0.22, 0, 1)) * 0.68;
    slider.position.z = (GATE.from + GATE.to) / 2 + smooth(clamp((gate - 0.2) / 0.8, 0, 1)) * 3.02;
    groups[3].visible = gate > 0.001;
    groups[0].visible = z > LANDING - 0.5;
    for (let r = 1; r < rooms.length; r++) if (z < ENDS[r][1] - 0.5) groups[r].visible = false;

    // Lamps: ease each towards its switch, then hand the nearest ones to the shaders.
    near.length = 0;
    const lights = [...lamps, ...projector, ...bayLights];
    for (const l of bayLights) l.glow = 0.12 + 0.88 * shares[1];
    for (const l of lights) {
      const to = Number(l.on);
      if (l.shade !== unseen) {
        if (Math.abs(l.glow - to) > 0.002) dirty = Math.max(dirty, 2);
        l.glow = still ? to : damp(l.glow, to, 7, dt);
        l.shade.color.setRGB(0.32, 0.3, 0.27).lerp(tone.copy(l.tint).multiplyScalar(3).addScalar(1), l.glow);
      }
      if (groups[l.room].visible) near.push({ lamp: l, d: l.at.distanceTo(from) });
    }
    near.sort((p, q) => p.d - q.d);
    const edge = near[LAMPS]?.d ?? 99;
    for (let i = 0; i < LAMPS; i++) {
      const n = near[i];
      const v = uLamps.value[i];
      if (!n) {
        v.w = 0;
        continue;
      }
      // Fades out before another lamp takes its place.
      v.set(n.lamp.at.x, n.lamp.at.y, n.lamp.at.z, n.lamp.power * n.lamp.glow * lerp(0.6, 1, dark) * smoothstep(edge - n.d, 0, 1.2));
      uTints.value[i].copy(n.lamp.tint);
    }
    rooms.forEach((_, r) => {
      const own = lamps.filter((l) => l.room === r);
      shares[r] = own.reduce((n, l) => n + l.glow, 0) / own.length;
    });
    const share = shares.reduce((n, s, r) => n + (s * mood[r]) / total, 0);
    const kept = lerp(lerp(0.62, 0.28, dark), 1, share);

    fill.intensity = sum((m) => day(m.fill)) * kept;
    fill.color.setRGB(0, 0, 0);
    fill.groundColor.setRGB(0, 0, 0);
    MOODS.forEach((m, r) => {
      const part = mood[r] / total;
      tone.set(m.sky);
      fill.color.r += tone.r * part;
      fill.color.g += tone.g * part;
      fill.color.b += tone.b * part;
      tone.set(m.ground);
      fill.groundColor.r += tone.r * part;
      fill.groundColor.g += tone.g * part;
      fill.groundColor.b += tone.b * part;
    });
    scene.environmentIntensity = sum((m) => day(m.env)) * kept;
    bloom.strength = sum((m) => m.bloom);
    // Pale rooms only let the lamps themselves glow, so the lettering stays crisp.
    bloom.threshold = lerp(2.4, 1, clamp((bloom.strength - 0.12) / 0.24, 0, 1));
    renderer.toneMappingExposure = 0.98;
    sun.intensity = sum((m) => day(m.sun));
    kind.intensity = 0.7 * mood[0];
    const outside = here === 5;
    const [sx, sz] = outside ? [EAST, LAWN.z] : [-1.5, -5];
    if (sun.target.position.z !== sz) {
      sun.target.position.set(sx, outside ? LOW : 0.4, sz);
      sun.position.set(sx + (outside ? 7 : -14), outside ? 11 : 8.6, sz + (outside ? -13 : 6.2));
      sun.target.updateMatrixWorld();
      changed = true;
    }

    // Spotlights on the works nearest to the visitor.
    const n = beams.length;
    const start = Math.floor(at - n / 2 + 0.9);
    for (let k = start; k < start + n; k++) {
      const beam = beams[((k % n) + n) % n];
      const e = exhibits[k];
      if (beam.stop !== k || stops[k]?.room === 4) {
        if (beam.stop !== k) changed = true;
        beam.stop = k;
        if (e) {
          beam.light.position.copy(e.at).addScaledVector(e.facing, 1.9).setY(e.at.y + 2.55);
          beam.light.target.position.copy(e.at);
          beam.light.target.updateMatrixWorld();
        }
      }
      const middle = at + 0.4;
      const fade = clamp((n / 2 - Math.abs(k - middle)) / 0.7, 0, 1);
      beam.light.intensity = e ? fade * day(MOODS[stops[k].room].spots) * lerp(stops[k].room ? 0.75 : 0.2, 1, share) * (k === glowing ? 1.3 : 1) : 0;
    }
    if (changed) renderer.shadowMap.needsUpdate = true;
  }

  /** Everything that moves by itself. */
  function live() {
    if (here === 0 && from.z > WALL - 1) {
      const side = Math.atan2(from.x + 4, from.z + 6.35);
      sitter.pose(clock, clamp(side + eyes.x * 0.5, -1, 1));
      renderer.shadowMap.needsUpdate = true;
    }
    if (groups[1].visible) {
      let [first, second] = [99, 99];
      for (const p of holograms) {
        const d = p.base.position.distanceTo(from);
        const ahead = from.z - p.base.position.z;
        const want = smoothstep(ahead, -0.6, 0.6) * (1 - smoothstep(d, 8.5, 12));
        p.grow = still ? Number(want > 0.2) : damp(p.grow, want, want > p.grow ? 1.2 : 4, frameTime);
        p.h.update(clock * 0.7, p.grow);
        p.h.group.rotation.y = Math.sin(clock * 0.25 + p.stop) * 0.35 + eyes.x * 0.9;
        p.h.group.scale.setScalar(p.stop === glowing ? 1.05 : 1);
        p.beam.opacity = 0.2 * p.grow;
        p.label.opacity = smoothstep(p.grow, 0.35, 0.9);
        p.base.getObjectByName("disc")!.rotation.z = clock * 0.25;
        if (d < first) {
          second = first;
          projector[1].at.copy(projector[0].at);
          projector[1].glow = projector[0].glow;
          first = d;
          projector[0].at.copy(p.base.position);
          projector[0].glow = p.grow;
        } else if (d < second) {
          second = d;
          projector[1].at.copy(p.base.position);
          projector[1].glow = p.grow;
        }
      }
    }
    if (groups[2].visible) orrery.children.forEach((o, k) => (o.rotation.z = clock * (0.32 - k * 0.07)));
    uPlasma.uTime.value = clock;
    if (groups[5].visible) garden.update(clock, dark);
  }

  const ray = new THREE.Raycaster();
  ray.far = 11;
  const point = new THREE.Vector2();
  let frameTime = 0;
  /** Picture sharpness steps down on slow devices, and back up if that did not make it faster. */
  const SHARPNESS = [1.5, 1.15, 0.85];
  let level = 0;
  let settled = false;
  let speedBefore = 0;
  const timing = { frames: 0, time: 0, wait: 6 };
  /** Returns true when the sharpness changed. */
  function pace(dt: number) {
    if (settled || dt <= 0) return false;
    if (timing.wait > 0) {
      timing.wait -= dt;
      return false;
    }
    timing.frames++;
    timing.time += dt;
    if (timing.frames < 60) return false;
    const mean = timing.time / timing.frames;
    Object.assign(timing, { frames: 0, time: 0, wait: 1 });
    if (speedBefore && mean > speedBefore * 0.9) {
      level--;
      settled = true;
      return true;
    }
    if (mean < 0.024 || level === SHARPNESS.length - 1) {
      speedBefore = 0;
      return false;
    }
    speedBefore = mean;
    level++;
    return true;
  }

  jobs.push(async () => {
    await garden.load().catch(() => {});
    if (alive) await prepare(garden.group);
  });

  // Prepare every surface and picture before the doors open, so no door stutters. Shaders differ by
  // where they draw to, so this has to happen with an off-screen target.
  for (const g of groups) g.visible = true;
  renderer.setRenderTarget(mirror);
  void renderer.compileAsync(scene, camera).catch(() => {});
  renderer.setRenderTarget(null);
  for (const t of trash) if (t instanceof THREE.CanvasTexture) renderer.initTexture(t);

  let alive = true;
  // Paint one picture at a time so the walk stays smooth.
  void (async () => {
    for (const job of jobs) {
      if (!alive) return;
      await job();
      dirty = 3;
      await new Promise((done) => setTimeout(done, 24));
    }
  })();

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    camera.aspect = aspect;
    // Tablets are less wide than a PC screen, so they get a wider view.
    camera.fov = aspect < 0.9 ? 58 : height < 500 ? 50 : Math.min(58, (Math.atan(0.4245 * Math.max(1, 1.62 / aspect)) * 360) / Math.PI);
    // On a sideways phone the menu covers much of the view, so the picture sits a little lower.
    if (height < 500) camera.setViewOffset(width, height, 0, -26, width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    const ratio = Math.min(devicePixelRatio || 1, SHARPNESS[level]);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    // Bloom is soft, so half the pixels are enough.
    bloom.setSize((width * ratio) / 2, (height * ratio) / 2);
    mirror.setSize(Math.round((width * ratio) / 2), Math.round((height * ratio) / 2));
    uScreen.value.set(Math.floor(width * ratio), Math.floor(height * ratio));
    dirty = 3;
  }

  return {
    walk: (stop) => {
      goal = stop;
    },
    focus: (stop) => {
      focused = stop;
      if (stop !== null && exhibits[stop]) closeTo = stop;
    },
    pick: (x, y) => {
      point.set(x * 2 - 1, 1 - y * 2);
      ray.setFromCamera(point, camera);
      const seen = [...switches.filter((o) => groups[o.userData.room as number].visible), ...targets.filter((o) => groups[stops[o.userData.stop as number].room].visible)];
      const hit = ray.intersectObjects(seen, false)[0];
      if (!hit) return null;
      const { lamp: l, stop } = hit.object.userData as { lamp?: number; stop: number };
      return l === undefined ? { stop } : { lamp: l };
    },
    look: (x, y) => {
      eyes.tx = x * 2 - 1;
      eyes.ty = y * 2 - 1;
    },
    hover: (hit) => {
      const next = hit && "stop" in hit ? hit.stop : -99;
      if (next === glowing) return;
      glowing = next;
      dirty = 2;
    },
    toggle: (i) => {
      lamps[i].on = !lamps[i].on;
      dirty = 3;
    },
    lampsOn: (r) => lamps.some((l) => l.room === r && l.on),
    setLamps: (r, on) => {
      for (const l of lamps) if (l.room === r) l.on = on;
      dirty = 3;
    },
    setNight: (value) => {
      wantDark = value;
      dirty = 3;
    },
    setMoving: (value) => {
      still = !value;
      if (!value) arrive = 1;
      dirty = 3;
    },
    resize,
    frame: (dt) => {
      frameTime = dt;
      if (!still && pace(dt)) resize();
      const before = at + close * 7;
      if (still) {
        at = goal;
        close = focused === null ? 0 : 1;
        eyes.x = eyes.y = 0;
        dark = Number(wantDark);
        if (Math.abs(at + close * 7 - before) > 0.00004) dirty = 2;
        if (dirty <= 0) return;
      } else {
        clock += dt;
        at = damp(at, goal, 3.2, dt);
        close = damp(close, focused === null ? 0 : 1, 3.6, dt);
        arrive = Math.min(1, arrive + dt / 3);
        eyes.x = damp(eyes.x, eyes.tx, 3, dt);
        eyes.y = damp(eyes.y, eyes.ty, 3, dt);
        dark = damp(dark, Number(wantDark), 3, dt);
      }
      dirty--;
      turnStage();
      pose();
      follow(dt);
      live();
      // Ink on pale walls turns light when the room gets dark.
      const bright = smoothstep(shares[0] * 0.75 + (1 - dark) * 0.7, 0.3, 0.55);
      for (const { m } of inks) m.color.set("#f6e7cb").lerp(tone.set("#17120f"), bright);
      helloInk[0].color.set("#3b1f2c");
      for (const { o, m, y, reach } of carved) {
        const seen = (1 - smoothstep(o.position.distanceTo(from), reach, reach + 3)) * (1 - close);
        m.opacity = seen * 0.85;
        o.visible = seen > 0.01;
        o.position.y = y - (1 - seen) * 0.07;
      }
      // The text panel repeats the title, so hide it up close.
      captions.forEach((label, i) => label && (label.visible = i !== closeTo || close < 0.35));
      // The garden has no polished floor.
      if (from.z > ENDS[5][0] - 1) reflect();
      composer.render();
    },
    dispose: () => {
      alive = false;
      trash.forEach((x) => x.dispose());
      for (const { light } of beams) light.dispose();
      sun.dispose();
      sitter.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
