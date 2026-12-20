'use client';
// The same header on every page, stuck to the top. My name goes home; the current page is marked;
// the moon switches the sky to night.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nav, person } from '@/content/site';
import ThemeToggle from './ThemeToggle';

export default function SiteHeader() {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className="top" id="top" data-scrolled={scrolled ? '1' : undefined} data-wide={path === '/play' ? '1' : undefined}>
      <div className="top-in">
        <Link className="mark" href="/" aria-current={path === '/' ? 'page' : undefined} aria-label={`${person.name}, home`}>
          {person.name.split(' ')[0]}<span className="mark-last"> {person.name.split(' ').slice(1).join(' ')}</span>
        </Link>
        <div className="top-right">
          <nav aria-label="Main">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>{n.label}</Link>
            ))}
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
