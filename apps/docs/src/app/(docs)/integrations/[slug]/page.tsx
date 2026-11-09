import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CodeBlock } from '@/components/CodeBlock';
import { PageHeader } from '@/components/PageHeader';
import { getIntegration, INTEGRATIONS } from '@/lib/integrations';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return INTEGRATIONS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const integration = getIntegration((await params).slug);
  return integration ? { title: integration.title, description: integration.summary } : {};
}

export default async function IntegrationPage({ params }: Props) {
  const { slug } = await params;
  const integration = getIntegration(slug);
  if (!integration) notFound();

  return (
    <>
      <PageHeader eyebrow="Integration" title={integration.title}>
        {integration.summary}
      </PageHeader>

      {slug === 'html' && (
        <div className="mb-10 max-w-4xl">
          <p className="mb-3 text-sm text-fg-muted">
            Live: a plain HTML page (no React) loading the web component from a single script tag.
          </p>
          <iframe
            src="/playground/web-component.html"
            title="Plain HTML example page"
            className="h-[620px] w-full rounded-brand border border-border bg-surface shadow-brand"
            loading="lazy"
          />
        </div>
      )}

      <ol className="relative max-w-4xl space-y-12 border-l border-border pl-8 sm:pl-10">
        {integration.steps.map((step, index) => (
          <li key={step.title}>
            <h2 className="relative mb-2 text-xl font-semibold tracking-tight">
              <span
                className="absolute top-0 -left-[calc(2rem+14px)] grid size-7 place-items-center rounded-full border border-border bg-surface font-mono text-xs text-accent shadow-[0_0_0_4px_var(--bg)] sm:-left-[calc(2.5rem+14px)]"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              {step.title}
            </h2>
            <p className="mb-4 leading-relaxed text-fg-muted">{step.body}</p>
            {step.code && <CodeBlock code={step.code.source} lang={step.code.lang} filename={step.code.filename} />}
          </li>
        ))}
      </ol>
    </>
  );
}
