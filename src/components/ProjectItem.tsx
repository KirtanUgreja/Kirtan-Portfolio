// One project in a list: its kite, name and kind, and what it does. No dates: the list is ranked, best
// first. A live one says so in a highlight and links to the site; a private one offers details by email.
import KiteSwatch from './KiteSwatch';
import { person, work, type Project } from '@/content/site';

export default function ProjectItem({ p }: { p: Project }) {
  const ask = `mailto:${person.email}?subject=${encodeURIComponent(`About ${p.title}`)}`;
  return (
    <li className="item item-proj">
      <KiteSwatch kite={p.kite} />
      <div>
        <p className="what">
          {p.href ? <a href={p.href}>{p.title}</a> : p.title}
          {p.live ? <mark className="kw kw-tag">{p.tag}</mark> : <span className="tag-note">{p.tag}</span>}
        </p>
        <p className="note">{p.text}</p>
        {p.closed && <p className="note-meta">{work.closed} <a href={ask}>{work.ask}</a></p>}
      </div>
    </li>
  );
}
