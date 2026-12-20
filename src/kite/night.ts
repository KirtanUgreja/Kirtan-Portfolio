// Night on Uttarayan. After dark people tie tukkal, small paper lanterns with a candle inside, along a kite's
// string one below another, so every string carries a line of warm lights up into the sky. `Lanterns` hangs
// them on one string; `Stars` scatters a few faint stars far behind the kites. Both are point sprites (one
// draw call each) and only show at night.
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Points, ShaderMaterial, Vector3 } from 'three';

const LANTERN_VS = /* glsl */ `
  attribute float aSize; attribute float aPhase; attribute vec3 aColor; attribute float aOn;
  uniform float uScale; uniform float uSize; uniform float uTime; uniform float uFlicker;
  varying vec3 vColor; varying float vI;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // a candle in paper: a slow breath and a quicker flicker, different for each lantern
    float f = 1.0 + uFlicker * (0.09 * sin(uTime * 2.1 + aPhase * 6.3) + 0.06 * sin(uTime * 9.3 + aPhase * 17.0));
    vI = f * aOn;
    vColor = aColor;
    gl_PointSize = aOn > 0.5 ? max(aSize * uSize * uScale / max(-mv.z, 0.001), 1.5) : 0.0;
  }
`;

const LANTERN_FS = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vColor; varying float vI;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = dot(q, q);
    float core = 1.0 - smoothstep(0.010, 0.045, r);     // the paper lantern itself, almost white-hot
    float glow = exp(-r * 6.0) * 0.55;                   // the light it throws into the dark
    float a = clamp(core + glow, 0.0, 1.0) * uAlpha * vI;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0, 0.94, 0.82), core), a);
    #include <colorspace_fragment>
  }
`;

const STAR_VS = /* glsl */ `
  attribute float aSize; attribute float aPhase; attribute float aBright; attribute float aOn;
  uniform float uPx; uniform float uTime; uniform float uTwinkle;
  varying float vI;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vI = aBright * (1.0 - uTwinkle * 0.45 * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase * 0.9) + aPhase * 40.0))) * aOn;
    gl_PointSize = aOn > 0.5 ? aSize * uPx : 0.0;
  }
`;

const STAR_FS = /* glsl */ `
  uniform float uAlpha; uniform vec3 uColor;
  varying float vI;
  void main() {
    float r = length(gl_PointCoord * 2.0 - 1.0);
    float a = (1.0 - smoothstep(0.15, 1.0, r)) * vI * uAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

// warm paper in candlelight: amber, gold, orange, and now and then a paler one
const WARM = ['#FFB25A', '#FFC56E', '#FF9D4A', '#FFD79A', '#FFB25A', '#FFA552'].map((c) => new Color(c));

// a small fixed sequence instead of Math.random, so the lanterns and stars look the same on every visit
function rng(seed: number) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const _a = new Vector3();

export class Lanterns {
  readonly points: Points;
  readonly material: ShaderMaterial;
  private pos: BufferAttribute;
  private on: BufferAttribute;
  private phase: Float32Array;

  // time: the canvas's wind time (it stands still with reduced motion);
  // scale: device px that one world unit covers at a distance of one unit (set by the owner on resize)
  constructor(readonly max: number, time: { value: number }, scale: { value: number }, flicker: boolean, seed = 1) {
    const r = rng(seed + 7);
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(max * 3), 3).setUsage(DynamicDrawUsage);
    this.on = new BufferAttribute(new Float32Array(max), 1).setUsage(DynamicDrawUsage);
    const size = new Float32Array(max), color = new Float32Array(max * 3);
    this.phase = new Float32Array(max);
    for (let i = 0; i < max; i++) {
      // the first lantern, just under the kite, is the biggest; the rest vary a little
      size[i] = i === 0 ? 1.15 : 0.8 + r() * 0.3;
      this.phase[i] = r();
      const c = WARM[Math.floor(r() * WARM.length)];
      color[i * 3] = c.r; color[i * 3 + 1] = c.g; color[i * 3 + 2] = c.b;
    }
    g.setAttribute('position', this.pos);
    g.setAttribute('aOn', this.on);
    g.setAttribute('aSize', new BufferAttribute(size, 1));
    g.setAttribute('aPhase', new BufferAttribute(this.phase, 1));
    g.setAttribute('aColor', new BufferAttribute(color, 3));
    this.material = new ShaderMaterial({
      vertexShader: LANTERN_VS, fragmentShader: LANTERN_FS, transparent: true, depthWrite: false,
      uniforms: { uScale: scale, uSize: { value: 0.2 }, uTime: time, uFlicker: { value: flicker ? 1 : 0 }, uAlpha: { value: 1 } },
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.points.visible = false;
  }

  set alpha(a: number) { this.material.uniforms.uAlpha.value = a; }

  // Hang them on a string. `pts` run from the hand to the kite's knot (or from the knot, knotFirst).
  // They start `first` sails under the kite and go down the string one every `gap` sails, each hanging just
  // below the string on its own short thread and swinging a little. `sail`: the kite's height in world units;
  // gap, first and size are in sails.
  place(pts: Vector3[], sail: number, t: number, knotFirst = false, gap = 0.48, first = 0.95, size = 0.24) {
    const n = pts.length, P = this.pos.array as Float32Array, O = this.on.array as Float32Array;
    const at = (i: number) => pts[knotFirst ? i : n - 1 - i];
    this.material.uniforms.uSize.value = sail * size;
    let i = 0, walked = 0, want = sail * first;
    for (let s = 0; s < n - 1 && i < this.max; s++) {
      const a = at(s), b = at(s + 1), len = a.distanceTo(b);
      while (i < this.max && walked + len >= want) {
        _a.copy(a).lerp(b, len > 0 ? (want - walked) / len : 0);
        const ph = this.phase[i] * 6.283;
        P[i * 3] = _a.x + Math.sin(t * 1.3 + ph) * sail * 0.025;
        P[i * 3 + 1] = _a.y - sail * 0.08;
        P[i * 3 + 2] = _a.z + Math.cos(t * 1.1 + ph) * sail * 0.02;
        O[i] = 1;
        i++;
        want += sail * gap;
      }
      walked += len;
    }
    for (let k = i; k < this.max; k++) O[k] = 0;
    this.pos.needsUpdate = true; this.on.needsUpdate = true;
  }

  hide() { (this.on.array as Float32Array).fill(0); this.on.needsUpdate = true; }

  dispose() { this.points.geometry.dispose(); this.material.dispose(); }
}

export class Stars {
  readonly points: Points;
  readonly material: ShaderMaterial;
  private pos: BufferAttribute;
  private on: BufferAttribute;
  private uv: Float32Array;

  constructor(readonly max: number, time: { value: number }, twinkle: boolean, seed = 3) {
    const r = rng(seed);
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(max * 3), 3);
    this.on = new BufferAttribute(new Float32Array(max), 1);
    const size = new Float32Array(max), bright = new Float32Array(max), phase = new Float32Array(max);
    this.uv = new Float32Array(max * 2);
    for (let i = 0; i < max; i++) {
      this.uv[i * 2] = r(); this.uv[i * 2 + 1] = r();
      const big = r() < 0.12;
      size[i] = big ? 2.6 + r() * 0.8 : 1.4 + r() * 0.9;      // CSS px
      bright[i] = big ? 0.75 + r() * 0.2 : 0.25 + r() * 0.4;
      phase[i] = r();
    }
    g.setAttribute('position', this.pos);
    g.setAttribute('aOn', this.on);
    g.setAttribute('aSize', new BufferAttribute(size, 1));
    g.setAttribute('aBright', new BufferAttribute(bright, 1));
    g.setAttribute('aPhase', new BufferAttribute(phase, 1));
    this.material = new ShaderMaterial({
      vertexShader: STAR_VS, fragmentShader: STAR_FS, transparent: true, depthWrite: false,
      uniforms: { uPx: { value: 1 }, uTime: time, uTwinkle: { value: twinkle ? 1 : 0 }, uAlpha: { value: 1 }, uColor: { value: new Color('#DCE4F5') } },
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = -1;
    this.points.visible = false;
  }

  // spread them over a w x h rectangle centred on (cx, cy) at depth z; about one star per `per` CSS px²
  layout(cx: number, cy: number, z: number, w: number, h: number, areaPx: number, dpr: number, per = 7000, top = 1) {
    const P = this.pos.array as Float32Array, O = this.on.array as Float32Array;
    const count = Math.min(this.max, Math.round(areaPx / per));
    for (let i = 0; i < this.max; i++) {
      const u = this.uv[i * 2], v = this.uv[i * 2 + 1] * top;    // top < 1: only the upper part of the sky
      P[i * 3] = cx + (u - 0.5) * w;
      P[i * 3 + 1] = cy + (0.5 - v) * h;
      P[i * 3 + 2] = z;
      O[i] = i < count ? 1 : 0;
    }
    this.material.uniforms.uPx.value = dpr;
    this.pos.needsUpdate = true; this.on.needsUpdate = true;
  }

  dispose() { this.points.geometry.dispose(); this.material.dispose(); }
}
