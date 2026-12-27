import * as THREE from "three";

type Keep = <T extends { dispose: () => void }>(x: T) => T;
export interface Bloom {
  x: number;
  y: number;
  z: number;
  /** Where the flower faces. */
  to: THREE.Vector3;
  size: number;
  color: string;
}

export const PETALS = ["#f3c3cc", "#e58fa6", "#fbeee6", "#d8698c", "#f6d3c4", "#cdb4dc"];

/** One full garden rose, about one unit wide, facing +y: rings of cupped petals around a bud. */
function rose() {
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const v = new THREE.Vector3();
  const rings = [
    { count: 7, open: 1.28, long: 0.52, wide: 0.42, up: 0 },
    { count: 6, open: 0.98, long: 0.46, wide: 0.38, up: 0.03 },
    { count: 6, open: 0.66, long: 0.4, wide: 0.32, up: 0.05 },
    { count: 5, open: 0.38, long: 0.34, wide: 0.26, up: 0.06 },
    { count: 4, open: 0.14, long: 0.29, wide: 0.2, up: 0.07 },
  ];
  const N = 3;
  rings.forEach((ring, r) => {
    for (let k = 0; k < ring.count; k++) {
      const a = ((k + (r % 2) / 2) / ring.count) * Math.PI * 2 + r * 0.4;
      const wild = Math.sin(k * 12.9 + r * 7.7) * 0.09;
      const base = position.length / 3;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const u = (i / N) * 2 - 1;
          const t = j / N;
          const wide = ring.wide * Math.sin(Math.PI * (0.12 + t * 0.7)) ** 0.7;
          // The petal cups inwards and its rim rolls back.
          const lean = (ring.open + wild) * (0.55 + 0.6 * t);
          const long = ring.long * (t - 0.07 * u * u * t);
          v.set(u * wide, Math.cos(lean) * long + ring.up + u * u * 0.07, Math.sin(lean) * long + 0.03 - u * u * 0.06 * (1 - r / 6));
          v.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a);
          position.push(v.x, v.y, v.z);
          const tone = 0.62 + 0.38 * t - r * 0.045;
          color.push(tone, tone * (0.86 + 0.14 * t), tone * (0.88 + 0.12 * t));
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const p = base + j * (N + 1) + i;
          index.push(p, p + 1, p + N + 1, p + 1, p + N + 2, p + N + 1);
        }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A single green leaf, one unit long along +y. */
function leaf() {
  const g = new THREE.PlaneGeometry(1, 1, 2, 3).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, t] = [p.getX(i) * 2, p.getY(i)];
    p.setXYZ(i, u * 0.24 * Math.sin(Math.PI * Math.min(1, 0.04 + t * 0.97)) ** 0.8, t, Math.abs(u) * 0.07 - t * t * 0.22);
  }
  g.computeVertexNormals();
  return g;
}

/** Shapes and materials for flowers; `place` draws any number of them with their leaves. */
export function createFlorist(finish: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial, keep: Keep) {
  const flower = keep(rose());
  const green = keep(leaf());
  const petal = finish(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.6 }));
  const foliage = finish(new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.6 }));
  const spot = new THREE.Object3D();
  const tone = new THREE.Color();
  return (blooms: Bloom[], leaves = 3, shadow = false) => {
    const group = new THREE.Group();
    const all = new THREE.InstancedMesh(flower, petal, blooms.length);
    const greens = new THREE.InstancedMesh(green, foliage, Math.max(1, blooms.length * leaves));
    const twist = new THREE.Quaternion();
    blooms.forEach((b, i) => {
      spot.position.set(b.x, b.y, b.z);
      spot.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, b.to).multiply(twist.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, i * 2.4));
      spot.scale.setScalar(b.size);
      spot.updateMatrix();
      all.setMatrixAt(i, spot.matrix);
      all.setColorAt(i, tone.set(b.color));
      for (let k = 0; k < leaves; k++) {
        const n = i * leaves + k;
        spot.position.set(b.x, b.y, b.z).addScaledVector(b.to, -b.size * 0.05);
        spot.rotation.set(1.1 + Math.sin(n * 3.1) * 0.5, n * 2.17, Math.sin(n * 1.7) * 0.6, "YXZ");
        spot.scale.setScalar(b.size * (1.05 + 0.35 * Math.sin(n * 5.3)));
        spot.updateMatrix();
        greens.setMatrixAt(n, spot.matrix);
        greens.setColorAt(n, tone.setHSL(0.27 + Math.sin(n * 4.1) * 0.03, 0.3, 0.2 + Math.sin(n * 2.9) * 0.06));
      }
    });
    for (const o of leaves ? [all, greens] : [all]) {
      o.castShadow = shadow;
      o.receiveShadow = true;
      o.frustumCulled = false;
      group.add(o);
    }
    return group;
  };
}
