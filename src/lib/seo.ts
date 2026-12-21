// Everything search engines and AI assistants read about the site. It is built from src/content/site.ts, so
// it can't say something the pages don't. Moving to another domain? Change SITE only.
import type { Metadata } from 'next';
import { education, experience, game, intro, person, projects, startup } from '@/content/site';

export const SITE = 'https://www.kirtanugreja.me';
export const UPDATED = '2026-12-21T23:00:00+05:30';   // when the content last changed; Google wants the time and zone too
export const url = (path: string) => (path === '/' ? `${SITE}/` : SITE + path);
export const plain = (t: string) => t.replaceAll('**', '');

export const PAGES = {
  '/': {
    title: 'Kirtan Ugreja, AI Engineer and Co-founder of Swarvani AI',
    description: 'Portfolio of Kirtan Ugreja, an AI engineer in Gujarat, India, and co-founder of Swarvani AI. Projects, experience, résumé and contact.',
  },
  '/work': {
    title: 'Portfolio: Projects and Experience',
    description: 'Projects by Kirtan Ugreja: blunder.guru (free chess game review), a pharma ERP, d-design, Chess AR, SMS-GPT, Meeting Notes and more, plus work experience.',
  },
  '/startup': {
    title: 'Swarvani AI: Client Meeting to Clickable Prototype',
    description: 'Swarvani AI listens to a client meeting and builds a clickable app prototype while the client is still talking. Co-founded by Kirtan Ugreja and Dhrumil Patel.',
  },
  '/play': {
    title: 'Kite Fight Game from Uttarayan',
    description: "Play a short kite fight from Uttarayan, Gujarat's kite festival, in your browser. Every kite you cut answers a question about Kirtan Ugreja.",
  },
  '/contact': {
    title: 'Contact: Custom Software and Technical Co-founder',
    description: 'Email Kirtan Ugreja, an AI engineer in Gujarat, India, about custom software, an idea you want built, or a technical co-founder for your startup.',
  },
  '/resume': {
    title: 'Résumé',
    description: 'Résumé of Kirtan Ugreja, AI engineer and co-founder of Swarvani AI: experience, projects, skills and education. Read it online or download the PDF.',
  },
} as const;
export type Path = keyof typeof PAGES;

export function pageMeta(path: Path): Metadata {
  const { title, description } = PAGES[path];
  const full = path === '/' ? title : `${title} | ${person.name}`;
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: url(path) },
    openGraph: { title: full, description, url: url(path), siteName: person.name, locale: 'en_IN', type: path === '/' ? 'profile' : 'website',
      ...(path === '/' ? { firstName: 'Kirtan', lastName: 'Ugreja', username: 'KirtanUgreja' } : {}) },
    twitter: { card: 'summary_large_image', title: full, description },
  };
}

// ── structured data (schema.org) ──
const ME = `${SITE}/#person`, WEB = `${SITE}/#website`, ORG = `${SITE}/startup#organization`;
const uni = (name: string) => ({ '@type': 'CollegeOrUniversity', name });

const me = {
  '@type': 'Person', '@id': ME, name: person.name, alternateName: ['Ugreja Kirtan', 'KirtanUgreja'], givenName: 'Kirtan', familyName: 'Ugreja', url: url('/'), mainEntityOfPage: { '@id': `${SITE}/#page` },
  email: `mailto:${person.email}`, jobTitle: 'AI Engineer and Co-founder', description: `${person.name} is an AI engineer in Gujarat, India, and co-founder of Swarvani AI.`,
  // other people share the name (a YouTube channel and a second LinkedIn aren't this one)
  disambiguatingDescription: 'Computer Engineering student at CHARUSAT University, co-founder of Swarvani AI and maker of blunder.guru',
  address: { '@type': 'PostalAddress', addressRegion: 'Gujarat', addressCountry: 'IN' },
  sameAs: [person.github, person.linkedin, 'https://huggingface.co/kirtanUgreja'],
  worksFor: { '@id': ORG }, affiliation: uni('CHARUSAT University'), alumniOf: uni('Parul University'),
  knowsAbout: ['Artificial intelligence', 'AI agents', 'Large language models', 'Web development', 'Custom software development', 'Cloud infrastructure', 'Automation'],
};
const org = {
  '@type': 'Organization', '@id': ORG, name: startup.name, url: startup.href, logo: 'https://www.swarvani.com/icon.svg', description: startup.what, foundingDate: '2026-06',
  founder: [{ '@id': ME }, { '@type': 'Person', name: 'Dhrumil Patel', jobTitle: 'Co-founder, business and growth', sameAs: ['https://www.linkedin.com/in/itechdp/'] }],
};
const site = { '@type': 'WebSite', '@id': WEB, url: url('/'), name: person.name, alternateName: ['Kirtan Ugreja Portfolio', 'kirtanugreja.me'], inLanguage: 'en', publisher: { '@id': ME } };

export function jsonLd(path: Path) {
  const { title, description } = PAGES[path];
  const kind = path === '/' ? 'ProfilePage' : path === '/work' ? 'CollectionPage' : path === '/contact' ? 'ContactPage' : 'WebPage';
  const page: Record<string, unknown> = { '@type': kind, '@id': `${url(path)}#page`, url: url(path), name: title, description, inLanguage: 'en', isPartOf: { '@id': WEB }, dateModified: UPDATED };
  const graph: object[] = [site, me, org, page];
  if (path === '/startup') page.mainEntity = { '@id': ORG };
  else if (path !== '/work' && path !== '/play') page.mainEntity = { '@id': ME };
  if (path === '/work') {
    page.mainEntity = { '@type': 'ItemList', itemListElement: projects.map((p, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'CreativeWork', name: p.title, description: p.text, ...(p.href ? { url: p.href } : {}), creator: { '@id': ME } },
    })) };
  }
  if (path === '/play') {
    page.mainEntity = { '@type': 'VideoGame', name: `${game.title} ${game.titleEm}`, description, url: url(path), genre: 'Casual', gamePlatform: 'Web browser', isAccessibleForFree: true, creator: { '@id': ME } };
  }
  if (path !== '/') {
    graph.push({ '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: person.name, item: url('/') },
      { '@type': 'ListItem', position: 2, name: title, item: url(path) },
    ] });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

// ── llms.txt (llmstxt.org): the site in Markdown, for AI assistants ──
export function llms(full: boolean) {
  const L: string[] = [`# ${person.name}`, '', `> ${PAGES['/'].description}`, '', plain(intro.lead), '', '## Pages', ''];
  for (const p of Object.keys(PAGES) as Path[]) L.push(`- [${PAGES[p].title}](${url(p)}): ${PAGES[p].description}`);
  L.push('', '## Projects', '');
  for (const p of projects) L.push(`- ${p.href ? `[${p.title}](${p.href})` : `**${p.title}**`} (${p.tag})${full ? `: ${p.text}${p.closed ? ' The code is private.' : ''}` : ''}`);
  if (full) {
    L.push('', '## Experience', '');
    for (const e of experience) L.push(`- **${e.title}**, ${e.role} (${e.when}): ${e.text}`);
    L.push('', '## Education', '');
    for (const e of education) L.push(`- **${e.degree}**, ${e.school} (${e.when})${e.text ? `: ${e.text}` : ''}`);
    L.push('', `## ${startup.name}`, '', `${startup.line} ${startup.what}`, '', startup.problem, '');
    for (const s of startup.steps) L.push(`- **${s.title}**: ${s.text}`);
    L.push('', `Who it's for: ${startup.who}`, '');
    for (const s of startup.status) L.push(`- ${s.k}: ${s.v}`);
    for (const t of startup.team) L.push(`- ${t.name}, ${t.role}: ${t.text}`);
    L.push('', '## Questions and answers', '');
    for (const f of game.facts) L.push(`- **${f.q}** ${f.title} ${plain(f.text)}`);
  }
  L.push('', '## Contact', '', `- Email: ${person.email}`, `- [LinkedIn](${person.linkedin})`, `- [GitHub](${person.github})`, `- [Swarvani AI](${startup.href})`, `- Location: ${person.place}`);
  if (!full) L.push('', '## Optional', '', `- [Everything on the site in one file](${SITE}/llms-full.txt)`);
  return new Response(L.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
