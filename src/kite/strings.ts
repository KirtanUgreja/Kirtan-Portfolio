// Kite strings: ribbons that stay a fixed number of CSS pixels wide on screen at any distance
// (uRes is the canvas size in CSS px, so the width doesn't shrink on high-density screens).
// The caller writes world points into `points`; update() clips them at the camera's near plane
// (a string can start behind the camera) and uploads them.
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial, Vector2, Vector3,
} from 'three';

const VS = /* glsl */ `
  attribute vec3 prev; attribute vec3 next; attribute float side; attribute float along;
  uniform vec2 uRes; uniform float uWidth;
  varying float vSide; varying float vAlong;
  void main() {
    mat4 vp = projectionMatrix * viewMatrix;
    vec4 c = vp * vec4(position, 1.0);
    vec4 p = vp * vec4(prev, 1.0);
    vec4 n = vp * vec4(next, 1.0);
    vec2 d = (n.xy / n.w - p.xy / p.w) * uRes;
    vSide = side; vAlong = along;
    if (dot(d, d) < 1e-8) { gl_Position = c; return; }
    vec2 nrm = normalize(vec2(-d.y, d.x));
    c.xy += nrm * side * uWidth / uRes * c.w;
    gl_Position = c;
  }
`;

const FS = /* glsl */ `
  uniform vec3 uColor; uniform float uAlpha; uniform float uWidth; uniform float uFade;
  varying float vSide; varying float vAlong;
  void main() {
    float edge = 1.0 - smoothstep(1.0 - 1.4 / max(uWidth, 1.0), 1.0, abs(vSide));
    float fade = uFade > 0.0 ? smoothstep(0.0, uFade, vAlong) : 1.0;   // vAlong: 0 at the hand, 1 at the kite
    gl_FragColor = vec4(uColor, uAlpha * edge * fade);
    #include <colorspace_fragment>
  }
`;

// fade: how much of the string, from the hand end, fades in (0 = none, 0.4 = the lower 40%)
export function stringMaterial(res: { value: Vector2 }, widthPx: number, color: Color, alpha: number, fade = 0) {
  return new ShaderMaterial({
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: { uRes: res, uWidth: { value: widthPx }, uColor: { value: color }, uAlpha: { value: alpha }, uFade: { value: fade } },
  });
}

const _f = new Vector3();
const _d = new Vector3();

export class StringLine {
  readonly mesh: Mesh;
  readonly points: Vector3[];
  private pos: BufferAttribute;
  private prev: BufferAttribute;
  private next: BufferAttribute;
  private clipped: Vector3[];
  enabled = true;

  constructor(readonly n: number, material: ShaderMaterial) {
    this.points = Array.from({ length: n }, () => new Vector3());
    this.clipped = Array.from({ length: n }, () => new Vector3());
    const v = n * 2;
    const mk = () => new BufferAttribute(new Float32Array(v * 3), 3).setUsage(DynamicDrawUsage);
    this.pos = mk(); this.prev = mk(); this.next = mk();
    const side = new Float32Array(v), along = new Float32Array(v);
    for (let i = 0; i < n; i++) { side[i * 2] = -1; side[i * 2 + 1] = 1; along[i * 2] = along[i * 2 + 1] = i / (n - 1); }
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new BufferGeometry();
    g.setAttribute('position', this.pos); g.setAttribute('prev', this.prev); g.setAttribute('next', this.next);
    g.setAttribute('side', new BufferAttribute(side, 1));
    g.setAttribute('along', new BufferAttribute(along, 1));
    g.setIndex(idx);
    this.mesh = new Mesh(g, material);
    this.mesh.frustumCulled = false;
  }

  // Keep only the part of the string in front of the camera (depth > near), then upload.
  update(camPos: Vector3, camDir: Vector3, near: number) {
    if (!this.enabled) { this.mesh.visible = false; return; }
    const P = this.points, C = this.clipped, n = this.n;
    const depth = (p: Vector3) => _d.subVectors(p, camPos).dot(camDir);
    let first = -1, last = -1;
    for (let i = 0; i < n; i++) if (depth(P[i]) > near) { if (first < 0) first = i; last = i; }
    if (first < 0) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    for (let i = 0; i < n; i++) C[i].copy(P[Math.min(Math.max(i, first), last)]);
    // move the cut ends onto the near plane, so the string reaches the screen edge
    if (first > 0) {
      const a = P[first - 1], b = P[first], da = depth(a), db = depth(b);
      _f.copy(a).lerp(b, (near - da) / (db - da));
      for (let i = 0; i < first; i++) C[i].copy(_f);
    }
    if (last < n - 1) {
      const a = P[last], b = P[last + 1], da = depth(a), db = depth(b);
      _f.copy(a).lerp(b, (da - near) / (da - db));
      for (let i = last + 1; i < n; i++) C[i].copy(_f);
    }
    const pa = this.pos.array as Float32Array, pr = this.prev.array as Float32Array, nx = this.next.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const c = C[i], p = C[Math.max(i - 1, 0)], q = C[Math.min(i + 1, n - 1)];
      for (let s = 0; s < 2; s++) {
        const o = (i * 2 + s) * 3;
        pa[o] = c.x; pa[o + 1] = c.y; pa[o + 2] = c.z;
        pr[o] = p.x; pr[o + 1] = p.y; pr[o + 2] = p.z;
        nx[o] = q.x; nx[o + 1] = q.y; nx[o + 2] = q.z;
      }
    }
    this.pos.needsUpdate = true; this.prev.needsUpdate = true; this.next.needsUpdate = true;
  }
}

// A sagging string from the hand to the kite: a quadratic curve pulled down by its own weight.
export function sagCurve(out: Vector3[], hand: Vector3, knot: Vector3, sag: number, sway: number) {
  const n = out.length;
  const len = hand.distanceTo(knot);
  const cx = (hand.x + knot.x) / 2 + sway * len * 0.02, cy = (hand.y + knot.y) / 2 - sag * len, cz = (hand.z + knot.z) / 2 + sag * len * 0.25;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), u = 1 - t;
    out[i].set(
      u * u * hand.x + 2 * u * t * cx + t * t * knot.x,
      u * u * hand.y + 2 * u * t * cy + t * t * knot.y,
      u * u * hand.z + 2 * u * t * cz + t * t * knot.z,
    );
  }
}
