// Paper kites flying in one canvas. On wide screens two of these fill the empty margins beside the text
// (fixed, behind the page); on phones one kite flies above the text. Decoration only: everything they
// stand for is also in the page's text. They sway in the wind, lift when you point at one, dip when you
// tug one, and a kite marked `cut` can have its string cut (a click on it, or a swipe across its string).
// At night (setNight) the moon lights them from behind, their strings turn pale and carry tukkal lanterns,
// and a few stars come out far behind them.
import { Color, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import type { ShaderMaterial, Texture } from 'three';
import { Kite, type KiteParts, type Shared } from './kites';
import { crinkles, daylight, loadKiteParts, paper, setSkyLight } from './load';
import { Lanterns, Stars } from './night';
import { StringLine, sagCurve, stringMaterial } from './strings';

const DEG = Math.PI / 180;
const SAIL_H = 0.64, SAIL_W = 0.62;    // the patang's sail in model units
const FOV = 30;
const D = 10;                          // camera distance to the z = 0 plane
const TAN = Math.tan((FOV * DEG) / 2);
// page: what far kites fade toward; ink: the strings; accent: a string you can cut; thread: the bridle
const PALETTE = {
  day: { page: new Color('#FCFCFB'), ink: new Color('#26221E'), accent: new Color('#D81B60'), thread: new Color('#8E877E'), alpha: 0.85 },
  night: { page: new Color('#0B1222'), ink: new Color('#A8B3C9'), accent: new Color('#FF6B9D'), thread: new Color('#7A869E'), alpha: 0.62 },
};
type Palette = (typeof PALETTE)['day'];

export type KiteSpec = {
  id: string;
  design: string;
  at: [number, number];   // where it flies: fraction of the canvas from the left, and from the top
  size: number;           // sail height as a fraction of the canvas height
  far?: number;           // 0 near … 1 far away: paler, thinner string
  turn?: number;          // yaw in degrees, so the bow's curve shows
  cut?: boolean;          // its string can be cut
  next?: string[];        // the designs that go up after it is cut, in turn
};

type State = 'up' | 'cut' | 'wait';

type Flyer = {
  spec: KiteSpec; kite: Kite; designs: string[]; di: number; state: State;
  base: Vector3; scale: number; hz: number;   // hz: the view's height at the kite's depth
  born: number;            // when it started climbing in
  cutAt: number;           // when it was cut
  vel: Vector3; spin: number;
  lower: StringLine;       // once cut: the slack part still tied to the flyer, falling
  upper: StringLine;       // and the part trailing from the kite
  end: Vector3;            // the free end of the lower part
  loose: Vector3;          // the free end of the upper part
  lit: boolean;            // string highlighted (the pointer is close and it can be cut)
  lanterns: Lanterns;      // at night: tukkal along its string
  px: number;              // the sail's height on screen, CSS px
};

export type StageOptions = { canvas: HTMLCanvasElement; reduced: boolean; night?: boolean };

export class KiteStage {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.5, 120);
  private night: boolean;
  private pal: Palette;
  private shared: Shared = { uTime: { value: 0 }, ...daylight(), uNormalMap: { value: null }, uFog: { value: new Color() } };
  private res = { value: new Vector2(1, 1) };
  private pxScale = { value: 1 };   // device px of one world unit at a distance of one unit (lantern size)
  private stars: Stars | null = null;
  private parts: KiteParts | null = null;
  private maps = new Map<string, Promise<Texture>>();
  private flyers: Flyer[] = [];
  private gen = 0;
  private raf = 0; private last = 0;
  private t = 0;           // stage time: climbs and cuts
  private wind = 0;        // wind time: sway and flutter (stands still with reduced motion)
  private awake = 0;       // with reduced motion, draw until this stage time
  private w = 1; private h = 1;
  private disposed = false; private paused = false;
  private ray = new Raycaster();
  private ndc = new Vector2();
  private px = new Vector2(); private pointerIn = false;
  private down = false; private moved = 0;
  private pressed: Flyer | null = null;
  private cutNow: string | null = null;
  private camDir = new Vector3();
  private v = new Vector3();
  private a2 = new Vector2(); private b2 = new Vector2();

  constructor(private o: StageOptions) {
    this.renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.set(0, 0, D);
    this.camera.lookAt(0, 0, 0);
    this.night = !!o.night;
    this.pal = PALETTE[this.night ? 'night' : 'day'];
    setSkyLight(this.shared, this.night);
    this.shared.uFog!.value.copy(this.pal.page);
  }

  async init() {
    const [parts, normal] = await Promise.all([loadKiteParts(), crinkles(this.renderer.capabilities.getMaxAnisotropy())]);
    if (this.disposed) return;
    this.parts = parts;
    this.shared.uNormalMap.value = normal;
    this.stars = new Stars(140, this.shared.uTime, !this.o.reduced);
    this.stars.points.visible = this.night;
    this.scene.add(this.stars.points);
    this.resize();
  }

  // Day or night: relight the kites, recolour the strings, light the lanterns, bring out the stars.
  setNight(night: boolean) {
    if (night === this.night) return;
    this.night = night;
    this.pal = PALETTE[night ? 'night' : 'day'];
    setSkyLight(this.shared, night);
    this.shared.uFog!.value.copy(this.pal.page);
    for (const f of this.flyers) this.paint(f);
    if (this.stars) this.stars.points.visible = night;
    this.wake(0.6);
  }

  // a kite's strings in this sky's colours (a string you could cut stays in the accent colour)
  private paint(f: Flyer) {
    const p = this.pal, far = f.spec.far ?? 0;
    const ink = p.ink.clone().lerp(p.page, far * 0.55);
    const main = (f.kite.string!.mesh.material as ShaderMaterial).uniforms;
    (main.uColor.value as Color).copy(f.lit ? p.accent : ink);
    main.uWidth.value = f.lit ? 2.4 : 1.4 - far * 0.5;
    main.uAlpha.value = f.lit ? 1 : p.alpha - far * 0.25;
    const bridle = f.kite.bridle[0]?.mesh.material as ShaderMaterial | undefined;
    if (bridle) (bridle.uniforms.uColor.value as Color).copy(p.thread).lerp(p.page, far * 0.5);
    for (const s of [f.lower, f.upper]) ((s.mesh.material as ShaderMaterial).uniforms.uColor.value as Color).copy(ink);
    f.lanterns.points.visible = this.night;
    if (!this.night) f.lanterns.hide();
  }

  // the paper of a design, for this renderer (textures can't be shared between canvases)
  private map(design: string, big: boolean) {
    const key = big ? `${design}@1024` : design;
    let m = this.maps.get(key);
    if (!m) { m = paper(design, big ? 1024 : 512, this.renderer.capabilities.getMaxAnisotropy()); this.maps.set(key, m); }
    return m;
  }

  private big(s: KiteSpec) { return s.size * this.h * (window.devicePixelRatio || 1) > 300; }

  // Fly another set of kites (another page). They climb in one after another.
  async setKites(specs: KiteSpec[]) {
    const gen = ++this.gen;
    if (!this.parts) return;
    const maps = await Promise.all(specs.map((s) => this.map(s.design, this.big(s))));
    for (const s of specs) for (const d of s.next ?? []) this.map(d, this.big(s));   // ready for after a cut
    if (this.disposed || gen !== this.gen) return;
    for (const f of this.flyers) this.remove(f);
    this.flyers = specs.map((spec, i) => this.add(spec, maps[i], i));
    this.layout();
    this.wake(2.5);
  }

  get count() { return this.flyers.length; }

  private add(spec: KiteSpec, map: Texture, i: number): Flyer {
    const far = spec.far ?? 0;
    const k = new Kite(this.parts!, map, this.shared, (i * 0.37 + 0.11) % 1, 1);
    k.sag = 0.02;
    k.fog = far * 0.62;
    const width = 1.4 - far * 0.5, alpha = 0.85 - far * 0.25;
    // colours are set by paint(), for the sky this stage is in
    k.string = new StringLine(40, stringMaterial(this.res, width, new Color(), alpha));
    const bridle = k.addBridle(() => stringMaterial(this.res, 0.8, new Color(), 0.85 - far * 0.3));
    const lower = new StringLine(24, stringMaterial(this.res, width, new Color(), alpha));
    const upper = new StringLine(14, stringMaterial(this.res, width, new Color(), alpha));
    lower.enabled = false; upper.enabled = false;
    k.opacity = 0;
    const lanterns = new Lanterns(24, this.shared.uTime, this.pxScale, !this.o.reduced, i * 31 + spec.id.length);
    this.scene.add(k.root, k.string.mesh, ...bridle, lower.mesh, upper.mesh, lanterns.points);
    const f: Flyer = {
      spec, kite: k, designs: [spec.design, ...(spec.next ?? [])], di: 0, state: 'up',
      base: new Vector3(), scale: 1, hz: 1, born: this.o.reduced ? -1 : this.t + i * 0.22, cutAt: 0,
      vel: new Vector3(), spin: 0, lower, upper, end: new Vector3(), loose: new Vector3(), lit: false, lanterns, px: 100,
    };
    this.paint(f);
    return f;
  }

  private remove(f: Flyer) {
    this.scene.remove(f.kite.root, f.kite.string!.mesh, ...f.kite.bridle.map((b) => b.mesh), f.lower.mesh, f.upper.mesh, f.lanterns.points);
    f.kite.dispose();
    f.lanterns.dispose();
    for (const s of [f.lower, f.upper]) { s.mesh.geometry.dispose(); (s.mesh.material as ShaderMaterial).dispose(); }
  }

  // where each kite flies, from its spec and the canvas size
  private layout() {
    const aspect = this.w / this.h;
    for (const f of this.flyers) {
      const s = f.spec, z = -(s.far ?? 0) * 8;
      f.hz = 2 * (D - z) * TAN;
      // never wider than most of the canvas (the margins are narrow on smaller laptops)
      const sizePx = Math.min(s.size * this.h, 0.7 * this.w * (SAIL_H / SAIL_W));
      f.px = sizePx * (D / (D - z));   // far kites look smaller
      f.scale = ((sizePx / this.h) * f.hz) / SAIL_H;
      f.base.set((s.at[0] - 0.5) * f.hz * aspect, (0.5 - s.at[1]) * f.hz, z);
      f.kite.root.scale.setScalar(f.scale);
      // its flyer stands far below and a little toward the middle, so the string leaves by the bottom edge
      if (f.state === 'up') f.kite.hand.set(f.base.x + (0.5 - s.at[0]) * 0.3 * f.hz * aspect, -1.7 * f.hz, z + 2.5);
    }
    // stars far behind the kites, over the whole canvas
    const zs = -60, hs = 2 * (D - zs) * TAN;
    this.stars?.layout(0, 0, zs, hs * aspect, hs, this.w * this.h, Math.min(window.devicePixelRatio || 1, 2));
  }

  resize() {
    const c = this.o.canvas;
    this.w = Math.max(1, c.clientWidth); this.h = Math.max(1, c.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.w, this.h, false);
    this.res.value.set(this.w, this.h);
    this.pxScale.value = (this.h * this.renderer.getPixelRatio()) / (2 * TAN);
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.layout();
    this.wake(0.2);
  }

  setPaused(p: boolean) { this.paused = p; if (!p) this.wake(0.2); }

  private wake(seconds: number) {
    this.awake = Math.max(this.awake, this.t + seconds);
    if (!this.raf && !this.disposed && !this.paused) { this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); }
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.disposed || this.paused) return;
    const dt = Math.min((now - this.last) / 1000, 1 / 20);
    this.last = now;
    this.t += dt;
    this.step(dt);
    this.render();
    if (!this.o.reduced || this.t < this.awake) this.raf = requestAnimationFrame(this.frame);
  };

  private step(dt: number) {
    const reduced = this.o.reduced;
    if (!reduced) this.wind += dt;
    const w = this.wind;
    this.shared.uTime.value = w;
    const gust = reduced ? 0.3 : Math.max(0, Math.sin(w * 0.37) * Math.sin(w * 0.13 + 1.0)) * 0.9 + 0.1;
    for (const f of this.flyers) {
      const k = f.kite, s = f.spec, far = s.far ?? 0;
      if (f.state === 'cut') { this.drift(f, dt, gust); continue; }
      if (f.state === 'wait') { k.opacity = 0; k.string!.enabled = false; k.update(w, dt, gust); f.lanterns.hide(); continue; }
      // climbing in: from below, the way a kite goes up off a rooftop (skipped with reduced motion)
      const age = this.t - f.born;
      const up = reduced ? 1 : 1 - Math.pow(1 - Math.min(1, Math.max(0, age) / 1.5), 3);
      k.opacity = age < 0 ? 0 : 1;
      k.string!.enabled = age >= 0;
      const sz = SAIL_H * f.scale;
      k.root.position.set(f.base.x - (1 - up) * sz * 0.5, f.base.y - (1 - up) * sz * 3.4, f.base.z);
      k.root.rotation.set(-14 * DEG, (s.turn ?? -18) * DEG, 4 * DEG + (1 - up) * 0.5);
      k.flutter = (1 - far * 0.4) * (1 + (1 - up) * 1.5);
      k.update(w, dt, gust);
      if (this.night) {
        if (k.string!.enabled) { this.hang(f, k.string!.points, 0.68); f.lanterns.alpha = 1 - far * 0.45; }
        else f.lanterns.hide();
      }
    }
  }

  // a cut kite: nothing holds it, so it floats off downwind, rocking, and fades; then another goes up
  private drift(f: Flyer, dt: number, gust: number) {
    const k = f.kite, age = this.t - f.cutAt, reduced = this.o.reduced;
    if (reduced) {
      k.opacity = Math.max(0, 1 - age / 0.5);
    } else {
      f.vel.y += (-0.04 * f.hz - f.vel.y) * dt * 0.7;    // the lift dies away, then it sinks slowly
      k.root.position.addScaledVector(f.vel, dt);
      f.spin += (Math.sin(age * 1.9) * 1.4 - f.spin) * dt * 1.5;
      k.root.rotation.z += f.spin * dt;
      k.opacity = 1 - Math.min(1, Math.max(0, (age - 1.7) / 1.0));
      k.flutter = 1.8;
    }
    k.tugTarget = 0; k.hoverTarget = 0;
    k.update(this.wind, dt, Math.max(gust, 0.7));
    if (!reduced) {
      // the piece still on the kite trails below it; the piece still tied to the flyer goes slack and falls
      const sz = SAIL_H * f.scale;
      this.v.set(k.knot.x - f.vel.x * 0.5, k.knot.y - sz * 1.3, k.knot.z);
      f.loose.lerp(this.v, 1 - Math.exp(-dt * 2.2));
      sagCurve(f.upper.points, f.loose, k.knot, 0.05, 0);
      f.end.y -= (0.06 + age * 0.5) * f.hz * dt;
      sagCurve(f.lower.points, k.hand, f.end, 0.04 + age * 0.3, 0);
    }
    f.upper.enabled = !reduced && k.opacity > 0.02;
    f.lower.enabled = !reduced && age < 1.4;
    const a = this.pal.alpha;
    (f.upper.mesh.material as ShaderMaterial).uniforms.uAlpha.value = a * k.opacity;
    (f.lower.mesh.material as ShaderMaterial).uniforms.uAlpha.value = a * Math.max(0, 1 - age / 1.4);
    // at night its lanterns go with it, on the piece of string it trails
    if (this.night && f.upper.enabled) {
      this.hang(f, f.upper.points, 0.7);
      f.lanterns.alpha = k.opacity * (1 - (f.spec.far ?? 0) * 0.45);
    } else f.lanterns.hide();
    if (age > (reduced ? 0.9 : 3.0)) void this.relaunch(f);
  }

  // a chain of lanterns about 46 CSS px apart on screen, whatever the kite's size, so every string reads
  // as a line of lights; the glow is about 40 px across on a near kite and smaller on far ones
  private hang(f: Flyer, pts: Vector3[], first: number) {
    const gap = Math.min(0.5, Math.max(0.18, 46 / f.px));
    const size = Math.min(0.26, Math.max(0.15, 40 / f.px));
    f.lanterns.place(pts, SAIL_H * f.scale, this.wind, false, gap, first, size);
  }

  private async relaunch(f: Flyer) {
    f.state = 'wait';
    f.di = (f.di + 1) % f.designs.length;
    const map = await this.map(f.designs[f.di], this.big(f.spec));
    if (this.disposed || !this.flyers.includes(f)) return;
    f.kite.setMap(map);
    f.lower.enabled = false; f.upper.enabled = false;
    f.state = 'up';
    f.born = this.o.reduced ? -1 : this.t + 0.15;
    this.layout();
    this.wake(2.2);
  }

  private cut(f: Flyer, at: Vector3) {
    if (f.state !== 'up' || this.t - f.born < 0.3) return;
    f.state = 'cut'; f.cutAt = this.t;
    f.kite.string!.enabled = false;
    f.end.copy(at); f.loose.copy(at);
    f.vel.set(0.11 * f.hz, 0.09 * f.hz, 0);   // the wind blows from the left
    f.spin = -1.2;
    this.light(f, false);
    this.cutNow = f.spec.id;
    this.wake(4);
  }

  // ── pointer: CSS px in this canvas ──

  // Returns what is under the pointer, for the cursor: a kite, a string you can cut, or nothing.
  pointer(x: number | null, y = 0): 'kite' | 'string' | null {
    if (x === null) {
      this.pointerIn = false;
      for (const f of this.flyers) { f.kite.hoverTarget = 0; this.light(f, false); }
      return null;
    }
    const ax = this.px.x, ay = this.px.y, had = this.pointerIn;
    this.px.set(x, y); this.pointerIn = true;
    if (this.down && had) {
      this.moved += Math.hypot(x - ax, y - ay);
      // a swipe across a cuttable string cuts it where they cross
      for (const f of this.flyers) {
        if (!f.spec.cut || f.state !== 'up') continue;
        const hit = this.cross(f, ax, ay, x, y);
        if (hit) this.cut(f, hit);
      }
    }
    const over = this.hit();
    let near: Flyer | null = null;
    if (!over) near = this.nearString(12);
    for (const f of this.flyers) {
      f.kite.hoverTarget = f === over ? 1 : 0;
      this.light(f, f === near || (f === over && !!f.spec.cut));
    }
    this.wake(1);
    return over ? 'kite' : near ? 'string' : null;
  }

  // a press: a kite under the pointer dips toward you while held. True if it landed on a kite or a string.
  press(): boolean {
    this.down = true; this.moved = 0; this.cutNow = null;
    const f = this.hit();
    this.pressed = f;
    if (f && f.state === 'up') { f.kite.tugTarget = 1; this.wake(1.5); }
    return !!f || !!this.nearString(12);
  }

  // Returns the id of a kite cut during this press, if any. A click on a cuttable kite or right on
  // its string cuts it too.
  release(): string | null {
    const was = this.down;
    this.down = false;
    if (this.pressed) { this.pressed.kite.tugTarget = 0; this.wake(1.5); }
    if (was && !this.cutNow && this.moved < 8) {
      const f = this.pressed?.spec.cut ? this.pressed : this.nearString(12);
      if (f && f.state === 'up') {
        const at = this.pressed === f ? this.pointBelow(f) : this.nearestPoint(f);
        if (at) this.cut(f, at);
      }
    }
    this.pressed = null;
    const c = this.cutNow;
    this.cutNow = null;
    return c;
  }

  // the cuttable kite, if any (for a keyboard or button: cut it without a pointer)
  cutFirst(): string | null {
    const f = this.flyers.find((q) => q.spec.cut && q.state === 'up');
    const at = f && this.pointBelow(f);
    if (!f || !at) return null;
    this.cut(f, at);
    const c = this.cutNow; this.cutNow = null;
    return c;
  }

  private hit(): Flyer | null {
    if (!this.pointerIn) return null;
    this.ndc.set((this.px.x / this.w) * 2 - 1, -(this.px.y / this.h) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    let best: Flyer | null = null, bd = Infinity;
    for (const f of this.flyers) {
      if (f.state !== 'up' || f.kite.opacity < 0.5) continue;
      const h = this.ray.intersectObject(f.kite.body, true);
      if (h.length && h[0].distance < bd) { bd = h[0].distance; best = f; }
    }
    return best;
  }

  private toPx(p: Vector3, out: Vector2) {
    this.v.copy(p).project(this.camera);
    return out.set(((this.v.x + 1) / 2) * this.w, ((1 - this.v.y) / 2) * this.h);
  }

  // where the pointer's path (a → b) crosses a kite's string, as a point on the string
  private cross(f: Flyer, ax: number, ay: number, bx: number, by: number): Vector3 | null {
    const P = f.kite.string!.points;
    for (let i = 0; i < P.length - 1; i++) {
      const c = this.toPx(P[i], this.a2), d = this.toPx(P[i + 1], this.b2);
      const rX = bx - ax, rY = by - ay, sX = d.x - c.x, sY = d.y - c.y;
      const den = rX * sY - rY * sX;
      if (Math.abs(den) < 1e-9) continue;
      const qx = c.x - ax, qy = c.y - ay;
      const t = (qx * sY - qy * sX) / den, u = (qx * rY - qy * rX) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return P[i].clone().lerp(P[i + 1], u);
    }
    return null;
  }

  // distance in px from the pointer to the closest point of a kite's string
  private distance(f: Flyer, out?: Vector3) {
    const P = f.kite.string!.points;
    let best = Infinity;
    for (let i = 0; i < P.length - 1; i++) {
      const c = this.toPx(P[i], this.a2), d = this.toPx(P[i + 1], this.b2);
      const sx = d.x - c.x, sy = d.y - c.y, l2 = sx * sx + sy * sy;
      const u = l2 > 0 ? Math.min(1, Math.max(0, ((this.px.x - c.x) * sx + (this.px.y - c.y) * sy) / l2)) : 0;
      const dd = Math.hypot(this.px.x - (c.x + sx * u), this.px.y - (c.y + sy * u));
      // only the part of the string you can see
      const y = c.y + sy * u;
      if (dd < best && y > 0 && y < this.h) { best = dd; out?.copy(P[i]).lerp(P[i + 1], u); }
    }
    return best;
  }

  private nearString(maxPx: number): Flyer | null {
    if (!this.pointerIn) return null;
    let best: Flyer | null = null, bd = maxPx;
    for (const f of this.flyers) {
      if (!f.spec.cut || f.state !== 'up' || f.kite.opacity < 0.5) continue;
      const d = this.distance(f);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  private nearestPoint(f: Flyer) { const out = new Vector3(); return this.distance(f, out) < Infinity ? out : null; }

  // a point on the string a little way below the kite, for a click on the kite itself
  private pointBelow(f: Flyer) {
    const P = f.kite.string!.points;
    const knotY = this.toPx(P[P.length - 1], this.a2).y;
    const want = knotY + Math.min(0.35 * (this.h - knotY), 0.5 * f.spec.size * this.h + 40);
    let best: Vector3 | null = null, bd = Infinity;
    for (const p of P) {
      const y = this.toPx(p, this.a2).y;
      if (Math.abs(y - want) < bd) { bd = Math.abs(y - want); best = p; }
    }
    return best ? best.clone() : null;
  }

  // the string turns the accent colour and a little thicker while you could cut it
  private light(f: Flyer, on: boolean) {
    if (f.lit === on) return;
    f.lit = on;
    this.paint(f);
  }

  private render() {
    this.camera.getWorldDirection(this.camDir);
    const near = this.camera.near * 1.01;
    for (const f of this.flyers) {
      f.kite.updateLines(this.camera.position, this.camDir, near);
      f.lower.update(this.camera.position, this.camDir, near);
      f.upper.update(this.camera.position, this.camDir, near);
    }
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    for (const f of this.flyers) this.remove(f);
    this.flyers = [];
    for (const m of this.maps.values()) m.then((t) => t.dispose(), () => {});
    this.shared.uNormalMap.value?.dispose();
    this.stars?.dispose();
    this.renderer.dispose();
  }
}
