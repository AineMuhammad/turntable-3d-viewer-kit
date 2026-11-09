import type { ReactNode } from 'react';
import { NavLinks } from '@/components/NavLinks';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-7xl gap-12 px-4 sm:px-6">
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-56 shrink-0 overflow-y-auto py-10 md:block">
        <nav aria-label="Documentation">
          <NavLinks />
        </nav>
      </aside>
      <main id="content" className="min-w-0 flex-1 py-10 pb-24">
        {children}
      </main>
    </div>
  );
}
