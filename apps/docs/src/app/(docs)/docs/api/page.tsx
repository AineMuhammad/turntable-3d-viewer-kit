import type { Metadata } from 'next';
import { CodeBlock } from '@/components/CodeBlock';
import { PageHeader, Section } from '@/components/PageHeader';
import { ATTRIBUTES, CSS_PROPERTIES, EVENTS, HOTSPOT_SCHEMA, MEMBERS, PARTS, VARIANT_SCHEMA, type ApiRow } from '@/lib/api-reference';

export const metadata: Metadata = { title: 'API reference' };

function ApiTable({ rows, caption, showDefault = true }: { rows: ApiRow[]; caption: string; showDefault?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-brand border border-border bg-surface">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-border bg-bg-subtle font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">
          <tr>
            <th scope="col" className="px-3 py-2 font-semibold">Name</th>
            <th scope="col" className="px-3 py-2 font-semibold">Type</th>
            {showDefault && <th scope="col" className="px-3 py-2 font-semibold">Default</th>}
            <th scope="col" className="px-3 py-2 font-semibold">Description</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-t border-border align-top transition-colors first:border-t-0 hover:bg-bg-subtle/60">
              <th scope="row" className="px-3 py-2.5 font-mono text-xs font-medium whitespace-nowrap text-accent">{row.name}</th>
              <td className="px-3 py-2 font-mono text-xs text-fg-muted">{row.type}</td>
              {showDefault && <td className="px-3 py-2 font-mono text-xs text-fg-muted">{row.default ?? '—'}</td>}
              <td className="px-3 py-2">{row.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ApiPage() {
  return (
    <>
      <PageHeader eyebrow="Reference" title="API reference">
        Attributes use kebab-case in HTML and camelCase props in React (<code>auto-rotate</code> →{' '}
        <code>autoRotate</code>). Methods and properties are on the element; in React, reach them through a ref.
      </PageHeader>
      <Section title="Attributes" id="attributes">
        <ApiTable rows={ATTRIBUTES} caption="Attributes" />
      </Section>
      <Section title="Properties & methods" id="methods">
        <ApiTable rows={MEMBERS} caption="Properties and methods" showDefault={false} />
      </Section>
      <Section title="Events" id="events">
        <p className="mb-4 text-fg-muted">
          CustomEvents with the payload in <code>event.detail</code>. React props: <code>onLoad</code>,{' '}
          <code>onError</code>, <code>onProgress</code>, <code>onVariantChange</code>, <code>onCameraChange</code>,{' '}
          <code>onHotspotSelect</code>, <code>onArStatus</code> (they receive the detail directly).
        </p>
        <ApiTable rows={EVENTS} caption="Events" showDefault={false} />
      </Section>
      <Section title="Variant config" id="variants">
        <CodeBlock lang="ts" code={VARIANT_SCHEMA} />
      </Section>
      <Section title="Hotspots" id="hotspots">
        <CodeBlock lang="ts" code={HOTSPOT_SCHEMA} />
      </Section>
      <Section title="Styling" id="styling">
        <p className="mb-4 text-fg-muted">
          Set these custom properties on the element or any ancestor. For deeper changes, target shadow parts with{' '}
          <code>product-viewer::part(swatch)</code>. Parts: <code>{PARTS}</code>.
        </p>
        <ApiTable rows={CSS_PROPERTIES} caption="CSS custom properties" />
      </Section>
    </>
  );
}
