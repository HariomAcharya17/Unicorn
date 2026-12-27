import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/*
 * Scanned furniture and plants for the project room and the garden, from Poly Haven (CC0): see README.md.
 * Every piece is loaded once and drawn at all its places together.
 */
export type Piece = "chair" | "table" | "plant" | "vase" | "tea" | "vinca";

export interface Place {
  x: number;
  y: number;
  z: number;
  turn: number;
  size?: number;
}

export async function furnish(piece: Piece, places: Place[], finish: (m: THREE.MeshStandardMaterial) => THREE.Material, keep: <T extends { dispose: () => void }>(x: T) => T) {
  const { scene } = await new GLTFLoader().loadAsync(`/gallery/furniture/${piece}.gltf`);
  scene.updateMatrixWorld(true);
  const group = new THREE.Group();
  const spot = new THREE.Object3D();
  const finished = new Map<THREE.Material, THREE.Material>();
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const raw = o.material as THREE.MeshStandardMaterial;
    if (!finished.has(raw)) {
      for (const map of [raw.map, raw.normalMap, raw.roughnessMap, raw.metalnessMap, raw.aoMap]) if (map) keep(map);
      finished.set(raw, finish(raw));
    }
    const all = new THREE.InstancedMesh(keep(o.geometry as THREE.BufferGeometry), finished.get(raw)!, places.length);
    places.forEach((p, k) => {
      spot.position.set(p.x, p.y, p.z);
      spot.rotation.set(0, p.turn, 0);
      spot.scale.setScalar(p.size ?? 1);
      spot.updateMatrix();
      all.setMatrixAt(k, spot.matrix.clone().multiply(o.matrixWorld));
    });
    all.receiveShadow = true;
    all.frustumCulled = false;
    group.add(all);
  });
  return group;
}
