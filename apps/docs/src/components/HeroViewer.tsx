'use client';

import { ProductViewer, type HotspotInput } from '@turntable/react';
import { useState } from 'react';
import { getProduct } from '@/lib/catalog';

const chair = getProduct('armchair');

export function HeroViewer() {
  const [variant, setVariant] = useState('Sand');

  return (
    <div className="relative">
      <div className="gradient-border stage-bg relative overflow-hidden rounded-[28px] shadow-brand">
        <ProductViewer
          src={chair.model}
          poster={chair.poster}
          alt={chair.alt}
          loading="eager"
          autoRotate
          autoRotateSpeed={14}
          fullscreen
          ar
          hotspots={chair.hotspots as HotspotInput[]}
          onVariantChange={({ label }) => setVariant(label)}
          style={{ aspectRatio: '1 / 1', maxHeight: '600px', borderRadius: 0 }}
        />
        <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1">
          <span className="font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">Hollis Lounge Chair</span>
          <span className="text-sm font-medium" aria-live="polite">
            {variant} · $1,290
          </span>
        </div>
      </div>

      {/* Floating spec chips; decorative, hidden on small screens. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden xl:block">
        <span className="float-slow glass absolute top-[18%] -left-10 rounded-2xl border border-border px-3.5 py-2.5 shadow-brand">
          <span className="block font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">Variants</span>
          <span className="text-sm font-medium">KHR_materials_variants</span>
        </span>
        <span className="float-slower glass absolute -right-8 bottom-[26%] rounded-2xl border border-border px-3.5 py-2.5 shadow-brand">
          <span className="block font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">Initial load</span>
          <span className="text-sm font-medium">~26 KB gzipped</span>
        </span>
      </div>
    </div>
  );
}
