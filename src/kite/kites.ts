// One kite: the Blender patang (bamboo frame, tissue sail, paper tail, two-thread bridle) with its paper.
// `root` is where it flies and which way it faces (set by its owner); `body` adds the small motions of a
// real kite on top: sway, flutter, a tug, a hover lift. The owner draws its strings with updateLines().
import { BufferGeometry, Color, DoubleSide, Group, Mesh, Object3D, ShaderMaterial, Texture, Vector3 } from 'three';
import { BAMBOO_FS, BAMBOO_VS, SAIL_FS, SAIL_VS } from './shaders';
import { StringLine, sagCurve } from './strings';
import type { daylight } from './load';

export type KiteParts = {
  frame: BufferGeometry; sail: BufferGeometry; tail: BufferGeometry;
  knot: Vector3; kannaTop: Vector3; kannaBottom: Vector3; tailTop: Vector3;
};
// one set per canvas: time, the light, and the crinkle map (textures belong to one renderer)
export type Shared = ReturnType<typeof daylight> & { uTime: { value: number }; uNormalMap: { value: Texture | null }; uFog?: { value: Color } };

const BAMBOO = new Color('#B48F5E');

export class Kite {
  readonly root = new Group();
  readonly body = new Group();
  readonly tailPivot = new Object3D();
  readonly sailMat: ShaderMaterial;
  readonly tailMat: ShaderMaterial;
  readonly frameMat: ShaderMaterial;
  readonly knot = new Vector3();        // bridle knot in world space, after update()
  readonly hand = new Vector3();        // where its string goes: the flyer's hand, or the loose end once cut
  string: StringLine | null = null;
  bridle: StringLine[] = [];
  sag = 0.03;
  sway = 0.05;                          // idle sway, metres; 0 for a kite the game steers
  hover = 0; hoverTarget = 0;
  tug = 0; tugV = 0; tugTarget = 0;
  tailAngle = 0; tailV = 0; tailTarget = 0;
  flutter = 1;
  opacity = 1;
  private kTop = new Vector3();
  private tailGeo: BufferGeometry;
  private kBottom = new Vector3();

  constructor(readonly parts: KiteParts, map: Texture, shared: Shared, readonly phase = 0, scale = 1) {
    const u = {
      uTime: shared.uTime, uSunDir: shared.uSunDir, uSunColor: shared.uSunColor, uSkyColor: shared.uSkyColor,
      uGroundColor: shared.uGroundColor, uKeyDir: shared.uKeyDir, uKeyColor: shared.uKeyColor, uNormalMap: shared.uNormalMap,
      uMap: { value: map }, uNormalScale: { value: 2.0 }, uFlutter: { value: 1 }, uPhase: { value: phase * 6.283 },
      uGust: { value: 0.3 }, uHover: { value: 0 }, uOpacity: { value: 1 },
      uFog: shared.uFog ?? { value: new Color(1, 1, 1) }, uFogAmt: { value: 0 },
    };
    // the same uniforms, so the tail follows every change to the sail; only uTail differs
    this.sailMat = new ShaderMaterial({ vertexShader: SAIL_VS, fragmentShader: SAIL_FS, side: DoubleSide, uniforms: { ...u, uTail: { value: 0 } } });
    this.tailMat = new ShaderMaterial({ vertexShader: SAIL_VS, fragmentShader: SAIL_FS, side: DoubleSide, uniforms: { ...u, uTail: { value: 1 } } });
    this.frameMat = new ShaderMaterial({
      vertexShader: BAMBOO_VS, fragmentShader: BAMBOO_FS,
      uniforms: { uSunDir: shared.uSunDir, uSunColor: shared.uSunColor, uSkyColor: shared.uSkyColor, uGroundColor: shared.uGroundColor,
        uKeyDir: shared.uKeyDir, uKeyColor: shared.uKeyColor, uColor: { value: BAMBOO }, uOpacity: u.uOpacity, uFog: u.uFog, uFogAmt: u.uFogAmt },
    });
    const sail = new Mesh(parts.sail, this.sailMat);
    const frame = new Mesh(parts.frame, this.frameMat);
    // the tail hangs from its pivot at the bottom corner; its geometry starts at the pivot
    const tg = parts.tail.clone();
    this.tailGeo = tg;
    tg.translate(-parts.tailTop.x, -parts.tailTop.y, -parts.tailTop.z);
    const tail = new Mesh(tg, this.tailMat);
    this.tailPivot.position.copy(parts.tailTop);
    this.tailPivot.add(tail);
    this.body.add(sail, frame, this.tailPivot);
    this.root.add(this.body);
    this.root.scale.setScalar(scale);
    for (const m of [sail, frame, tail]) m.frustumCulled = false;
  }

  setMap(map: Texture) { this.sailMat.uniforms.uMap.value = map; }

  // 0 = as painted, 1 = the page colour (for kites far away)
  set fog(v: number) { this.sailMat.uniforms.uFogAmt.value = v; }
  get fog() { return this.sailMat.uniforms.uFogAmt.value as number; }

  // the two bridle threads (kanna), from the spine to the knot; their own material, so they fade with the kite
  private bridleAlpha = 1;
  addBridle(make: () => ShaderMaterial) {
    const m = make();
    this.bridleAlpha = m.uniforms.uAlpha.value as number;
    this.bridle = [new StringLine(2, m), new StringLine(2, m)];
    return this.bridle.map((b) => b.mesh);
  }

  // gust: 0 calm … 1 strong wind
  update(t: number, dt: number, gust: number) {
    const k = 70, c = 11;   // tug: a slightly bouncy spring
    this.tugV += (k * (this.tugTarget - this.tug) - c * this.tugV) * dt;
    this.tug += this.tugV * dt;
    this.tailV += (40 * (this.tailTarget - this.tailAngle) - 6 * this.tailV) * dt;
    this.tailAngle += this.tailV * dt;
    this.hover += (this.hoverTarget - this.hover) * (1 - Math.exp(-dt * 10));

    const w = t + this.phase * 37.0;
    const a = this.sway * (1 + gust * 0.8);
    this.body.position.set(Math.sin(w * 0.53) * a, Math.sin(w * 1.06 + 0.5) * a * 0.45 + this.hover * 0.02, this.tug * 0.5);
    this.body.rotation.set(
      Math.sin(w * 1.21 + 0.4) * 0.05 * (a > 0 ? 1 : 0.3) - this.tug * 0.28 - this.hover * 0.05,
      Math.sin(w * 0.67 + 1.3) * 0.07 * (a > 0 ? 1 : 0.3),
      Math.sin(w * 0.9) * 0.1 * (a > 0 ? 1 : 0.2) + gust * 0.05 * Math.sin(w * 2.7),
    );
    this.tailPivot.rotation.set(Math.sin(w * 3.1) * 0.15, 0, Math.sin(w * 2.2) * 0.22 - this.body.rotation.z * 0.8 + this.tailAngle);
    const u = this.sailMat.uniforms;
    u.uFlutter.value = this.flutter * (0.6 + gust * 1.2) + this.hover * 1.2 + Math.min(Math.abs(this.tugV) * 0.3, 2);
    u.uGust.value = gust;
    u.uHover.value = this.hover;
    u.uOpacity.value = this.opacity;
    const fade = this.opacity < 0.999;
    if (this.sailMat.transparent !== fade) {
      for (const m of [this.sailMat, this.tailMat, this.frameMat]) { m.transparent = fade; m.needsUpdate = true; }
    }
    this.root.visible = this.opacity > 0.005;

    this.root.updateMatrixWorld(true);
    this.body.localToWorld(this.knot.copy(this.parts.knot));
    if (this.string) {
      sagCurve(this.string.points, this.hand, this.knot, this.sag, Math.sin(w * 0.31) * (0.5 + gust));
    }
    if (this.bridle.length) {
      this.body.localToWorld(this.kTop.copy(this.parts.kannaTop));
      this.body.localToWorld(this.kBottom.copy(this.parts.kannaBottom));
      this.bridle[0].points[0].copy(this.kTop); this.bridle[0].points[1].copy(this.knot);
      this.bridle[1].points[0].copy(this.kBottom); this.bridle[1].points[1].copy(this.knot);
      (this.bridle[0].mesh.material as ShaderMaterial).uniforms.uAlpha.value = this.bridleAlpha * this.opacity;
    }
  }

  // clip and upload the main string and the bridle for this frame's camera
  updateLines(camPos: Vector3, camDir: Vector3, near: number) {
    this.string?.update(camPos, camDir, near);
    for (const b of this.bridle) {
      b.enabled = this.root.visible;
      b.update(camPos, camDir, near);
    }
  }

  // free what this kite made (the model's shared geometry stays)
  dispose() {
    for (const m of [this.sailMat, this.tailMat, this.frameMat]) m.dispose();
    this.tailGeo.dispose();
    if (this.string) { this.string.mesh.geometry.dispose(); (this.string.mesh.material as ShaderMaterial).dispose(); }
    for (const b of this.bridle) b.mesh.geometry.dispose();
    if (this.bridle[0]) (this.bridle[0].mesh.material as ShaderMaterial).dispose();
  }

  // centre of the sail in world space
  center(out: Vector3) { return this.body.localToWorld(out.set(0, -0.02, 0)); }
}
