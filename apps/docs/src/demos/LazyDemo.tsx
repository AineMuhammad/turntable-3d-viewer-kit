'use client';

import { ProductViewer } from '@turntable/react';
import { useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, useEventLog } from './ui';

const lamp = getProduct('lamp');

export function LazyDemo() {
  const [log, add] = useEventLog();
  const [progress, setProgress] = useState<number | null>(null);

  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          src={lamp.model}
          poster={lamp.poster}
          alt={lamp.alt}
          reveal="interaction"
          onProgress={({ progress: value }) => setProgress(value)}
          onLoad={() => add('load')}
        />
      }
      controls={
        <p className="text-sm text-fg-muted" aria-live="polite">
          {progress === null
            ? 'Nothing has downloaded yet — press “View in 3D”.'
            : `Downloaded ${Math.round(progress * 100)}% of the model.`}
        </p>
      }
    />
  );
}
