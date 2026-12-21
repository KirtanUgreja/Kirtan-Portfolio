'use client';
// One kite above the text, on phones and narrow windows (on wide screens the kites fly in the margins
// instead, see KiteSky). It only builds its 3D while the screen is narrow and it is near the screen.
// A tap or a drag tugs it; a kite marked `cut` can have its string cut, which copies my email.
import { useEffect, useRef, useState } from 'react';
import { person } from '@/content/site';
import { CUT_EVENT, announceEmail, copyText } from '@/lib/copy';
import { currentTheme, onTheme } from '@/lib/theme';
import { afterPaint } from '@/lib/idle';
import type { KiteSpec, KiteStage } from '@/kite/stage';

const NARROW = '(max-width: 1179.98px)';

export default function InlineKite({ spec, className = '' }: { spec: KiteSpec; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = matchMedia(NARROW);
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!narrow || !canvas) return;
    let stage: KiteStage | null = null, gone = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ro = new ResizeObserver(() => stage?.resize());
    const io = new IntersectionObserver(([e]) => stage?.setPaused(!e.isIntersecting || document.hidden));
    const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    const move = (e: PointerEvent) => {
      if (!stage) return;
      const what = stage.pointer(...at(e));
      canvas.style.cursor = what === 'kite' ? (spec.cut ? 'pointer' : 'grab') : what === 'string' ? 'crosshair' : '';
    };
    const down = (e: PointerEvent) => {
      if (!stage) return;
      stage.pointer(...at(e));
      if (stage.press()) canvas.setPointerCapture(e.pointerId);
    };
    const up = () => { if (stage?.release()) copyText(person.email).then(announceEmail); };
    const leave = () => { stage?.pointer(null); canvas.style.cursor = ''; };
    const cutReq = () => stage?.cutFirst();
    const vis = () => stage?.setPaused(document.hidden);
    const offTheme = onTheme((t) => stage?.setNight(t === 'night'));
    afterPaint().then(() => (gone ? null : import('@/kite/stage'))).then(async (mod) => {
      if (!mod) return;
      const { KiteStage } = mod;
      if (gone) return;
      try {
        stage = new KiteStage({ canvas, reduced, night: currentTheme() === 'night' });
        await stage.init();
        await stage.setKites([spec]);
        if (gone) return;
        canvas.dataset.ready = '1';
        ro.observe(canvas); io.observe(canvas);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', up);
        canvas.addEventListener('pointerleave', leave);
        window.addEventListener(CUT_EVENT, cutReq);
        document.addEventListener('visibilitychange', vis);
      } catch (err) {
        console.warn('kite: 3D unavailable', err);
        canvas.dataset.ready = 'failed';
      }
    });
    return () => {
      gone = true;
      ro.disconnect(); io.disconnect();
      canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      window.removeEventListener(CUT_EVENT, cutReq);
      document.removeEventListener('visibilitychange', vis);
      offTheme();
      stage?.dispose();
      delete canvas.dataset.ready;
    };
  }, [narrow, spec]);

  return <canvas ref={ref} className={`inline-kite ${className}`} data-cut={spec.cut ? '1' : undefined} aria-hidden="true" />;
}
