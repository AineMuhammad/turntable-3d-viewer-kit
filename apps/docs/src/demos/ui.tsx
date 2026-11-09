'use client';

import { useCallback, useState, type ReactNode } from 'react';

/** Live demo frame: the viewer on a spotlight stage, a control console and an event log below. */
export function DemoFrame({ viewer, controls, log }: { viewer: ReactNode; controls?: ReactNode; log?: string[] }) {
  return (
    <div className="gradient-border overflow-hidden rounded-brand bg-surface shadow-brand">
      <div className="stage-bg relative">
        <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-2 rounded-full border border-border bg-glass px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase backdrop-blur">
          <span className="pulse-dot size-1.5 rounded-full bg-accent-2" aria-hidden="true" />
          Live
        </span>
        {viewer}
      </div>
      {(controls || log) && (
        <div className="grid border-t border-border lg:grid-cols-[1fr_minmax(0,17rem)]">
          <div className="flex flex-wrap items-start gap-4 p-5">{controls}</div>
          {log && <EventLog entries={log} />}
        </div>
      )}
    </div>
  );
}

function EventLog({ entries }: { entries: string[] }) {
  return (
    <div className="border-t border-border bg-[var(--code-bg)] p-5 lg:border-t-0 lg:border-l">
      <h3 className="mb-2 font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">Event stream</h3>
      {entries.length === 0 ? (
        <p className="font-mono text-xs text-fg-muted">
          <span className="text-accent">›</span> waiting for events…
        </p>
      ) : (
        <ol data-testid="event-log" aria-live="polite" className="max-h-32 space-y-1 overflow-y-auto font-mono text-xs">
          {entries.map((entry, index) => (
            <li key={`${index}-${entry}`} className={index === 0 ? 'text-fg' : 'text-fg-muted'}>
              <span className="text-accent">›</span> {entry}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function useEventLog(limit = 8) {
  const [entries, setEntries] = useState<string[]>([]);
  const log = useCallback((entry: string) => setEntries((current) => [entry, ...current].slice(0, limit)), [limit]);
  return [entries, log] as const;
}

export function Button({
  children,
  pressed,
  ...props
}: { children: ReactNode; pressed?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'>) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      {...props}
      className={`min-h-9 rounded-full border px-3.5 text-sm font-medium transition-all disabled:opacity-50 ${
        pressed
          ? 'border-transparent bg-accent text-accent-fg shadow-[0_6px_18px_-6px_var(--accent)]'
          : 'border-border bg-surface text-fg hover:-translate-y-px hover:border-border-strong'
      }`}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, htmlFor }: { label: string; children: ReactNode; htmlFor: string }) {
  return (
    <div className="flex min-w-36 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-mono text-[11px] tracking-wide text-fg-muted">
        {label}
      </label>
      {children}
    </div>
  );
}

export const inputClass =
  'min-h-9 rounded-xl border border-border bg-surface px-3 text-sm text-fg transition-colors hover:border-border-strong';
