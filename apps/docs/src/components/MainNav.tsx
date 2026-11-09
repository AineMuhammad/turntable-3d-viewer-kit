'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/docs', label: 'Docs', match: '/docs' },
  { href: '/examples/basic', label: 'Examples', match: '/examples' },
  { href: '/integrations/html', label: 'Integrations', match: '/integrations' },
  { href: '/showcase', label: 'Showcase', match: '/showcase' },
];

export function MainNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden md:block">
      <ul className="flex items-center gap-0.5 rounded-full border border-border bg-surface/60 p-1 text-sm">
        {LINKS.map((link) => {
          const active = pathname.startsWith(link.match);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-full px-3.5 py-1.5 transition-colors ${
                  active ? 'bg-bg-muted font-medium text-fg' : 'text-fg-muted hover:text-fg'
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
