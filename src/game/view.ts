// Draws the kite fight: your kite, the rival kites and their strings, as the 3D paper kites.
// The play area is a plane at z = 0 seen straight on, so world units map to the panel exactly.
// At night (setNight) the strings turn pale and every kite carries tukkal lanterns; stars come out behind.
import { Color, PerspectiveCamera, Scene, ShaderMaterial, Texture, Vector2, Vector3, WebGLRenderer } from 'three';
import { Kite, type KiteParts, type Shared } from '@/kite/kites';
import { crinkles, daylight, loadKiteParts, paper, setSkyLight } from '@/kite/load';
import { Lanterns, Stars } from '@/kite/night';
import { StringLine, stringMaterial } from '@/kite/strings';
import type { Sim } from './sim';

const FOV = 18;
const DEG = Math.PI / 180;
const SAIL = 0.64;   // the patang's sail height in model units

// your string, the rivals' strings, the bridles, and the loose end a cut kite trails
const PALETTE = {
  day: { you: ['#1F1B17', 0.9], their: ['#5B5650', 0.75], thread: ['#8E877E', 0.8], loose: ['#8A847C', 0.6] },
  night: { you: ['#E3E8F1', 0.88], their: ['#9AA6BC', 0.72], thread: ['#76829A', 0.8], loose: ['#8E99AE', 0.55] },
} as const;

export type ViewOptions = { canvas: HTMLCanvasElement; player: string; rivals: string[]; reduced: boolean; night?: boolean };

export class GameView {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  readonly camera = new PerspectiveCamera(FOV, 1, 0.5, 200);
  private shared: Shared = { uTime: { value: 0 }, ...daylight(), uNormalMap: { value: null } };
  private res = { value: new Vector2(1, 1) };
  private you: Kite | null = null;
  private others: Kite[] = [];
  private cutStrings: StringLine[] = [];
  private camDir = new Vector3();
  private w = 1; private h = 1;
  private camY = 0.5;   // where the camera looks, in world y
  private v = new Vector3();
  private night: boolean;
  private mats: { you?: ShaderMaterial; their?: ShaderMaterial; thread: ShaderMaterial[]; loose: ShaderMaterial[] } = { thread: [], loose: [] };
  private pxScale = { value: 1 };
  private lanterns: Lanterns[] = [];      // [you, ...rivals]
  private stars: Stars | null = null;

  constructor(private o: ViewOptions) {
    this.renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.night = !!o.night;
    setSkyLight(this.shared, this.night);
  }

  // Day or night: relight the kites, recolour the strings, light the lanterns, bring out the stars.
  setNight(night: boolean) {
    if (night === this.night) return;
    this.night = night;
    setSkyLight(this.shared, night);
    this.paint();
  }

  private paint() {
    const p = PALETTE[this.night ? 'night' : 'day'];
    const set = (m: ShaderMaterial | undefined, [c, a]: readonly [string, number]) => {
      if (!m) return;
      (m.uniforms.uColor.value as Color).set(c);
      m.uniforms.uAlpha.value = a;
    };
    set(this.mats.you, p.you); set(this.mats.their, p.their);
    // the bridles' and loose ends' alpha follow their kite each frame; only their colour changes here
    for (const m of this.mats.thread) (m.uniforms.uColor.value as Color).set(p.thread[0]);
    for (const m of this.mats.loose) (m.uniforms.uColor.value as Color).set(p.loose[0]);
    for (const l of this.lanterns) { l.points.visible = this.night; if (!this.night) l.hide(); }
    if (this.stars) this.stars.points.visible = this.night;
  }

  async init(sim: Sim) {
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    const [parts, mine, maps, normal] = await Promise.all([
      loadKiteParts(), paper(this.o.player, 512, aniso), Promise.all(this.o.rivals.map((r) => paper(r, 512, aniso))), crinkles(aniso),
    ]);
    this.shared.uNormalMap.value = normal;
    this.build(sim, parts, mine, maps);
  }

  private build(sim: Sim, parts: KiteParts, mine: Texture, maps: Texture[]) {
    this.w = sim.w; this.h = sim.h;
    // colours are set by paint(), for the sky the page is in
    const yourString = this.mats.you = stringMaterial(this.res, 1.6, new Color(), 0.9);
    const theirString = this.mats.their = stringMaterial(this.res, 1.3, new Color(), 0.75);
    const flicker = !this.o.reduced;
    const you = new Kite(parts, mine, this.shared, 0.11, 1.35);
    you.sway = 0.015; you.sag = 0.015;
    you.string = new StringLine(36, yourString);
    you.hand.set(sim.player.hand.x, sim.player.hand.y, 0);
    // one bridle material per kite: each fades with its own kite
    const thread = () => { const m = stringMaterial(this.res, 0.7, new Color(), PALETTE.day.thread[1]); this.mats.thread.push(m); return m; };
    const yours = new Lanterns(16, this.shared.uTime, this.pxScale, flicker, 5);
    this.lanterns.push(yours);
    this.scene.add(you.root, you.string.mesh, ...you.addBridle(thread), yours.points);
    this.you = you;
    this.stars = new Stars(160, this.shared.uTime, flicker, 11);
    this.scene.add(this.stars.points);
    this.others = sim.rivals.map((r, i) => {
      const k = new Kite(parts, maps[i], this.shared, 0.3 + i * 0.17, 1.2);
      k.sway = 0.02; k.sag = 0.02;
      k.string = new StringLine(36, theirString);
      k.hand.set(r.hand.x, r.hand.y, 0);
      k.root.visible = false;
      const lan = new Lanterns(14, this.shared.uTime, this.pxScale, flicker, 20 + i * 7);
      this.lanterns.push(lan);
      this.scene.add(k.root, k.string.mesh, ...k.addBridle(thread), lan.points);
      // once cut: the loose end it trails
      const looseMat = stringMaterial(this.res, 1.2, new Color(), 0.6);
      this.mats.loose.push(looseMat);
      const loose = new StringLine(16, looseMat);
      loose.enabled = false;
      this.scene.add(loose.mesh);
      this.cutStrings.push(loose);
      return k;
    });
    this.paint();
    this.resize();
  }

  // a new game (same kites): point every string at its flyer again
  attach(sim: Sim) {
    this.w = sim.w; this.h = sim.h;
    this.you?.hand.set(sim.player.hand.x, sim.player.hand.y, 0);
    sim.rivals.forEach((r, i) => { const k = this.others[i]; if (!k) return; k.hand.set(r.hand.x, r.hand.y, 0); k.opacity = 1; k.root.visible = false; });
    for (const s of this.cutStrings) s.enabled = false;
    this.resize();
  }

  resize() {
    const c = this.o.canvas, cw = Math.max(1, c.clientWidth), ch = Math.max(1, c.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(cw, ch, false);
    this.res.value.set(cw, ch);
    this.camera.aspect = cw / ch;
    // fit the whole play area (w x h) in the canvas; if the canvas is taller than it, keep the
    // rooftops (y = 0) on the bottom edge and show more sky above, so no string ends in mid-air
    const fitH = Math.max(this.h, this.w / this.camera.aspect);
    const dist = fitH / 2 / Math.tan(FOV * DEG / 2);
    this.camY = fitH > this.h ? fitH / 2 : this.h / 2;
    this.camera.position.set(this.w / 2, this.camY, dist);
    this.camera.lookAt(this.w / 2, this.camY, 0);
    this.camera.near = dist * 0.2; this.camera.far = dist * 3;
    this.camera.updateProjectionMatrix();
    this.pxScale.value = (ch * dpr) / (2 * Math.tan(FOV * DEG / 2));
    // stars well behind the fight, over the whole panel (fewer near the rooftops at the bottom)
    const zs = -dist * 1.1, hs = 2 * (dist - zs) * Math.tan(FOV * DEG / 2);
    this.stars?.layout(this.w / 2, this.camY, zs, hs * this.camera.aspect, hs, cw * ch, dpr, 5200, 0.85);
  }

  // world point -> CSS px in the canvas
  toScreen(x: number, y: number, out = { x: 0, y: 0 }) {
    this.v.set(x, y, 0).project(this.camera);
    const c = this.o.canvas;
    out.x = (this.v.x + 1) / 2 * c.clientWidth; out.y = (1 - this.v.y) / 2 * c.clientHeight;
    return out;
  }

  // CSS px in the canvas -> world point on the play plane
  toWorld(px: number, py: number) {
    const c = this.o.canvas;
    const fitH = Math.max(this.h, this.w / this.camera.aspect);
    const fitW = fitH * this.camera.aspect;
    return { x: this.w / 2 + (px / c.clientWidth - 0.5) * fitW, y: this.camY - (py / c.clientHeight - 0.5) * fitH };
  }

  draw(sim: Sim, t: number, dt: number) {
    if (!this.you) return;
    this.shared.uTime.value = t;
    const p = sim.player, you = this.you;
    you.root.position.set(p.x, p.y, 0);
    you.root.rotation.set(-8 * DEG, 0, -p.angle);
    you.flutter = 0.7 + p.speed * 0.45;
    you.tailTarget = Math.max(-0.7, Math.min(0.7, p.omega * 0.12));
    you.tugTarget = p.tension * 0.25;
    you.update(t, dt, 0.3);
    const night = this.night;
    if (night) this.lanterns[0].place(you.string!.points, SAIL * 1.35, t, false, 0.55, 0.95, 0.32);

    sim.rivals.forEach((r, i) => {
      const k = this.others[i], loose = this.cutStrings[i], lan = this.lanterns[i + 1];
      if (r.state === 'waiting') { k.root.visible = false; k.string!.enabled = false; lan.hide(); return; }
      k.root.position.set(r.x, r.y, 0);
      k.root.rotation.set(-8 * DEG, 0, -r.angle);
      if (r.state === 'cut') {
        const age = sim.t - r.since;
        // with reduced motion it fades where it was cut; otherwise it drifts off, then fades
        k.opacity = this.o.reduced ? Math.max(0, 1 - age / 0.6) : Math.max(0, 1 - Math.max(0, age - 2.2) / 1.6);
        k.string!.enabled = false;
        k.hand.set(r.loose.x, r.loose.y, 0);
        k.flutter = 1.6;
        k.update(t, dt, 0.8);
        loose.enabled = k.opacity > 0.02;
        // the trailing piece of string, from the knot back to its frayed end
        const n = loose.points.length;
        for (let j = 0; j < n; j++) {
          const u = j / (n - 1);
          loose.points[j].set(k.knot.x + (r.loose.x - k.knot.x) * u, k.knot.y + (r.loose.y - k.knot.y) * u - Math.sin(u * Math.PI) * 0.15, 0);
        }
        (loose.mesh.material as ShaderMaterial).uniforms.uAlpha.value = PALETTE[night ? 'night' : 'day'].loose[1] * k.opacity;
        // at night its lanterns go with it, on the piece it trails
        if (night && loose.enabled) { lan.place(loose.points, SAIL * 1.2, t, true, 0.55, 0.8, 0.32); lan.alpha = k.opacity; }
        else lan.hide();
      } else {
        k.opacity = 1;
        k.string!.enabled = true;
        k.hand.set(r.hand.x, r.hand.y, 0);
        k.flutter = 0.9 + r.pench * 2;
        k.tugTarget = r.pench * 0.4;
        k.update(t, dt, 0.35 + r.pench * 0.6);
        if (night) { lan.place(k.string!.points, SAIL * 1.2, t, false, 0.55, 0.95, 0.32); lan.alpha = 1; }
      }
    });
    this.render();
  }

  private render() {
    this.camera.getWorldDirection(this.camDir);
    const near = this.camera.near * 1.01;
    this.you?.updateLines(this.camera.position, this.camDir, near);
    for (const k of this.others) k.updateLines(this.camera.position, this.camDir, near);
    for (const s of this.cutStrings) s.update(this.camera.position, this.camDir, near);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const l of this.lanterns) l.dispose();
    this.stars?.dispose();
    this.renderer.dispose();
  }
}
