'use client';
// Day or night sky, in the header. A toggle button ("Night sky", pressed at night). Which icon shows is
// decided by CSS from <html data-theme>, so the first paint is right before React runs. Until the visitor
// picks, the site follows their system setting, live.
import { useEffect, useState } from 'react';
import { currentTheme, onTheme, setTheme, storedTheme, type Theme } from '@/lib/theme';

export default function ThemeToggle() {
  const [t, setT] = useState<Theme | null>(null);
  useEffect(() => {
    setT(currentTheme());
    const off = onTheme(setT);
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const system = () => { if (!storedTheme()) setTheme(mq.matches ? 'night' : 'day', false); };
    mq.addEventListener('change', system);
    return () => { off(); mq.removeEventListener('change', system); };
  }, []);
  const night = t === 'night';
  return (
    <button
      type="button" className="theme-btn" aria-pressed={t === null ? undefined : night}
      title={night ? 'Day sky' : 'Night sky'}
      onClick={() => setTheme(currentTheme() === 'night' ? 'day' : 'night')}
    >
      <span className="sr-only">Night sky</span>
      {/* a crescent moon: switch to night */}
      <svg className="i-moon" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d="M15.6 12.9A6.6 6.6 0 0 1 7.1 4.4a6.6 6.6 0 1 0 8.5 8.5Z" />
      </svg>
      {/* a sun: switch back to day */}
      <svg className="i-sun" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <circle cx="10" cy="10" r="3.6" />
        <path d="M10 2.2v1.9M10 15.9v1.9M2.2 10h1.9M15.9 10h1.9M4.5 4.5l1.3 1.3M14.2 14.2l1.3 1.3M4.5 15.5l1.3-1.3M14.2 5.8l1.3-1.3" />
      </svg>
    </button>
  );
}
