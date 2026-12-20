// Copying to the clipboard. Call it straight from a click, key or pointer-up handler: browsers only
// allow it during one. Resolves false if the browser refused, so the page never claims a copy it didn't make.
export function copyText(text: string): Promise<boolean> {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  };
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text).then(() => true, () => fallback());
  return Promise.resolve(fallback());
}

// The page-wide signals between the kites (in the layout) and the contact page.
export const EMAIL_EVENT = 'kite:email';     // detail: { ok: boolean } after an email copy
export const CUT_EVENT = 'kite:cut';         // ask the cuttable kite on screen to be cut (the Copy button)

export function announceEmail(ok: boolean) {
  window.dispatchEvent(new CustomEvent(EMAIL_EVENT, { detail: { ok } }));
}
