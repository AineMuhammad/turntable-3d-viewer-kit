import type { ReactNode } from 'react';

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1 font-mono text-[11px] tracking-[0.12em] text-fg-muted uppercase">
      <span className="size-1.5 rounded-full bg-gradient-to-r from-accent to-accent-2" aria-hidden="true" />
      {children}
    </p>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 max-w-3xl">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-[2.6rem] sm:leading-[1.1]">{title}</h1>
      {children && <div className="mt-4 text-[17px] leading-relaxed text-fg-muted">{children}</div>}
    </header>
  );
}

export function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section className="mt-14 max-w-4xl" aria-labelledby={id}>
      <h2 id={id} className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight">
        {title}
        <span className="h-px flex-1 bg-gradient-to-r from-border-strong to-transparent" aria-hidden="true" />
      </h2>
      {children}
    </section>
  );
}
