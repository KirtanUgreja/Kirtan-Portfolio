// Contact: email first. Cutting the kite's string (in the margin on wide screens, above on phones)
// copies my address; the Copy email button does the same for keyboards and screen readers.
import JsonLd from '@/components/JsonLd';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import CopyButton from '@/components/CopyButton';
import EmailStatus from '@/components/EmailStatus';
import InlineKite from '@/components/InlineKite';
import LocalTime from '@/components/LocalTime';
import Rich from '@/components/Rich';
import { INLINE } from '@/content/kites';
import { contact, person, startup } from '@/content/site';

export const metadata = pageMeta('/contact');

export default function Contact() {
  return (
    <main id="main">
      <JsonLd path="/contact" />
      <section className="col page-head" aria-labelledby="contact-title">
        <h1 id="contact-title"><span className="sr-only">{contact.title}: </span>{contact.punch} <em>{contact.punchEm}</em></h1>
        <p className="lead">{contact.lead}</p>
        <p className="open-to"><Rich text={contact.open} /></p>
        <InlineKite spec={INLINE.contact} className="inline-kite-cut" />
        <EmailStatus email={person.email} idle={contact.idle} idleNarrow={contact.idleNarrow} />
      </section>

      <section className="col block-tight" aria-label="Ways to reach me">
        <dl className="ways">
          <div>
            <dt>Email</dt>
            <dd className="ways-mail"><a href={`mailto:${person.email}`}>{person.email}</a><CopyButton text={person.email} cut /></dd>
          </div>
          <div><dt>LinkedIn</dt><dd><a href={person.linkedin}>{person.linkedinLabel}</a></dd></div>
          <div><dt>GitHub</dt><dd><a href={person.github}>{person.githubLabel}</a></dd></div>
          <div><dt>Résumé</dt><dd><Link href="/resume">Read it here</Link> or <a href={person.resume} download>download the PDF</a></dd></div>
          <div><dt>Swarvani</dt><dd>Want a demo or our pitch deck? Check <Link href="/startup">the startup page</Link> or {startup.hrefLabel}.</dd></div>
          <div><dt>Where</dt><dd>{person.place} ({person.timezone}). It&apos;s <LocalTime /> here now.</dd></div>
        </dl>
      </section>
    </main>
  );
}
