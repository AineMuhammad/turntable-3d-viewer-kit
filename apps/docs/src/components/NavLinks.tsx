'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV } from '@/lib/nav';

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="space-y-7">
      {NAV.map((section) => (
        <div key={section.title}>
          <h2 className="mb-2 px-3 font-mono text-[11px] font-medium tracking-[0.12em] text-fg-muted uppercase">
            {section.title}
          </h2>
          <ul className="space-y-px border-l border-border">
            {section.items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`-ml-px block border-l-2 py-1.5 pr-3 pl-[11px] text-sm transition-colors ${
                      active
                        ? 'border-accent font-medium text-fg'
                        : 'border-transparent text-fg-muted hover:border-border-strong hover:text-fg'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
