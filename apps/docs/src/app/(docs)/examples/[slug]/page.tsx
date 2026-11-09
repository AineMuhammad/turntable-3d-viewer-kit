import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader, Section } from '@/components/PageHeader';
import { SnippetTabs } from '@/components/SnippetTabs';
import { DEMOS } from '@/demos';
import { EXAMPLES, getExample } from '@/lib/examples';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return EXAMPLES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const example = getExample((await params).slug);
  return example ? { title: example.title, description: example.summary } : {};
}

export default async function ExamplePage({ params }: Props) {
  const { slug } = await params;
  const example = getExample(slug);
  const Demo = DEMOS[slug];
  if (!example || !Demo) notFound();

  return (
    <>
      <PageHeader eyebrow="Example" title={example.title}>
        {example.summary}
      </PageHeader>
      <div className="max-w-4xl">
        <Demo />
      </div>
      <Section title="Code" id="code">
        <SnippetTabs snippets={example.snippets} />
      </Section>
    </>
  );
}
