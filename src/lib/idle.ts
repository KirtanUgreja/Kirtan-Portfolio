// Resolves once the page has loaded, its text has painted and the browser has a free moment. The kites wait
// for this, so on a slow phone their 3D code never competes with the words.
export async function afterPaint(): Promise<void> {
  if (document.readyState !== 'complete') await new Promise<void>((ok) => window.addEventListener('load', () => ok(), { once: true }));
  await new Promise<void>((ok) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => ok(), { timeout: 1500 });
    else setTimeout(ok, 200);   // Safari
  });
}
