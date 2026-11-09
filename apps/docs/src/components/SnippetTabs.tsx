import type { ExampleSnippets } from '@/lib/examples';
import { CodeBlock } from './CodeBlock';
import { Tabs } from './Tabs';

export function SnippetTabs({ snippets }: { snippets: ExampleSnippets }) {
  return (
    <Tabs
      label="Code"
      items={[
        { id: 'html', label: 'HTML', content: <CodeBlock code={snippets.html} lang="html" filename="index.html" /> },
        { id: 'react', label: 'React', content: <CodeBlock code={snippets.react} lang="tsx" filename="Viewer.tsx" /> },
      ]}
    />
  );
}
