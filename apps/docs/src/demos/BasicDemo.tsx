'use client';

import { ProductViewer } from '@turntable/react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, useEventLog } from './ui';

const chair = getProduct('armchair');

export function BasicDemo() {
  const [log, add] = useEventLog();
  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          src={chair.model}
          poster={chair.poster}
          alt={chair.alt}
          cameraOrbit="30deg 75deg auto"
          autoRotate
          onLoad={() => add('load')}
          onError={({ message }) => add(`error: ${message}`)}
        />
      }
    />
  );
}
