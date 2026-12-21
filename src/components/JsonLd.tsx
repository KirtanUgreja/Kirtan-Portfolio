// Structured data for one page, for search engines. Nothing visible.
import { jsonLd, type Path } from '@/lib/seo';

export default function JsonLd({ path }: { path: Path }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(path)).replace(/</g, '\\u003c') }} />;
}
