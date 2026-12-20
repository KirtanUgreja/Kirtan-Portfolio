'use client';
// On the contact page: says what happened after a cut (or the Copy button): copied, or not.
import { useEffect, useState } from 'react';
import { EMAIL_EVENT } from '@/lib/copy';

export default function EmailStatus({ email, idle, idleNarrow }: { email: string; idle: string; idleNarrow: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const [n, setN] = useState(0);
  useEffect(() => {
    const on = (e: Event) => { setState((e as CustomEvent<{ ok: boolean }>).detail.ok ? 'ok' : 'fail'); setN((x) => x + 1); };
    window.addEventListener(EMAIL_EVENT, on);
    return () => window.removeEventListener(EMAIL_EVENT, on);
  }, []);
  return (
    <p className="copy-status" role="status" data-state={state} data-n={n}>
      {state === 'ok' ? <>Copied <strong>{email}</strong> to your clipboard.</>
        : state === 'fail' ? <>Your browser didn&apos;t allow the copy. The address is <strong>{email}</strong>.</>
        : <><span className="wide-only">{idle}</span><span className="narrow-only">{idleNarrow}</span></>}
    </p>
  );
}
