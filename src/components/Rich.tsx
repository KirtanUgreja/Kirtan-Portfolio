// Text from src/content/site.ts with its keywords highlighted: **like this** becomes <mark>like this</mark>.
// A highlight marks the few words a visitor should not miss (what I'm open to, what's live).
export default function Rich({ text }: { text: string }) {
  const parts = text.split('**');
  return <>{parts.map((t, i) => (i % 2 ? <mark key={i} className="kw">{t}</mark> : t))}</>;
}
