// The footer on every page: how to reach me, the pages, and the time in Gujarat.
// Dark, so the kites' strings in the margins disappear behind it like behind a rooftop.
import Link from 'next/link';
import { footer, nav, person } from '@/content/site';
import CopyButton from './CopyButton';
import LocalTime from './LocalTime';
import PluckString from './PluckString';
import Rich from './Rich';

export default function SiteFooter() {
  return (
    <footer className="foot">
      <PluckString />
      <div className="foot-in">
        <div className="foot-main">
          <p className="foot-line"><Rich text={footer.line} /></p>
          <p className="foot-mail">
            <a href={`mailto:${person.email}`}>{person.email}</a>
            <CopyButton text={person.email} className="on-dark" />
          </p>
        </div>
        <nav className="foot-col" aria-label="Pages">
          <p className="foot-h">Pages</p>
          <ul>
            <li><Link href="/">Home</Link></li>
            {nav.map((n) => <li key={n.href}><Link href={n.href}>{n.label}</Link></li>)}
          </ul>
        </nav>
        <div className="foot-col">
          <p className="foot-h">Elsewhere</p>
          <ul>
            <li><a rel="me" href={person.github}>GitHub</a></li>
            <li><a rel="me" href={person.linkedin}>LinkedIn</a></li>
            <li><a href={person.resume}>Résumé (PDF)</a></li>
            <li><a href={footer.swarvaniHref}>swarvani.com</a></li>
          </ul>
        </div>
        <div className="foot-col">
          <p className="foot-h">In Gujarat now</p>
          <p className="foot-time"><LocalTime /></p>
          <p className="foot-note">{person.timezone}</p>
        </div>
      </div>
      <div className="foot-base">
        <p>© {footer.year} {person.name}</p>
        <p>{footer.credit}</p>
        <a href="#top">Back to top</a>
      </div>
    </footer>
  );
}
