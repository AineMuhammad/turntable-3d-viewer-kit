import type { Metadata } from 'next';
import Link from 'next/link';
import { CodeBlock } from '@/components/CodeBlock';
import { PageHeader, Section } from '@/components/PageHeader';
import { SITE } from '@/lib/site';

export const metadata: Metadata = { title: 'Installation' };

export default function InstallationPage() {
  return (
    <div className="prose-docs">
      <PageHeader eyebrow="Getting started" title="Installation">
        Turntable ships as a <code>&lt;product-viewer&gt;</code> web component and a React component built from the same
        source. Pick whichever fits your stack.
      </PageHeader>

      <Section title="Any website: one script tag" id="script-tag">
        <p className="mb-4 text-fg-muted">
          The element registers itself. It weighs about 20 KB gzipped; three.js and your model are fetched only when the
          viewer scrolls near the viewport.
        </p>
        <CodeBlock
          lang="html"
          code={`<script type="module" src="${SITE.cdnScript}"></script>

<product-viewer src="/models/chair.glb" alt="Lounge chair" auto-rotate ar></product-viewer>`}
        />
      </Section>

      <Section title="With a bundler" id="npm">
        <CodeBlock lang="bash" code={`npm install ${SITE.npm.viewer} three`} />
        <div className="mt-4">
          <CodeBlock
            lang="ts"
            filename="main.ts"
            code={`// Registers <product-viewer> (three.js is shared with your app).
import '${SITE.npm.viewer}/define';

// Or register under your own tag name:
// import { defineProductViewer } from '${SITE.npm.viewer}';
// defineProductViewer('acme-viewer');`}
          />
        </div>
      </Section>

      <Section title="React" id="react">
        <CodeBlock lang="bash" code={`npm install ${SITE.npm.react} three`} />
        <div className="mt-4">
          <CodeBlock
            lang="tsx"
            code={`import { ProductViewer } from '${SITE.npm.react}';

<ProductViewer src="/models/chair.glb" alt="Lounge chair" autoRotate ar />`}
          />
        </div>
      </Section>

      <Section title="Preparing models" id="models">
        <ul className="list-disc space-y-2 pl-5 text-fg-muted">
          <li>Export glTF 2.0 binary (.glb) with real-world scale in meters and +Y up; the front of the product facing +Z.</li>
          <li>Name materials clearly (“Fabric”, “Legs”): manual variants patch materials by name.</li>
          <li>
            Compress large models with <code>gltf-transform optimize</code> (Draco or Meshopt are both supported) and
            keep textures at 2K or below for mobile.
          </li>
          <li>
            For colour/material options authored in Blender or a DCC tool, export with <code>KHR_materials_variants</code>{' '}
            and swatches appear automatically.
          </li>
        </ul>
      </Section>

      <Section title="Next steps" id="next">
        <ul className="grid gap-3 sm:grid-cols-2">
          {[
            ['/examples/variants', 'Material variants', 'Swatches from KHR_materials_variants'],
            ['/examples/hotspots', 'Hotspots & camera', 'Annotate features and animate the camera'],
            ['/integrations/shopify', 'Shopify', 'A drop-in theme section'],
            ['/docs/api', 'API reference', 'Every attribute, method, event and CSS variable'],
          ].map(([href, title, body]) => (
            <li key={href}>
              <Link href={href!} className="group gradient-border block h-full rounded-brand bg-surface p-5 transition-transform hover:-translate-y-0.5">
                <span className="flex items-center justify-between font-medium">{title}<span className="text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true">→</span></span>
                <span className="mt-1 block text-sm text-fg-muted">{body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
