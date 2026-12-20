// The kite game on its own page, sized to one screen: the sky on the left, the answers beside it.
import type { Metadata } from 'next';
import KiteGame from '@/components/KiteGame';
import { game, person } from '@/content/site';

export const metadata: Metadata = {
  title: 'Play',
  description: 'A kite fight from Uttarayan, the kite festival of Gujarat. Each kite you cut answers a question about Kirtan Ugreja.',
};

export default function Play() {
  return (
    <main id="main" className="play-page">
      <KiteGame facts={game.facts} player={person.kite} title={<>{game.title} <em>{game.titleEm}</em></>} text={game.text} />
    </main>
  );
}
