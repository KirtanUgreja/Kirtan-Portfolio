import type { MetadataRoute } from 'next';
import { person } from '@/content/site';
import { PAGES } from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: person.name, short_name: 'Kirtan', description: PAGES['/'].description, start_url: '/', display: 'browser',
    background_color: '#FCFCFB', theme_color: '#FCFCFB',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  };
}
