import type { Metadata, Viewport } from 'next';
import { Figtree, Newsreader } from 'next/font/google';
import KiteSky from '@/components/KiteSky';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { THEME_COLOR, THEME_SCRIPT } from '@/lib/theme';
import './globals.css';

// Figtree for everything (the face of the GitHub README and the Swarvani deck); Newsreader italic for one phrase.
const sans = Figtree({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const serif = Newsreader({ subsets: ['latin'], style: ['italic'], weight: ['400'], variable: '--font-serif', display: 'swap' });

const description = 'Kirtan Ugreja, AI engineer in Gujarat, India. He builds software end to end: open-source developer tools, a pharma manufacturing ERP, the chess-review site blunder.guru, and Swarvani AI, the startup he co-founded.';

export const metadata: Metadata = {
  title: { default: 'Kirtan Ugreja, co-founder of Swarvani AI', template: '%s · Kirtan Ugreja' },
  description,
  openGraph: { title: 'Kirtan Ugreja, co-founder of Swarvani AI', description, type: 'profile' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: THEME_COLOR.day },
    { media: '(prefers-color-scheme: dark)', color: THEME_COLOR.night },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // the head script sets data-theme before React runs, so React must not complain that it differs
    <html lang="en" className={`${sans.variable} ${serif.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <SiteHeader />
        <KiteSky />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
