'use client';

import { ProductViewer, type ProductViewerElement } from '@turntable/react';
import { useRef, useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { Button, DemoFrame, useEventLog } from './ui';

const chair = getProduct('armchair');

export function VariantsDemo() {
  const viewer = useRef<ProductViewerElement>(null);
  const [variants, setVariants] = useState<string[]>([]);
  const [current, setCurrent] = useState('Charcoal');
  const [log, add] = useEventLog();

  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          ref={viewer}
          data-testid="viewer"
          src={chair.model}
          poster={chair.poster}
          alt={chair.alt}
          variant={current}
          swatchLabels
          onLoad={({ variants: names }) => {
            setVariants(names);
            add(`load: ${names.length} variants`);
          }}
          onVariantChange={({ name, source }) => {
            setCurrent(name);
            add(`variant-change: ${name} (${source})`);
          }}
        />
      }
      controls={
        variants.length === 0 ? (
          <p className="text-sm text-fg-muted">Loading variants…</p>
        ) : (
          <div role="group" aria-label="Upholstery (your own UI)" className="flex flex-wrap gap-2">
            {variants.map((name) => (
              <Button key={name} pressed={current === name} onClick={() => setCurrent(name)}>
                {name}
              </Button>
            ))}
          </div>
        )
      }
    />
  );
}
