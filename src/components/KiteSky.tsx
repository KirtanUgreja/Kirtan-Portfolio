'use client';
// The kites in the empty margins beside the column, on wide screens: two fixed canvases behind the page
// (they never take a click from the text). Each page has its own kites (src/content/kites.ts). Pointing
// at a kite lifts it and pressing tugs it; on the contact page cutting its string copies my email.
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { skyFor } from '@/content/kites';
import { person } from '@/content/site';
import { CUT_EVENT, announceEmail, copyText } from '@/lib/copy';
import { currentTheme, onTheme } from '@/lib/theme';
import { afterPaint } from '@/lib/idle';
import type { KiteStage } from '@/kite/stage';

const WIDE = '(min-width: 1180px)';
const SIDES = ['left', 'right'] as const;
type Side = (typeof SIDES)[number];

export default function KiteSky() {
  const path = usePathname();
  const left = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  const stages = useRef<Partial<Record<Side, KiteStage>>>({});
  const [wide, setWide] = useState(false);
  const [ready, setReady] = useState(false);
  const sky = skyFor(path);
  const any = sky.left.length + sky.right.length > 0;

  useEffect(() => {
    const mq = matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // the two stages exist only while the screen is wide
  useEffect(() => {
    if (!wide) return;
    let gone = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canvases: Record<Side, HTMLCanvasElement | null> = { left: left.current, right: right.current };
    const ro = new ResizeObserver(() => { for (const s of SIDES) stages.current[s]?.resize(); });
    afterPaint().then(() => (gone ? null : import('@/kite/stage'))).then(async (mod) => {
      if (!mod) return;
      const { KiteStage } = mod;
      if (gone) return;
      try {
        const night = currentTheme() === 'night';
        for (const s of SIDES) stages.current[s] = new KiteStage({ canvas: canvases[s]!, reduced, night });
        await Promise.all(SIDES.map((s) => stages.current[s]!.init()));
        if (gone) return;
        for (const s of SIDES) ro.observe(canvases[s]!);
        if (process.env.NODE_ENV !== 'production') (window as unknown as { __sky: unknown }).__sky = stages.current;   // for automated tests
        setReady(true);
      } catch (err) {
        console.warn('kites: 3D unavailable', err);
      }
    });
    const vis = () => { for (const s of SIDES) stages.current[s]?.setPaused(document.hidden); };
    document.addEventListener('visibilitychange', vis);
    return () => {
      gone = true;
      ro.disconnect();
      document.removeEventListener('visibilitychange', vis);
      for (const s of SIDES) { stages.current[s]?.dispose(); stages.current[s] = undefined; }
      setReady(false);
    };
  }, [wide]);

  // this page's kites
  useEffect(() => {
    if (!ready) return;
    for (const s of SIDES) void stages.current[s]?.setKites(sky[s]);
  }, [ready, sky]);

  // day or night sky
  useEffect(() => {
    if (!ready) return;
    const set = (night: boolean) => { for (const s of SIDES) stages.current[s]?.setNight(night); };
    set(currentTheme() === 'night');
    return onTheme((t) => set(t === 'night'));
  }, [ready]);

  // the pointer, from the window: the canvases sit behind the page and never block it
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    const canvases: Record<Side, HTMLCanvasElement | null> = { left: left.current, right: right.current };
    const local = (e: PointerEvent, s: Side) => {
      const c = canvases[s];
      if (!c) return null;
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      return x >= 0 && y >= 0 && x <= r.width && y <= r.height ? { x, y } : null;
    };
    const move = (e: PointerEvent) => {
      let what: string | null = null;
      for (const s of SIDES) {
        const st = stages.current[s];
        if (!st) continue;
        const p = local(e, s);
        what = (p ? st.pointer(p.x, p.y) : st.pointer(null)) ?? what;
      }
      if (what) root.dataset.kite = what; else delete root.dataset.kite;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      for (const s of SIDES) {
        const st = stages.current[s], p = local(e, s);
        if (!st || !p) continue;
        st.pointer(p.x, p.y);
        if (st.press()) { e.preventDefault(); root.dataset.kitePress = '1'; }
      }
    };
    const up = () => {
      delete root.dataset.kitePress;
      let cut = false;
      for (const s of SIDES) if (stages.current[s]?.release()) cut = true;
      // still inside the pointer-up handler, so the browser allows the copy
      if (cut) copyText(person.email).then(announceEmail);
    };
    const leave = () => { for (const s of SIDES) stages.current[s]?.pointer(null); delete root.dataset.kite; };
    // the Copy button on the contact page cuts the kite too (it copies the email itself)
    const cutReq = () => { for (const s of SIDES) stages.current[s]?.cutFirst(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener(CUT_EVENT, cutReq);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener(CUT_EVENT, cutReq);
      delete root.dataset.kite; delete root.dataset.kitePress;
    };
  }, [ready]);

  return (
    <div className="sky" data-on={ready && any ? '1' : ''} aria-hidden="true">
      <canvas ref={left} className="sky-l" />
      <canvas ref={right} className="sky-r" />
    </div>
  );
}
