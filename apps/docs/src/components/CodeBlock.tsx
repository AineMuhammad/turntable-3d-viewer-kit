import { codeToHtml } from 'shiki';
import { CopyButton } from './CopyButton';

export type CodeLang = 'html' | 'tsx' | 'bash' | 'liquid' | 'php' | 'json' | 'ts' | 'css';

interface CodeBlockProps {
  code: string;
  lang: CodeLang;
  filename?: string;
}

/** Highlighted at build time (server component), so no highlighter ships to the browser. */
export async function CodeBlock({ code, lang, filename }: CodeBlockProps) {
  const html = await codeToHtml(code, {
    lang,
    themes: { light: 'github-light', dark: 'github-dark-default' },
    defaultColor: 'light',
  });

  return (
    <div className="overflow-hidden rounded-brand border border-border bg-[var(--code-bg)] shadow-[0_1px_0_var(--border)]">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/50 py-1.5 pr-1.5 pl-4">
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-border-strong" />
            <span className="size-2.5 rounded-full bg-border-strong" />
            <span className="size-2.5 rounded-full bg-border-strong" />
          </span>
          <span className="ml-2 truncate font-mono text-xs text-fg-muted">{filename ?? lang}</span>
        </span>
        <CopyButton text={code} />
      </div>
      <div
        className="overflow-x-auto px-5 py-4 font-mono text-[13px] leading-6 [&_code]:font-mono [&_pre]:!bg-transparent"
        // Shiki output is generated from our own static snippets at build time.
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
