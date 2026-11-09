'use client';

import { ProductViewer, type HotspotInput, type ProductViewerElement, type VariantDefinition } from '@turntable/react';
import { useRef, useState } from 'react';
import { formatPrice, type Product } from '@/lib/catalog';

export function ProductCard({ product }: { product: Product }) {
  const [variant, setVariant] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const viewer = useRef<ProductViewerElement>(null);

  // The initial variant is chosen by the element on load, so read it from there.
  const syncVariant = () => {
    const element = viewer.current;
    const current = element?.availableVariants.find((v) => v.name === element.variant);
    setVariant(current?.label ?? null);
  };

  return (
    <article
      className="group gradient-border flex flex-col overflow-hidden rounded-brand bg-surface shadow-brand transition-transform duration-300 hover:-translate-y-1"
      aria-labelledby={`${product.slug}-name`}
    >
      <div className="stage-bg relative">
        <span className="glass absolute top-4 left-4 z-10 rounded-full border border-border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">
          {product.category}
        </span>
        <ProductViewer
          ref={viewer}
          src={product.model}
          poster={product.poster}
          alt={product.alt}
          variants={product.variants as VariantDefinition[]}
          hotspots={product.hotspots as HotspotInput[]}
          fullscreen
          ar
          style={{ borderRadius: 0, aspectRatio: '1 / 1' }}
          onLoad={() => {
            setFailed(false);
            syncVariant();
          }}
          onVariantChange={({ label }) => setVariant(label)}
          onError={({ reason }) => reason !== 'invalid-config' && setFailed(true)}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t border-border p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${product.slug}-name`} className="text-lg font-semibold tracking-tight">
            {product.name}
          </h2>
          <p className="rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">{formatPrice(product)}</p>
        </div>
        <p className="text-sm leading-relaxed text-fg-muted">{product.description}</p>
        <dl className="mt-auto grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">Size</dt>
            <dd className="mt-0.5">{product.dimensions}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] tracking-[0.14em] text-fg-muted uppercase">
              {variant ? 'Finish' : 'Details'}
            </dt>
            <dd className="mt-0.5">{variant ?? `${product.hotspots.length} hotspots`}</dd>
          </div>
        </dl>
        {failed && (
          <p role="alert" className="text-sm text-danger">
            The 3D model could not be loaded. Use the button in the viewer to retry.
          </p>
        )}
      </div>
    </article>
  );
}
