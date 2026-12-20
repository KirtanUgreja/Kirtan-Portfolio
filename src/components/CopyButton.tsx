'use client';
// A small button that copies my email and says whether it worked. `cut` also cuts the kite on screen.
import { useEffect, useRef, useState } from 'react';
import { CUT_EVENT, announceEmail, copyText } from '@/lib/copy';

export default function CopyButton({ text, label = 'Copy email', cut = false, className = '' }: { text: string; label?: string; cut?: boolean; className?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const click = () => {
    copyText(text).then((ok) => {
      setState(ok ? 'ok' : 'fail');
      announceEmail(ok);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState('idle'), 2600);
    });
    if (cut) window.dispatchEvent(new Event(CUT_EVENT));
  };
  return (
    <button type="button" className={`copy-btn ${className}`} onClick={click} data-state={state}>
      <span aria-hidden="true">{state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy failed' : label}</span>
      <span className="sr-only" aria-live="polite">{state === 'ok' ? 'Email copied' : state === 'fail' ? "Couldn't copy the email" : label}</span>
    </button>
  );
}
