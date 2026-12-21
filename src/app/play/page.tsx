// The kite game on its own page, sized to one screen: the sky on the left, the answers beside it.
import JsonLd from '@/components/JsonLd';
import { pageMeta } from '@/lib/seo';
import KiteGame from '@/components/KiteGame';
import { game, person } from '@/content/site';

export const metadata = pageMeta('/play');

export default function Play() {
  return (
    <main id="main" className="play-page">
      <JsonLd path="/play" />
      <KiteGame facts={game.facts} player={person.kite} title={<>{game.title} <em>{game.titleEm}</em></>} text={game.text} />
    </main>
  );
}
