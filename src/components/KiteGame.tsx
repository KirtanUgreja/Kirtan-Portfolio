'use client';
// The kite fight. Optional by design: every answer is also on the page as plain text, the skip button
// comes before the game, and the game can't be lost (after 90 s the neighbours cut what's left).
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Sim as SimT, Vec } from '@/game/sim';
import type { GameView as ViewT } from '@/game/view';
import { currentTheme, onTheme } from '@/lib/theme';
import KiteSwatch from './KiteSwatch';
import Rich from './Rich';

// q: the question the kite carries; title + text: the answer you get when you cut it
export type Fact = { id: string; kite: string; q: string; title: string; text: string; href?: string; linkLabel?: string };

type Phase = 'loading' | 'idle' | 'playing' | 'done' | 'off';

type GameState = {
  Sim?: typeof import('@/game/sim').Sim; sim?: SimT; view?: ViewT; raf: number; last: number; t: number;
  pull: boolean; toggled: boolean; touch: boolean; point: Vec | null; turn: -1 | 0 | 1; keys: Set<string>;
  visible: boolean; playing: boolean; reduced: boolean; easy: boolean; doneAt: number; tagFor: string;
};

// The play area in world units, shaped like the panel it is shown in (9 wide on a desktop, 5 on a phone).
const world = (el: HTMLElement | null): [number, number] => {
  const cw = el?.clientWidth || 1000, ch = el?.clientHeight || 560;
  const w = cw < 640 ? 5 : 9;
  return [w, Math.min(w * 1.3, Math.max(w * 0.5, (w * ch) / cw))];
};

type Props = { facts: Fact[]; player?: string; id?: string; title: ReactNode; text: string };

export default function KiteGame({ facts, player = 'swarvani', id = 'game', title, text }: Props) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [open, setOpen] = useState<string[]>([]);
  const [shown, setShown] = useState<string | null>(null);   // the answer opened in the list
  const [hint, setHint] = useState(false);
  const [easy, setEasy] = useState(false);
  const [neighbours, setNeighbours] = useState(false);
  const g = useRef<GameState>({
    raf: 0, last: 0, t: 0, pull: false, toggled: false, touch: false, point: null, turn: 0, keys: new Set(),
    visible: false, playing: false, reduced: false, easy: false, doneAt: 0, tagFor: '',
  });
  const total = facts.length;
  const answersRef = useRef<HTMLOListElement>(null);

  // beside the sky (desktop), keep the newest answer in view inside the list
  useEffect(() => {
    if (!shown || !matchMedia('(min-width: 900px)').matches) return;
    const el = answersRef.current?.querySelector<HTMLElement>(`[data-id="${shown}"]`);
    el?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [shown]);

  // ── the loop ──
  const frame = useCallback((now: number) => {
    const s = g.current;
    s.raf = 0;
    const sim = s.sim, view = s.view;
    if (!sim || !view) return;
    const dt = Math.min((now - s.last) / 1000, 1 / 20);
    s.last = now;
    s.t += s.reduced && !s.playing ? 0 : dt;
    if (s.playing) {
      let pull = s.easy ? s.toggled : s.pull || s.keys.has(' ') || s.keys.has('Enter');
      // a touch screen can't point without touching: the kite turns toward your finger first, then darts
      if (s.touch && pull && s.point) {
        const p = sim.player, want = Math.atan2(s.point.x - p.x, s.point.y - p.y) - p.angle;
        pull = Math.abs(Math.atan2(Math.sin(want), Math.cos(want))) < 0.5;
      }
      sim.input = { pull, point: s.point, turn: s.turn };
      sim.step(dt);
      if (sim.done && !s.doneAt) s.doneAt = sim.t;
      if (s.doneAt && sim.t - s.doneAt > 1.6) { s.playing = false; setPhase('done'); }
    }
    view.draw(sim, s.t, dt);
    const cur = sim.current;
    // the crossing: a ring that fills while you pull
    const ring = ringRef.current;
    if (ring) {
      if (s.playing && cur?.crossing) {
        const q = view.toScreen(cur.crossing.x, cur.crossing.y);
        ring.style.transform = `translate(${q.x}px, ${q.y}px)`;
        ring.style.setProperty('--p', String(cur.pench));
        ring.dataset.on = '1';
      } else ring.dataset.on = '';
    }
    // the question the current kite carries, just under it
    const tag = tagRef.current;
    if (tag) {
      if (s.playing && cur) {
        const q = view.toScreen(cur.x, cur.y - 0.62);
        tag.style.transform = `translate(${q.x}px, ${q.y}px)`;
        if (s.tagFor !== cur.id) { s.tagFor = cur.id; tag.textContent = facts.find((f) => f.id === cur.id)?.q ?? ''; }
        tag.dataset.on = '1';
      } else { tag.dataset.on = ''; s.tagFor = ''; }
    }
    if (s.visible && !document.hidden && (s.playing || !s.reduced)) s.raf = requestAnimationFrame(frame);
  }, [facts]);

  const kick = useCallback(() => {
    const s = g.current;
    if (!s.raf && s.view) { s.last = performance.now(); s.raf = requestAnimationFrame(frame); }
  }, [frame]);

  // ── load the 3D when the game comes near the screen ──
  useEffect(() => {
    const arena = arenaRef.current, canvas = canvasRef.current;
    if (!arena || !canvas) return;
    const s = g.current;
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __kg: unknown }).__kg = s;   // for automated play tests
    s.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let gone = false, started = false;
    const ro = new ResizeObserver(() => { s.view?.resize(); if (s.reduced) kick(); });
    const vis = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) kick(); });
    const near = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || started) return;
      started = true; near.disconnect();
      try {
        const [{ Sim }, { GameView }] = await Promise.all([import('@/game/sim'), import('@/game/view')]);
        if (gone) return;
        s.Sim = Sim;
        const [w, h] = world(arena);
        s.sim = new Sim(w, h, facts.map((f) => f.id), {}, { reduced: s.reduced });
        s.view = new GameView({ canvas, player, rivals: facts.map((f) => f.kite), reduced: s.reduced, night: currentTheme() === 'night' });
        await s.view.init(s.sim);
        if (gone) return;
        ro.observe(arena); vis.observe(arena);
        setPhase('idle');
        kick();
      } catch (err) {
        console.warn('kite game: 3D unavailable', err);
        if (!gone) setPhase('off');
      }
    }, { rootMargin: '600px 0px' });
    near.observe(arena);
    const onVis = () => { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);
    // day or night sky (redraw once, in case nothing is moving)
    const offTheme = onTheme((t) => { s.view?.setNight(t === 'night'); kick(); });
    return () => {
      gone = true; near.disconnect(); vis.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      offTheme();
      cancelAnimationFrame(s.raf); s.raf = 0; s.view?.dispose();
    };
    // facts and player are fixed for the page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── start, restart, show all ──
  const onCut = useCallback((id: string, at: Vec | null, byNeighbours: boolean) => {
    setOpen((o) => (o.includes(id) ? o : [...o, id]));
    if (!byNeighbours) setShown(id);
    setHint(false);
    if (byNeighbours) { setNeighbours(true); return; }
    const b = burstRef.current, view = g.current.view;
    if (b && view && at) {
      const q = view.toScreen(at.x, at.y);
      b.style.transform = `translate(${q.x}px, ${q.y}px)`;
      b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    }
  }, []);

  const play = useCallback(() => {
    const s = g.current;
    if (!s.Sim || !s.view) return;
    const [w, h] = world(arenaRef.current);
    s.sim = new s.Sim(w, h, facts.map((f) => f.id), {
      cut: (r, byNeighbours) => onCut(r.id, r.loose, byNeighbours),
      pench: () => { if (!g.current.sim?.rivals.some((q) => q.state === 'cut')) setHint(true); },
    }, { easy: s.easy, reduced: s.reduced });
    s.view.attach(s.sim);
    setOpen([]); setShown(null); setNeighbours(false); setHint(false); setPhase('playing');
    s.playing = true; s.doneAt = 0; s.t = 0; s.pull = false; s.toggled = false; s.point = null;
    arenaRef.current?.focus({ preventScroll: true });
    kick();
  }, [facts, onCut, kick]);

  const showAll = useCallback(() => {
    setOpen(facts.map((f) => f.id));
    setShown((x) => x ?? facts[0].id);
    g.current.playing = false;
    setPhase((p) => (p === 'off' || p === 'loading' ? p : 'done'));
  }, [facts]);

  const toggleEasy = useCallback((on: boolean) => {
    setEasy(on);
    const s = g.current;
    s.easy = on; s.toggled = false;
    s.sim?.setEasy(on);
  }, []);

  // ── input: hold (or tap, in easy mode) the mouse, a finger, Space or Enter; arrows turn; Escape stops ──
  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const s = g.current;
    const at = (e: PointerEvent) => { const r = arena.getBoundingClientRect(); return s.view?.toWorld(e.clientX - r.left, e.clientY - r.top) ?? null; };
    const down = (e: PointerEvent) => {
      if (!s.playing || (e.target as HTMLElement).closest('button, a, label')) return;
      s.touch = e.pointerType !== 'mouse'; s.point = at(e);
      if (s.easy) s.toggled = !s.toggled; else s.pull = true;
      arena.setPointerCapture(e.pointerId); e.preventDefault();
    };
    const move = (e: PointerEvent) => { if (s.playing) s.point = at(e); };
    const up = () => { s.pull = false; };
    const key = (e: KeyboardEvent, isDown: boolean) => {
      if (!s.playing) return;
      if ([' ', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        if (isDown && !e.repeat && s.easy && (e.key === ' ' || e.key === 'Enter')) s.toggled = !s.toggled;
        if (isDown) s.keys.add(e.key); else s.keys.delete(e.key);
        s.turn = s.keys.has('ArrowLeft') ? -1 : s.keys.has('ArrowRight') ? 1 : 0;
        if (s.turn) s.point = null;
      }
      if (e.key === 'Escape' && isDown) { s.playing = false; setPhase('idle'); }
    };
    const kd = (e: KeyboardEvent) => key(e, true), ku = (e: KeyboardEvent) => key(e, false);
    const blur = () => { s.keys.clear(); s.turn = 0; s.pull = false; };
    arena.addEventListener('pointerdown', down);
    arena.addEventListener('pointermove', move);
    arena.addEventListener('pointerup', up);
    arena.addEventListener('pointercancel', up);
    arena.addEventListener('keydown', kd);
    arena.addEventListener('keyup', ku);
    arena.addEventListener('blur', blur);
    return () => {
      arena.removeEventListener('pointerdown', down); arena.removeEventListener('pointermove', move);
      arena.removeEventListener('pointerup', up); arena.removeEventListener('pointercancel', up);
      arena.removeEventListener('keydown', kd); arena.removeEventListener('keyup', ku); arena.removeEventListener('blur', blur);
    };
  }, []);

  const cutCount = open.length;
  const how = easy
    ? 'Tap (or press Space) to start pulling, and tap again to let go. When you let go, your kite turns toward your pointer.'
    : 'Hold to pull and your kite shoots off where it points. Let go and it turns toward your pointer. Cross another string and pull to cut it.';
  // on a phone, while you play, the list shows only the answer you just got (or the next question)
  const focus = shown ?? facts.find((f) => !open.includes(f.id))?.id ?? facts[0].id;
  return (
    <div className="game" data-phase={phase}>
      <div className="game-head">
        <div className="game-intro">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
        <div className="game-tools">
          {phase !== 'done' && phase !== 'off' && <button type="button" className="link-btn" onClick={showAll}>Show all answers</button>}
          <label className="easy">
            <input type="checkbox" checked={easy} onChange={(e) => toggleEasy(e.target.checked)} />
            Easier controls
          </label>
        </div>
      </div>
      <div className="game-body">
        <div
          className="arena" ref={arenaRef} id={id} tabIndex={phase === 'playing' ? 0 : -1}
          role="application" aria-roledescription="game" aria-describedby={`${id}-how`}
          aria-label="Kite fight. Space pulls the string, left and right arrows turn the kite, Escape stops."
        >
          <canvas ref={canvasRef} aria-hidden="true" />
          <div className="tag" ref={tagRef} aria-hidden="true" />
          <div className="ring" ref={ringRef} aria-hidden="true"><span>{hint ? 'Pull!' : ''}</span></div>
          <div className="burst" ref={burstRef} aria-hidden="true">Kai po che!</div>
          {phase === 'playing' && <p className="hud" aria-hidden="true">{cutCount} of {total} cut</p>}
          {(phase === 'idle' || phase === 'loading') && (
            <div className="veil">
              <button type="button" className="btn btn-primary" onClick={play} disabled={phase === 'loading'}>
                {phase === 'loading' ? 'Loading the kites…' : 'Play'}
              </button>
              <p className="veil-text">{how}</p>
            </div>
          )}
          {phase === 'done' && (
            <div className="veil">
              <p className="veil-title">Kai po che!</p>
              <p className="veil-text">
                {neighbours ? 'The neighbours cut the rest for you. All the answers are open in the list.'
                  : cutCount === total ? `You cut all ${total}. All the answers are open in the list.` : 'All the answers are open in the list.'}
              </p>
              <button type="button" className="btn" onClick={play}>Play again</button>
            </div>
          )}
          {phase === 'off' && (
            <div className="veil"><p className="veil-text">Your browser can&apos;t run the game (it needs WebGL), but all the answers are in the list.</p></div>
          )}
        </div>
        <p id={`${id}-how`} className="sr-only">{how}</p>
        <section className="answers" aria-labelledby={`${id}-answers`}>
          <p className="answers-head"><span id={`${id}-answers`}>Answers</span><span>{phase === 'off' ? total : cutCount} of {total}</span></p>
          <ol className="cards" aria-live="polite" ref={answersRef}>
            {facts.map((f) => {
              const isOpen = open.includes(f.id) || phase === 'off';
              const isShown = isOpen && (shown === f.id || phase === 'off');
              return (
                <li key={f.id} className="card" data-id={f.id} data-open={isOpen ? '1' : ''} data-shown={isShown ? '1' : ''} data-focus={f.id === focus ? '1' : ''}>
                  <KiteSwatch kite={f.kite} size={22} className="card-kite" />
                  <div className="card-body">
                    {isOpen && !isShown
                      ? <button type="button" className="card-q card-toggle" onClick={() => setShown(f.id)} aria-expanded="false">{f.q}</button>
                      : <p className="card-q">{f.q}</p>}
                    {isOpen ? (
                      <>
                        <p className="card-title">{f.title}</p>
                        {isShown && <p className="card-text"><Rich text={f.text} /></p>}
                        {isShown && f.href && <a className="card-link" href={f.href}>{f.linkLabel ?? 'More'}</a>}
                      </>
                    ) : (
                      <p className="card-shut">Cut this kite to get the answer.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
}
