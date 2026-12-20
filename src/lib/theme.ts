// Day or night. The choice lives on <html data-theme="day|night">. A tiny script in <head> (THEME_SCRIPT)
// sets it before the first paint, from the visitor's earlier choice or else their system setting, so the
// page never flashes the wrong sky. The kites listen for THEME_EVENT and relight themselves.
export type Theme = 'day' | 'night';

export const THEME_EVENT = 'kite:theme';   // detail: Theme
export const THEME_COLOR: Record<Theme, string> = { day: '#FCFCFB', night: '#0B1222' };
const KEY = 'theme';

export function currentTheme(): Theme {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'night' ? 'night' : 'day';
}

export function storedTheme(): Theme | null {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'day' || t === 'night' ? t : null;
  } catch {
    return null;
  }
}

// remember = false: follow the system setting without saving a choice
export function setTheme(t: Theme, remember = true) {
  const root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t === 'night' ? 'dark' : 'light';
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', THEME_COLOR[t]));
  if (remember) { try { localStorage.setItem(KEY, t); } catch { /* private mode: it just isn't remembered */ } }
  window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: t }));
}

export function onTheme(cb: (t: Theme) => void) {
  const on = (e: Event) => cb((e as CustomEvent<Theme>).detail);
  window.addEventListener(THEME_EVENT, on);
  return () => window.removeEventListener(THEME_EVENT, on);
}

// Runs in <head> before anything paints. Keep it small and free of imports.
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('${KEY}');if(t!=='day'&&t!=='night')t=matchMedia('(prefers-color-scheme: dark)').matches?'night':'day';var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t==='night'?'dark':'light';}catch(e){}})();`;
