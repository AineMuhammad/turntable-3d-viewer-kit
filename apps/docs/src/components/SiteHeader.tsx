import Link from 'next/link';
import { Logo } from './Logo';
import { MainNav } from './MainNav';
import { MobileNav } from './MobileNav';
import { ThemeToggle } from './ThemeToggle';

export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-30 border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="rounded-lg" aria-label="Turntable home">
            <Logo />
          </Link>
          <span className="hidden rounded-full border border-border px-2 py-0.5 font-mono text-[11px] text-fg-muted sm:inline">
            v1.0
          </span>
        </div>
        <MainNav />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            href="/docs"
            className="btn-primary ml-1 hidden min-h-9 items-center rounded-full px-4 text-sm font-medium sm:inline-flex"
          >
            Get started
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
