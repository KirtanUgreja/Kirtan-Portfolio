// The kite fight, as plain logic (no drawing), so it can be tested on its own.
//
// How a real fighter kite (patang) flies, and so how yours does:
// - pull the string (hold) and the kite darts straight ahead, the way its nose points;
// - let the string go slack (release) and it stops, spins on the spot and sinks a little.
// So you steer by timing: release, let it turn until it points where you want, then pull.
// While you point (mouse or finger), a slack kite turns toward the pointer, which makes it easy to learn.
//
// A pench: your string crosses another kite's string. Pull hard while they cross (khench) and you cut
// it: "Kai po che!". The higher kite has the edge, as on a real rooftop. Rival kites come up one at a
// time, each a little harder; each one you cut drifts away and answers one question about me.
// You can't lose: the first kite is placed so your first pull cuts it, and after `cap` seconds the
// neighbours cut whatever is left, so every answer still shows.
//
// World units: the play area is `w` wide and `h` high, origin at the bottom left, y up.

export type Vec = { x: number; y: number };

export type RivalState = 'waiting' | 'rising' | 'flying' | 'cut';

export type Rival = {
  id: string;
  index: number;
  state: RivalState;
  hand: Vec;              // where its flyer stands (on a rooftop below the bottom edge)
  home: Vec;              // where it likes to fly
  x: number; y: number;   // where it is now
  angle: number;          // nose direction, radians from straight up (clockwise positive)
  phase: number;
  since: number;          // sim time it entered its current state
  pench: number;          // 0..1: how close your khench is to cutting it
  crossing: Vec | null;   // where the strings cross, if they do
  loose: Vec;             // once cut: the loose end of its string
  vx: number; vy: number; spin: number;
};

export type Player = {
  x: number; y: number; angle: number; omega: number; speed: number;
  vx: number; vy: number; tension: number; hand: Vec;
};

export type Input = { pull: boolean; point: Vec | null; turn: -1 | 0 | 1 };

export type SimEvents = {
  cut?: (r: Rival, byNeighbours: boolean) => void; pench?: (r: Rival) => void; rise?: (r: Rival) => void;
};
export type SimOptions = { easy?: boolean; reduced?: boolean; seed?: number };

const TAU = Math.PI * 2;
export const wrap = (a: number) => { a = (a + Math.PI) % TAU; return a < 0 ? a + TAU - Math.PI : a - Math.PI; };

export const TUNING = {
  dart: 3.1,        // top speed while pulling, units/s
  accel: 5.5,       // how fast it reaches that speed
  brake: 2.6,       // how fast it slows when slack
  sink: 0.32,       // units/s it sinks when slack
  spin: 3.6,        // rad/s it spins when slack (about one turn in 1.7 s)
  steady: 11,       // how fast pulling stops the spin
  khench: 0.55,     // seconds of pulling across a string to cut the first kite; later kites take longer
  harder: 0.1,      // extra seconds for each kite after the first
  relax: 0.5,       // pench progress lost per second when you stop pulling
  minDart: 0.9,     // you have to be moving at least this fast for a pull to cut
  rise: 1.3,        // seconds a new kite takes to come up
  next: 1.4,        // pause after a cut before the next kite comes up
  above: 1.8,       // how much faster you cut when your kite is the higher one
  cap: 90,          // seconds before the neighbours cut whatever is left
  easy: 0.72,       // easy mode: slower dart and spin
};

export class Sim {
  t = 0;
  player: Player;
  rivals: Rival[];
  input: Input = { pull: false, point: null, turn: 0 };
  neighbours = false;               // true once the neighbours have cut the rest
  private lastSpinDir = 1;
  private easy: number;
  private reduced: boolean;

  setEasy(on: boolean) { this.easy = on ? TUNING.easy : 1; }

  constructor(readonly w: number, readonly h: number, ids: string[], private ev: SimEvents = {}, o: SimOptions = {}) {
    const r = rand(o.seed ?? 7);
    this.easy = o.easy ? TUNING.easy : 1;
    this.reduced = !!o.reduced;
    this.player = { x: w * 0.5, y: h * 0.42, angle: 0, omega: 0, speed: 0, vx: 0, vy: 0, tension: 0, hand: { x: w * 0.5, y: -h * 0.25 } };
    // Each flyer stands on a rooftop on the other side from where their kite flies, so every string
    // leans across the middle of the sky, where yours can reach it. Sides alternate kite to kite.
    // The first kite is the lesson: its string passes just above yours, so holding once cuts it.
    this.rivals = ids.map((id, i) => {
      const side = i % 2 === 0 ? 1 : -1;                 // 1: kite on the right, flyer on the left
      const out = 0.2 + 0.12 * ((i * 0.618) % 1);
      const home = i === 0 ? { x: w * 0.66, y: h * 0.8 } : { x: w * (0.5 + side * out), y: h * (0.6 + 0.22 * ((i * 0.382 + 0.2) % 1)) };
      const hand = i === 0 ? { x: 0, y: -h * 0.2 } : { x: w * (0.5 - side * (0.45 + 0.1 * r())), y: -h * 0.2 };
      return {
        id, index: i, state: 'waiting' as RivalState, hand, home, x: home.x, y: -h * 0.1, angle: 0, phase: r() * TAU, since: 0,
        pench: 0, crossing: null, loose: { x: 0, y: 0 }, vx: 0, vy: 0, spin: 0,
      };
    });
  }

  get left() { return this.rivals.filter((r) => r.state !== 'cut').length; }
  get done() { return this.left === 0; }
  get current() { return this.rivals.find((r) => r.state === 'rising' || r.state === 'flying') ?? null; }

  step(dt: number) {
    dt = Math.min(dt, 1 / 20);
    this.t += dt;
    if (this.t > TUNING.cap && !this.done) this.cutTheRest();
    this.queue();
    this.flyPlayer(dt);
    for (const r of this.rivals) {
      if (r.state === 'rising' || r.state === 'flying') this.flyRival(r, dt);
      else if (r.state === 'cut') this.drift(r, dt);
    }
    this.fight(dt);
  }

  // the neighbours cut whatever is left, so the game always ends and every answer shows
  private cutTheRest() {
    this.neighbours = true;
    for (const r of this.rivals) {
      if (r.state === 'cut') continue;
      r.state = 'cut'; r.since = this.t; r.loose = { x: r.x - 0.6, y: r.y - 1.2 }; r.vx = 0.3; r.vy = 0.2; r.spin = 1.5; r.crossing = null;
      this.ev.cut?.(r, true);
    }
  }

  // the next kite comes up once the last one is cut (and straight away at the start)
  private queue() {
    if (this.current) return;
    const lastCut = Math.max(0, ...this.rivals.filter((r) => r.state === 'cut').map((r) => r.since));
    const next = this.rivals.find((r) => r.state === 'waiting');
    if (next && (lastCut === 0 || this.t - lastCut >= TUNING.next)) {
      next.state = 'rising'; next.since = this.t; next.x = next.home.x; next.y = -this.h * 0.1;
      this.ev.rise?.(next);
    }
  }

  private flyPlayer(dt: number) {
    const p = this.player, T = TUNING, inp = this.input;
    p.tension += ((inp.pull ? 1 : 0) - p.tension) * (1 - Math.exp(-dt * 14));
    // spin while slack: toward the pointer if there is one, else keep the last direction
    let spinTarget = 0;
    const spin = T.spin * this.easy;
    if (inp.turn) { spinTarget = inp.turn * spin; this.lastSpinDir = inp.turn; }
    else if (p.tension < 0.5) {
      if (inp.point) {
        const d = wrap(Math.atan2(inp.point.x - p.x, inp.point.y - p.y) - p.angle);
        if (Math.abs(d) > 0.06) this.lastSpinDir = d > 0 ? 1 : -1;
        spinTarget = this.lastSpinDir * spin * Math.min(1, Math.abs(d) / 0.5 + 0.15);
      } else {
        // nobody steering: the wind turns it slowly back to nose-up, and it hovers
        spinTarget = Math.max(-spin * 0.6, Math.min(spin * 0.6, -wrap(p.angle) * 2));
      }
    }
    const k = p.tension > 0.5 && !inp.turn ? T.steady : 6;
    p.omega += (spinTarget * (1 - p.tension * 0.9) - p.omega) * (1 - Math.exp(-dt * k));
    p.angle = wrap(p.angle + p.omega * dt);
    p.speed += (T.dart * this.easy * p.tension - p.speed) * (1 - Math.exp(-dt * (p.tension > 0.5 ? T.accel : T.brake)));
    p.vx = Math.sin(p.angle) * p.speed;
    p.vy = Math.cos(p.angle) * p.speed - T.sink * (1 - p.tension);
    p.x += p.vx * dt; p.y += p.vy * dt;
    // the string holds it in: it can't leave the sky or come down onto the roofs
    const m = 0.35;
    if (p.x < m) { p.x = m; p.vx = 0; } if (p.x > this.w - m) { p.x = this.w - m; p.vx = 0; }
    if (p.y > this.h - m) { p.y = this.h - m; p.vy = 0; } if (p.y < this.h * 0.18) { p.y = this.h * 0.18; p.vy = 0; }
  }

  private flyRival(r: Rival, dt: number) {
    const s = this.t * 0.5 + r.phase;
    const amp = 0.35 + 0.12 * r.index;   // later kites move more
    const tx = r.home.x + Math.sin(s * 0.7) * amp + Math.sin(s * 1.9) * 0.1;
    const ty = r.home.y + Math.sin(s * 0.9 + 1.3) * amp * 0.55;
    if (r.state === 'rising') {
      const u = Math.min(1, (this.t - r.since) / TUNING.rise);
      if (u >= 1) { r.state = 'flying'; r.since = this.t; }
      const e = 1 - Math.pow(1 - u, 3);
      r.x = tx; r.y = -this.h * 0.1 + (ty + this.h * 0.1) * e;
    } else {
      r.x += (tx - r.x) * (1 - Math.exp(-dt * 2));
      r.y += (ty - r.y) * (1 - Math.exp(-dt * 2));
    }
    r.angle = Math.sin(s * 1.3) * 0.3 + Math.sin(s * 3.1) * 0.06;
  }

  // a cut kite: no string holding it, so it floats away downwind, rocking, and slowly sinks
  private drift(r: Rival, dt: number) {
    if (this.reduced) return;   // with reduced motion a cut kite just fades where it was
    const age = this.t - r.since;
    r.vx += (0.9 - r.vx) * dt * 0.8;
    r.vy += (-0.25 + Math.sin(age * 2.4) * 0.5 - r.vy) * dt * 1.5;
    r.x += r.vx * dt; r.y += r.vy * dt;
    r.spin += (Math.sin(age * 1.7) * 2.2 - r.spin) * dt * 2;
    r.angle = wrap(r.angle + r.spin * dt);
    r.loose.x += (r.x - 0.9 - r.loose.x) * dt * 0.9;
    r.loose.y += (r.y - 1.6 - r.loose.y) * dt * 0.9;
  }

  private fight(dt: number) {
    const p = this.player, T = TUNING;
    const khench = p.tension > 0.6 && p.speed > T.minDart * this.easy;
    const r = this.current;
    if (!r || r.state !== 'flying') return;
    const c = segCross(p.hand, p, r.hand, r);
    if (c) {
      if (!r.crossing) this.ev.pench?.(r);
      r.crossing = c;
      const need = T.khench + T.harder * r.index;
      const edge = p.y > r.y ? T.above : 1;
      r.pench = khench ? Math.min(1, r.pench + edge * dt / need) : Math.max(0, r.pench - T.relax * dt);
      if (r.pench >= 1) {
        r.state = 'cut'; r.since = this.t; r.loose = { ...c }; r.vx = 0.3; r.vy = 0.2; r.spin = 1.5; r.crossing = null;
        this.ev.cut?.(r, false);
      }
    } else {
      r.pench = Math.max(0, r.pench - T.relax * 2 * dt);
      r.crossing = null;
    }
  }
}

// where segments ab and cd cross, or null (crossings right at either kite don't count)
export function segCross(a: Vec, b: Vec, c: Vec, d: Vec): Vec | null {
  const rX = b.x - a.x, rY = b.y - a.y, sX = d.x - c.x, sY = d.y - c.y;
  const den = rX * sY - rY * sX;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * sY - (c.y - a.y) * sX) / den;
  const u = ((c.x - a.x) * rY - (c.y - a.y) * rX) / den;
  if (t < 0.02 || t > 0.97 || u < 0.02 || u > 0.97) return null;
  return { x: a.x + rX * t, y: a.y + rY * t };
}

function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
