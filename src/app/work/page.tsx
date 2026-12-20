// Work: my jobs first (Swarvani links to its own page), then every project, best first. Private ones say
// so and offer details by email. What I'm open to, at the top and the bottom.
import type { Metadata } from 'next';
import Link from 'next/link';
import ProjectItem from '@/components/ProjectItem';
import Rich from '@/components/Rich';
import { experience, openTo, person, projects, work } from '@/content/site';

export const metadata: Metadata = {
  title: 'Work',
  description: "Kirtan Ugreja's work: co-founder of Swarvani AI, then projects including blunder.guru, d-design, Chess AR, Meeting Notes, a pharma ERP, SMS-GPT and teamagent.",
};

export default function Work() {
  return (
    <main id="main">
      <section className="col page-head" aria-labelledby="work-title">
        <h1 id="work-title">{work.title} <em>{work.titleEm}</em></h1>
        <p className="lead lead-s">{work.lead}</p>
        <p className="open-to"><Rich text={openTo} /></p>
      </section>

      <section className="col block-tight" aria-labelledby="experience">
        <h2 id="experience">{work.experience}</h2>
        <ol className="list">
          {experience.map((x) => (
            <li key={x.title} className="item item-plain">
              <div>
                <p className="what">{x.href ? <Link href={x.href}>{x.title}</Link> : x.title}<span className="tag-note">{x.role}</span></p>
                <p className="note">{x.text}</p>
              </div>
              <span className="when">{x.when}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="col block" aria-labelledby="projects">
        <h2 id="projects">{work.projects}</h2>
        <ol className="list">
          {projects.map((p) => <ProjectItem key={p.id} p={p} />)}
        </ol>
      </section>

      <section className="col block" aria-label="Work with me">
        <p className="open-to open-to-end"><Rich text={openTo} /></p>
        <p className="actions"><a className="btn btn-primary" href={`mailto:${person.email}`}>Email me</a><Link href="/contact">Other ways to reach me</Link></p>
      </section>
    </main>
  );
}
