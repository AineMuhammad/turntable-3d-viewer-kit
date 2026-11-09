'use client';

import { ProductViewer, type ProductViewerElement } from '@turntable/react';
import { useEffect, useRef, useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, useEventLog } from './ui';

const chair = getProduct('armchair');

const MODE_LABELS = {
  'quick-look': 'AR Quick Look (iOS) — tap the AR button in the viewer.',
  'scene-viewer': 'Scene Viewer (Android) — tap the AR button in the viewer.',
} as const;

export function ArFullscreenDemo() {
  const viewer = useRef<ProductViewerElement>(null);
  const [support, setSupport] = useState<string | null>(null);
  const [log, add] = useEventLog();

  useEffect(() => {
    // The element upgrades asynchronously; wait for it before asking about AR support.
    customElements.whenDefined('product-viewer').then(() => {
      const mode = viewer.current?.arMode ?? null;
      setSupport(mode ? MODE_LABELS[mode] : 'Not available on this device. Open this page on an iPhone, iPad or Android phone.');
    });
  }, []);

  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          ref={viewer}
          src={chair.model}
          poster={chair.poster}
          alt={chair.alt}
          ar
          fullscreen
          onArStatus={({ mode, status }) => add(`ar-status: ${mode} ${status}`)}
        />
      }
      controls={
        <p className="text-sm">
          <strong className="font-semibold">AR on this device:</strong>{' '}
          <span className="text-fg-muted">{support ?? 'Checking…'}</span>
        </p>
      }
    />
  );
}
