// Résumé: read it here, or download the PDF. The text comes from resume/resume.html, the same file the PDF is
// printed from (resume/build.sh), so the page and the PDF always say the same thing.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import JsonLd from '@/components/JsonLd';
import { pageMeta } from '@/lib/seo';
import { person } from '@/content/site';

export const metadata = pageMeta('/resume');
export const dynamic = 'force-static';   // the file is read once, at build time

const html = readFileSync(join(process.cwd(), 'resume/resume.html'), 'utf8');
const sheet = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'))
  .replace(/<h1>(.*?)<\/h1>/, '<p class="cv-name">$1</p>');   // the page has its own h1

export default function Resume() {
  return (
    <main id="main">
      <JsonLd path="/resume" />
      <section className="col page-head" aria-labelledby="resume-title">
        <h1 id="resume-title">Résumé</h1>
        <p className="actions cv-actions">
          <a className="btn btn-primary" href={person.resume} download>Download PDF</a>
          <a href={`mailto:${person.email}`}>Email me</a>
        </p>
        <article className="cv" aria-label={`${person.name}'s résumé`} dangerouslySetInnerHTML={{ __html: sheet }} />
      </section>
    </main>
  );
}
