// The startup: what Swarvani does, for whom, where it stands, and who is building it.
// From the pitch deck and swarvani.com, without numbers or the raise. One startup, so one kite.
import type { Metadata } from 'next';
import InlineKite from '@/components/InlineKite';
import { INLINE } from '@/content/kites';
import { person, startup } from '@/content/site';

export const metadata: Metadata = {
  title: 'Startup: Swarvani AI',
  description: `${startup.line} ${startup.what}`,
};

export default function Startup() {
  const deck = `mailto:${person.email}?subject=${encodeURIComponent(startup.deckSubject)}`;
  return (
    <main id="main">
      <section className="col page-head" aria-labelledby="startup-title">
        <InlineKite spec={INLINE.startup} />
        <h1 id="startup-title">{startup.name}</h1>
        <p className="sub">{startup.sub}</p>
        <p className="punch">{startup.punch} <em>{startup.punchEm}</em></p>
        <p className="lead lead-s">{startup.what}</p>
        <p className="actions">
          <a className="btn btn-primary" href={deck}>{startup.deckLabel}</a>
          <a href={startup.href}>See it on {startup.hrefLabel}</a>
        </p>
      </section>

      <section className="col block" aria-labelledby="problem">
        <h2 id="problem">The problem</h2>
        <p>{startup.problem}</p>
      </section>

      <section className="col block" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="runin">
          {startup.steps.map((s) => <li key={s.title}><strong>{s.title}.</strong> {s.text}</li>)}
        </ol>
      </section>

      <section className="col block" aria-labelledby="who">
        <h2 id="who">Who it&apos;s for</h2>
        <p>{startup.who}</p>
      </section>

      <section className="col block" aria-labelledby="where">
        <h2 id="where">Where it stands</h2>
        <dl className="table">
          {startup.status.map((f) => <div key={f.k}><dt>{f.k}</dt><dd>{f.v}</dd></div>)}
        </dl>
      </section>

      <section className="col block" aria-labelledby="team">
        <h2 id="team">The team</h2>
        <ul className="list">
          {startup.team.map((m) => (
            <li key={m.name} className="item item-plain">
              <div>
                <p className="what">{m.href ? <a href={m.href}>{m.name}</a> : m.name}<span className="tag-note">{m.role}</span></p>
                <p className="note">{m.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="col block" aria-labelledby="talk">
        <h2 id="talk">Talk to us</h2>
        <p>{startup.deckText} Agencies can book a demo on <a href={startup.href}>{startup.hrefLabel}</a>.</p>
        <p className="actions"><a className="btn btn-primary" href={deck}>{startup.deckLabel}</a></p>
      </section>
    </main>
  );
}
