// A small flat kite in a project's own design, with a hairline edge so white paper still shows on white
// (and dark paper on the night sky).
export default function KiteSwatch({ kite, size = 28, className = 'swatch' }: { kite: string; size?: number; className?: string }) {
  const id = `kite-clip-${kite}-${size}`;
  const pts = '14,0.6 27.4,14 14,27.4 0.6,14';
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <defs><clipPath id={id}><polygon points={pts} /></clipPath></defs>
      <image href={`/textures/kites/kite_${kite}.webp`} width="28" height="28" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} />
      <polygon points={pts} fill="none" style={{ stroke: 'var(--swatch-edge)' }} strokeWidth="0.8" />
    </svg>
  );
}
