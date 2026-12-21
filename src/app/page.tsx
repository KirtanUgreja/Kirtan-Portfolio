// Home: who I am, a punch line and one paragraph about me (first screen), a few of my projects with a link
// to the rest, and my education. Everything is plain HTML. The kites are decoration: in the margins on wide
// screens, above the name on phones.
import JsonLd from '@/components/JsonLd';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import InlineKite from '@/components/InlineKite';
import ProjectItem from '@/components/ProjectItem';
import Rich from '@/components/Rich';
import { INLINE } from '@/content/kites';
import { education, intro, openTo, person, projects, selected, work } from '@/content/site';

export const metadata = pageMeta('/');

export default function Home() {
  const picks = selected.map((id) => projects.find((p) => p.id === id)!);
  return (
    <main id="main">
      <JsonLd path="/" />
      <section className="col intro" aria-labelledby="name">
        <InlineKite spec={INLINE.home} />
        <h1 id="name">{person.name}</h1>
        <p className="sub">{intro.sub}</p>
        <p className="punch">{intro.punch} <em>{intro.punchEm}</em></p>
        <p className="lead lead-s"><Rich text={intro.lead} /></p>
        <p className="actions">
          <a className="btn btn-primary" href={`mailto:${person.email}`}>Email me</a>
          <a href={person.linkedin}>LinkedIn</a>
          <a href={person.github}>GitHub</a>
          <a href={person.resume}>Résumé (PDF)</a>
        </p>
        <p className="open-to"><Rich text={openTo} /></p>
        <p className="aside"><Link href="/play">{intro.game}</Link></p>
      </section>

      <section className="col block" aria-labelledby="launched">
        <h2 id="launched">{work.home}</h2>
        <ol className="list">
          {picks.map((p) => <ProjectItem key={p.id} p={p} />)}
        </ol>
        <p className="more"><Link href="/work">{work.more}</Link></p>
      </section>

      <section className="col block" aria-labelledby="education">
        <h2 id="education">Education</h2>
        <ol className="list">
          {education.map((e) => (
            <li key={e.degree} className="item item-plain">
              <div>
                <p className="what">{e.degree}</p>
                <p className="note">{e.school}.{e.text ? ` ${e.text}` : ''}</p>
              </div>
              <span className="when">{e.when}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
