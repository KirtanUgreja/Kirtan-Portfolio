// Small geometry helpers shared by the sky modules.
import { BufferAttribute, BufferGeometry, Matrix4, Mesh, Object3D, Vector3 } from 'three';
import type { InterleavedBufferAttribute } from 'three';

export const DEG = Math.PI / 180;
export const UP = new Vector3(0, 1, 0);

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

// Direction for a pitch (up) and yaw (to the left) in degrees, with the city straight ahead along -z.
export function forward(pitchDeg: number, yawDeg: number) {
  const p = pitchDeg * DEG, y = yawDeg * DEG;
  return new Vector3(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function toFloat(a: BufferAttribute | InterleavedBufferAttribute) {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new BufferAttribute(out, a.itemSize);
}

// A mesh's geometry in the coordinates of `root` (metres), with quantised attributes turned back into floats.
// Without a root, in world coordinates.
export function bake(mesh: Mesh, root?: Object3D) {
  const src = mesh.geometry, g = new BufferGeometry();
  for (const [name, attr] of Object.entries(src.attributes)) g.setAttribute(name, toFloat(attr as BufferAttribute));
  if (src.index) g.setIndex(src.index.clone());
  const m = root ? new Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld) : mesh.matrixWorld.clone();
  g.applyMatrix4(m);
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

// Screen position (CSS px) of a world point; z > 1 means behind the camera.
export function toScreen(p: Vector3, cam: { matrixWorldInverse: Matrix4; projectionMatrix: Matrix4 }, w: number, h: number, out = new Vector3()) {
  out.copy(p).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);
  const behind = out.z > 1 || out.z < -1;
  return out.set((out.x + 1) / 2 * w, (1 - out.y) / 2 * h, behind ? 2 : out.z);
}
