import * as THREE from "three";
import { FIT, plasma } from "../lib/plasma";

/*
 * Machine learning built into the rooms: a network on the first wall that runs a forward pass, light
 * that descends the stairs to the minimum of a loss surface, and signals along the floors.
 * All of them take their colour from "plasma", the colour scale of many plots in the field.
 */
type Keep = <T extends { dispose: () => void }>(x: T) => T;

export const plasmaColor = (t: number) => {
  const [r, g, b] = plasma(t);
  return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
};
const vec = (c: number[]) => `vec3(${c.map((x) => x.toFixed(6)).join(",")})`;
const PLASMA = /* glsl */ `
  vec3 plasma(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c = ${vec(FIT[0])} + t * (${vec(FIT[1])} + t * (${vec(FIT[2])} + t * (${vec(FIT[3])} + t * (${vec(FIT[4])} + t * (${vec(FIT[5])} + t * ${vec(FIT[6])})))));
    return pow(clamp(c, 0.0, 1.0), vec3(2.2));
  }`;

export function createLab(keep: Keep) {
  const shared = { uTime: { value: 0 }, uDark: { value: 0 } };
  const shader = (vertexShader: string, fragmentShader: string, more: THREE.ShaderMaterialParameters = {}) =>
    keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, vertexShader, fragmentShader: PLASMA + fragmentShader, transparent: true, depthWrite: false, ...more }));

  const PLACE = /* glsl */ `
    varying vec3 vAt;
    void main() {
      vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      p = modelMatrix * p;
      vAt = p.xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`;
  /** A line of light in the floor. Signals run along it in walking direction. */
  const flow = shader(PLACE, /* glsl */ `
    uniform float uTime, uDark; varying vec3 vAt;
    void main() {
      float k = fract(vAt.z / 9.0 + uTime * 0.16);
      float pulse = pow(k, 9.0) * smoothstep(1.0, 0.985, k);
      vec3 c = plasma(0.12 + 0.68 * k);
      vec3 rest = mix(vec3(0.42, 0.43, 0.47), vec3(0.3, 0.31, 0.36), uDark);
      gl_FragColor = vec4(mix(rest, c * mix(1.1, 2.6, uDark), pulse), 0.55 + 0.45 * pulse);
    }`);
  /** The front edge of a step; light falls from step to step. */
  const descent = shader(PLACE, /* glsl */ `
    uniform float uTime, uDark; varying vec3 vAt;
    void main() {
      float down = clamp(-vAt.y / 3.06, 0.0, 1.0);
      float at = fract(uTime * 0.17) * 1.5;
      float pulse = exp(-pow((down - at) * 7.0, 2.0));
      vec3 c = plasma(0.92 - down * 0.8);
      gl_FragColor = vec4(c * mix(0.7, 0.85, uDark) + (c + 0.25) * pulse * 1.7, 1.0);
    }`, { transparent: false, depthWrite: true });
  /** Status lights of the archive. Each blinks at its own pace. */
  const status = shader(PLACE, /* glsl */ `
    uniform float uTime, uDark; varying vec3 vAt;
    void main() {
      float id = fract(sin(dot(floor(vAt * 37.0), vec3(12.99, 78.23, 37.72))) * 43758.5);
      float on = 0.35 + 0.65 * smoothstep(0.25, 0.6, 0.5 + 0.5 * sin(uTime * (0.6 + id * 2.4) + id * 40.0));
      gl_FragColor = vec4(plasma(0.15 + id * 0.65) * on * mix(1.2, 2.6, uDark), 1.0);
    }`, { transparent: false, depthWrite: true });

  /**
   * A network on a wall, `wide` by `high` metres with its middle at the origin. A forward pass runs
   * through it from left to right, towards the stairs. `calm` are the parts behind lettering:
   * middle and half size.
   */
  function network(wide: number, high: number, calm: [THREE.Vector4, THREE.Vector4]) {
    const group = new THREE.Group();
    let seed = 19;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const LAYERS = 11;
    const layers = Array.from({ length: LAYERS }, (_, l) => {
      const many = [4, 6, 8, 9, 8, 7, 8, 9, 7, 5, 3][l];
      return Array.from({ length: many }, (_, i) => ({ x: ((l + 0.5) / LAYERS - 0.5) * wide + (rand() - 0.5) * 0.3, y: ((i + 0.5) / many - 0.5) * high + (rand() - 0.5) * 0.16, bias: rand() }));
    });
    const position: number[] = [];
    const extra: number[] = [];
    const index: number[] = [];
    for (let l = 0; l < LAYERS - 1; l++)
      for (const a of layers[l]) {
        const near = [...layers[l + 1]].sort((p, q) => Math.abs(p.y - a.y) - Math.abs(q.y - a.y)).slice(0, 4);
        for (const b of near) {
          const weight = rand() ** 1.6;
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const long = Math.hypot(dx, dy);
          const half = 0.0022 + weight * 0.0034;
          const [nx, ny] = [(-dy / long) * half, (dx / long) * half];
          const v = position.length / 3;
          for (const [p, k] of [[a, 0], [b, 1]] as const) for (const s of [-1, 1]) {
            position.push(p.x + nx * s, p.y + ny * s, 0);
            extra.push(l + k, weight);
          }
          index.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
        }
      }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("extra", new THREE.Float32BufferAttribute(extra, 2));
    g.setIndex(index);
    const FADE = /* glsl */ `
      uniform float uTime, uDark; uniform vec4 uCalm[2]; uniform vec2 uHalf;
      float quiet(vec2 p) {
        float far = min(length(max(abs(p - uCalm[0].xy) - uCalm[0].zw, 0.0)), length(max(abs(p - uCalm[1].xy) - uCalm[1].zw, 0.0)));
        float edge = smoothstep(uHalf.y, uHalf.y - 0.7, abs(p.y)) * smoothstep(uHalf.x, uHalf.x - 0.8, abs(p.x));
        return mix(0.05, 1.0, smoothstep(0.0, 0.5, far)) * edge;
      }
      float wave(float layer) {
        float w = fract(uTime * 0.09) * ${(LAYERS + 5).toFixed(1)} - 2.0;
        float behind = w - layer;
        return behind > 0.0 ? exp(-behind * 0.85) : exp(-behind * behind * 7.0);
      }`;
    const more = { uniforms: { ...shared, uCalm: { value: calm }, uHalf: { value: new THREE.Vector2(wide / 2, high / 2) } } };
    const edges = new THREE.Mesh(
      g,
      shader("attribute vec2 extra; varying vec2 vExtra; varying vec2 vP; void main() { vExtra = extra; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", `
        varying vec2 vExtra; varying vec2 vP; ${FADE}
        void main() {
          float go = wave(vExtra.x) * (0.25 + 0.75 * vExtra.y);
          vec3 c = plasma(0.1 + 0.075 * vExtra.x);
          vec3 rest = mix(vec3(0.16, 0.16, 0.19), vec3(0.62, 0.64, 0.74), uDark);
          gl_FragColor = vec4(mix(rest, c * mix(1.0, 2.8, uDark), clamp(go * 1.4, 0.0, 1.0)), (mix(0.2, 0.17, uDark) + go * 0.75) * quiet(vP));
        }`, more),
    );
    const flat = layers.flatMap((row, l) => row.map((n) => ({ ...n, l })));
    const dot = keep(new THREE.InstancedBufferGeometry());
    const plane = new THREE.PlaneGeometry(1, 1);
    dot.index = plane.index;
    dot.setAttribute("position", plane.attributes.position);
    dot.setAttribute("node", new THREE.InstancedBufferAttribute(new Float32Array(flat.flatMap((n) => [n.x, n.y, n.l, n.bias])), 4));
    dot.instanceCount = flat.length;
    const nodes = new THREE.Mesh(
      dot,
      shader("attribute vec4 node; varying vec2 vUv; varying vec2 vP; varying vec2 vNode; void main() { vUv = position.xy * 2.0; vP = node.xy; vNode = node.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * (0.15 + 0.07 * node.w) + node.xy, 0.004, 1.0); }", `
        varying vec2 vUv; varying vec2 vP; varying vec2 vNode; ${FADE}
        void main() {
          float d = length(vUv);
          float w = fwidth(d);
          float body = 1.0 - smoothstep(0.42 - w, 0.42 + w, d);
          float rim = 1.0 - smoothstep(0.05, 0.05 + w * 1.5, abs(d - 0.42));
          float go = wave(vNode.x) * (0.35 + 0.65 * vNode.y);
          vec3 c = plasma(0.1 + 0.075 * vNode.x) * mix(1.0, 3.0, uDark);
          vec3 rest = mix(vec3(0.16, 0.16, 0.19), vec3(0.7, 0.72, 0.82), uDark);
          float halo = exp(-d * d * 5.0) * go * 0.5;
          float a = max(max(body * (0.1 + 0.9 * go), rim * (0.3 + 0.6 * go)), halo);
          gl_FragColor = vec4(mix(rest, c, clamp(go * 1.8, 0.0, 1.0)), a * quiet(vP) * (1.0 - smoothstep(0.85, 1.0, d)));
        }`, more),
    );
    edges.frustumCulled = nodes.frustumCulled = false;
    group.add(edges, nodes);
    return group;
  }

  /** The foot of the stairs: contours of a loss surface, and a step-by-step path into its minimum. */
  const surface = shader("varying vec2 vP; void main() { vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", /* glsl */ `
    uniform float uTime, uDark; varying vec2 vP;
    float loss(vec2 p) { return dot(p * vec2(0.85, 1.12), p * vec2(0.85, 1.12)) + 0.12 * sin(p.x * 5.0 + 1.0) * cos(p.y * 4.0) * min(1.0, dot(p, p) * 2.0); }
    vec2 path(float n) { float r = 0.84 * pow(0.7, n); float a = 0.7 + n * 0.95; return r * vec2(cos(a), sin(a)); }
    float bar(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
    void main() {
      float r = length(vP);
      float z = loss(vP);
      float line = abs(fract(sqrt(max(z, 0.0)) * 11.0) - 0.5) * 2.0;
      float w = fwidth(sqrt(max(z, 0.0)) * 11.0) * 2.0;
      float ink = smoothstep(1.0 - 0.1 - w, 1.0, line);
      vec3 c = plasma(0.08 + 0.85 * clamp(sqrt(max(z, 0.0)), 0.0, 1.0));
      vec3 col = mix(vec3(0.013, 0.014, 0.018), c * 1.5, ink * 0.85) + c * 0.05;
      float now = mod(uTime * 1.3, 11.0);
      for (int i = 0; i < 8; i++) {
        float n = float(i);
        float seen = smoothstep(n, n + 0.6, now);
        float d = bar(vP, path(n), path(n + seen));
        float f = fwidth(vP.x);
        col = mix(col, vec3(1.6), (1.0 - smoothstep(0.004, 0.004 + f * 1.5, d)) * step(0.01, seen) * 0.9);
        col = mix(col, vec3(2.2), 1.0 - smoothstep(0.016, 0.016 + f * 1.5, length(vP - path(n + seen))));
      }
      gl_FragColor = vec4(col, 1.0 - smoothstep(0.985, 1.0, r));
    }`);

  return {
    flow,
    descent,
    status,
    surface,
    network,
    update: (clock: number, dark: number) => {
      shared.uTime.value = clock;
      shared.uDark.value = dark;
    },
  };
}
