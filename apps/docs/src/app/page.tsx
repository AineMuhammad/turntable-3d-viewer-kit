import Link from 'next/link';
import type { ReactNode } from 'react';
import { CodeBlock } from '@/components/CodeBlock';
import { CopyButton } from '@/components/CopyButton';
import { HeroViewer } from '@/components/HeroViewer';
import { Eyebrow } from '@/components/PageHeader';
import { Tabs } from '@/components/Tabs';
import { EXAMPLES } from '@/lib/examples';
import { INTEGRATIONS } from '@/lib/integrations';
import { SITE } from '@/lib/site';

const INSTALL = `npm i ${SITE.npm.viewer} three`;

const STATS = [
  ['~26 KB', 'gzipped, before three.js'],
  ['0 ms', 'cost until scrolled into view'],
  ['5', 'HDR lighting presets'],
  ['1 tag', 'for any website'],
];

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);

const FEATURES: { title: string; body: string; icon: ReactNode; wide?: boolean }[] = [
  {
    title: 'Material variants',
    body: 'KHR_materials_variants out of the box, with swatches coloured from each variant. Models without it get a JSON config that patches materials and toggles parts.',
    icon: icon(<><circle cx="8" cy="9" r="4" /><circle cx="16" cy="9" r="4" /><circle cx="12" cy="16" r="4" /></>),
    wide: true,
  },
  {
    title: 'Hotspots',
    body: 'Annotate features; the camera glides to each one.',
    icon: icon(<><circle cx="12" cy="12" r="3" /><circle cx="12" cy="12" r="8" opacity="0.5" /></>),
  },
  {
    title: 'Camera API',
    body: 'showView("back"), animateCamera(), focusHotspot() — promise-based.',
    icon: icon(<><path d="M3 8a2 2 0 0 1 2-2h3l2-2h4l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="12.5" r="3.5" /></>),
  },
  {
    title: 'AR & fullscreen',
    body: 'Quick Look on iOS, Scene Viewer on Android, USDZ generated on the fly.',
    icon: icon(<><path d="M3 8V5a2 2 0 0 1 2-2h3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3" /><path d="m12 7-4.5 2.5v5L12 17l4.5-2.5v-5z" /></>),
  },
  {
    title: 'Lazy by design',
    body: 'three.js and the model load only when a viewer nears the viewport. Off-screen viewers stop rendering.',
    icon: icon(<path d="M13 2 4 14h7l-1 8 9-12h-7z" />),
  },
  {
    title: 'Studio lighting',
    body: 'Five GPU-generated HDR presets, your own .hdr, exposure and soft contact shadows.',
    icon: icon(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>),
  },
  {
    title: 'Accessible & themeable',
    body: 'Keyboard orbit, radio-group swatches, screen reader labels, reduced motion, and every pixel driven by --pv-* CSS variables.',
    icon: icon(<><circle cx="12" cy="4.5" r="1.5" /><path d="M5 8h14M12 8v6m0 0-3 7m3-7 3 7" /></>),
    wide: true,
  },
];

const SNIPPETS = [
  { id: 'html', label: 'HTML', lang: 'html' as const, code: EXAMPLES[0]!.snippets.html },
  { id: 'react', label: 'React', lang: 'tsx' as const, code: EXAMPLES[0]!.snippets.react },
  {
    id: 'shopify',
    label: 'Shopify',
    lang: 'liquid' as const,
    code: INTEGRATIONS.find((i) => i.slug === 'shopify')!.steps[0]!.code!.source.split('\n').slice(0, 26).join('\n') + '\n  …',
  },
  {
    id: 'wordpress',
    label: 'WordPress',
    lang: 'html' as const,
    code: INTEGRATIONS.find((i) => i.slug === 'wordpress')!.steps[1]!.code!.source,
  },
];

export default function HomePage() {
  return (
    <main id="content">
      <section className="relative">
        <div className="grid-bg pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-24">
          <div className="min-w-0">
            <Eyebrow>Web component · React · Shopify · WordPress</Eyebrow>
            <h1 className="text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-[4.2rem]">
              Products you can <span className="text-gradient">hold</span> on any screen.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted">
              A drop-in 3D viewer with material variants, hotspots, cinematic camera moves and AR — one tag on any
              site, or a typed React component.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/docs" className="btn-primary inline-flex min-h-12 items-center rounded-full px-6 font-medium">
                Get started
                <svg viewBox="0 0 24 24" width="16" height="16" className="ml-2" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M5 12h14m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
              <Link
                href="/showcase"
                className="glass inline-flex min-h-12 items-center rounded-full border border-border px-6 font-medium transition-colors hover:border-border-strong"
              >
                See it on product pages
              </Link>
            </div>
            <div className="mt-8 inline-flex max-w-full items-center gap-3 rounded-full border border-border bg-surface/70 py-1.5 pr-1.5 pl-4 font-mono text-sm">
              <span className="text-accent" aria-hidden="true">$</span>
              <code className="!m-0 truncate !border-0 !bg-transparent !p-0">{INSTALL}</code>
              <CopyButton text={INSTALL} />
            </div>
          </div>
          <div className="min-w-0">
            <HeroViewer />
          </div>
        </div>
      </section>

      <section aria-label="Key numbers" className="border-y border-border bg-surface/40">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 px-4 sm:px-6 md:grid-cols-4">
          {STATS.map(([value, label], index) => (
            <div key={label} className={`py-8 ${index % 2 ? 'pl-6' : ''} ${index > 0 ? 'md:border-l md:border-border md:pl-8' : ''}`}>
              <dt className="sr-only">{label}</dt>
              <dd className="text-3xl font-semibold tracking-tight">{value}</dd>
              <dd className="mt-1 text-sm text-fg-muted">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6" aria-labelledby="features">
        <div className="max-w-2xl">
          <Eyebrow>Features</Eyebrow>
          <h2 id="features" className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Everything a product page needs. Nothing it doesn&apos;t.
          </h2>
        </div>
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <li
              key={feature.title}
              className={`group gradient-border rounded-brand bg-surface p-6 transition-transform duration-300 hover:-translate-y-0.5 ${
                feature.wide ? 'md:col-span-2' : ''
              }`}
            >
              <span className="mb-5 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-accent/20">
                {feature.icon}
              </span>
              <h3 className="font-semibold tracking-tight">{feature.title}</h3>
              <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-fg-muted">{feature.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-border" aria-labelledby="everywhere">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Eyebrow>Integrations</Eyebrow>
            <h2 id="everywhere" className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              One tag. Every platform.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-fg-muted">
              The same component ships as a script tag, an npm package and a React component — with ready-made
              snippets for Shopify themes and WordPress.
            </p>
            <ul className="mt-8 grid gap-2 sm:grid-cols-2">
              {INTEGRATIONS.map((integration) => (
                <li key={integration.slug}>
                  <Link
                    href={`/integrations/${integration.slug}`}
                    className="group flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium transition-colors hover:border-accent"
                  >
                    {integration.title}
                    <span className="text-fg-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <Tabs
              label="Example code"
              items={SNIPPETS.map((snippet) => ({
                id: snippet.id,
                label: snippet.label,
                content: <CodeBlock code={snippet.code} lang={snippet.lang} />,
              }))}
            />
          </div>
        </div>
      </section>

      <section className="px-4 pb-24 sm:px-6">
        <div className="gradient-border relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-surface px-6 py-16 text-center sm:px-12">
          <div className="aurora pointer-events-none absolute inset-0 -z-10 opacity-80" aria-hidden="true" />
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
            Ship your first 3D product page today.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-fg-muted">Copy a snippet, drop in your .glb and you&apos;re live.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/docs" className="btn-primary inline-flex min-h-12 items-center rounded-full px-6 font-medium">
              Read the docs
            </Link>
            <Link
              href="/examples/basic"
              className="inline-flex min-h-12 items-center rounded-full border border-border bg-surface px-6 font-medium hover:border-border-strong"
            >
              Browse examples
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
