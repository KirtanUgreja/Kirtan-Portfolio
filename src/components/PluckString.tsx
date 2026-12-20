'use client';
// A kite string across the top of the footer. Bring the pointer to it and it bends with you; move away
// and it springs back and rings. With reduced motion it just eases back.
import { useEffect, useRef } from 'react';

const REST = 22;   // the string's height in the svg, px

export default function PluckString() {
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    const el = svg.current, p = path.current;
    if (!el || !p) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = el.clientWidth, x = w / 2, y = 0, v = 0, target = 0, held = false, raf = 0, last = 0;
    const draw = () => p.setAttribute('d', `M0 ${REST} Q ${x.toFixed(1)} ${(REST + y * 2).toFixed(2)} ${w} ${REST}`);
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (held) { y += (target - y) * (1 - Math.exp(-dt * 30)); v = 0; }
      else if (reduced) { y += (0 - y) * (1 - Math.exp(-dt * 12)); }
      else { v += (-900 * y - 5 * v) * dt; y += v * dt; }   // a taut string: rings at about 5 Hz, dies in a second or so
      draw();
      el.dataset.ringing = Math.abs(y) > 1.5 ? '1' : '';
      if (held || Math.abs(y) > 0.05 || Math.abs(v) > 0.5) raf = requestAnimationFrame(tick);
      else { y = 0; v = 0; draw(); el.dataset.ringing = ''; }
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top - REST;
      if (Math.abs(py) < 18 && px > 8 && px < r.width - 8) {
        held = true; x = px; target = Math.max(-14, Math.min(14, py));
      } else if (held) held = false;   // let go: it rings
      kick();
    };
    const leave = () => { if (held) { held = false; kick(); } };
    const resize = () => { w = el.clientWidth; x = Math.min(x, w); draw(); };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    draw();
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);
  return (
    <svg ref={svg} className="pluck" aria-hidden="true" focusable="false">
      <path ref={path} d={`M0 ${REST} L 4000 ${REST}`} />
    </svg>
  );
}
