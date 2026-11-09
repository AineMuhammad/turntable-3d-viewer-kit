'use client';

import { ProductViewer, type HotspotInput, type ProductViewerElement, type ViewName } from '@turntable/react';
import { useRef, useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { Button, DemoFrame, useEventLog } from './ui';

const lamp = getProduct('lamp');
const HOTSPOTS = lamp.hotspots as HotspotInput[];
const VIEWS: ViewName[] = ['front', 'back', 'left', 'right', 'top'];

export function HotspotsDemo() {
  const viewer = useRef<ProductViewerElement>(null);
  const [log, add] = useEventLog();
  const [orbit, setOrbit] = useState('');

  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          ref={viewer}
          data-testid="viewer"
          src={lamp.model}
          poster={lamp.poster}
          alt={lamp.alt}
          hotspots={HOTSPOTS}
          onHotspotSelect={({ id }) => add(`hotspot-select: ${id}`)}
          onCameraChange={({ theta, phi, radius }) => setOrbit(`${theta}° ${phi}° ${radius}m`)}
        />
      }
      controls={
        <div className="space-y-3">
          <div role="group" aria-label="Camera views" className="flex flex-wrap gap-2">
            {VIEWS.map((view) => (
              <Button key={view} onClick={() => viewer.current?.showView(view)}>
                {view === 'back' ? 'Show the back' : `${view[0]!.toUpperCase()}${view.slice(1)}`}
              </Button>
            ))}
            <Button onClick={() => viewer.current?.resetCamera()}>Reset</Button>
          </div>
          <div role="group" aria-label="Hotspots" className="flex flex-wrap gap-2">
            {HOTSPOTS.map((hotspot) => (
              <Button key={hotspot.id} onClick={() => viewer.current?.focusHotspot(hotspot.id)}>
                {hotspot.label}
              </Button>
            ))}
          </div>
          <p className="font-mono text-xs text-fg-muted" data-testid="orbit">
            camera: {orbit || '—'}
          </p>
        </div>
      }
    />
  );
}
