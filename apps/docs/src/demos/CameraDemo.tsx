'use client';

import { ProductViewer } from '@turntable/react';
import { useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, Field, inputClass } from './ui';

const chair = getProduct('armchair');

export function CameraDemo() {
  const [zoomMin, setZoomMin] = useState(0.8);
  const [zoomMax, setZoomMax] = useState(2);
  const [polarMax, setPolarMax] = useState(95);
  const [speed, setSpeed] = useState(30);
  const [autoRotate, setAutoRotate] = useState(true);
  const [orbit, setOrbit] = useState('—');

  const range = (id: string, label: string, value: number, set: (n: number) => void, min: number, max: number, step: number) => (
    <Field label={`${label}: ${value}`} htmlFor={id}>
      <input id={id} type="range" className="accent-[var(--accent)]" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
    </Field>
  );

  return (
    <DemoFrame
      viewer={
        <ProductViewer
          src={chair.model}
          poster={chair.poster}
          alt={chair.alt}
          zoomMin={zoomMin}
          zoomMax={zoomMax}
          polarMin="40deg"
          polarMax={`${polarMax}deg`}
          disablePan
          autoRotate={autoRotate}
          autoRotateSpeed={speed}
          autoRotateDelay={2000}
          swatches="none"
          onCameraChange={({ theta, phi, radius, source }) => setOrbit(`${theta}° ${phi}° ${radius}m · ${source}`)}
        />
      }
      controls={
        <>
          {range('zoom-min', 'zoom-min', zoomMin, setZoomMin, 0.2, 1, 0.1)}
          {range('zoom-max', 'zoom-max', zoomMax, setZoomMax, 1, 5, 0.5)}
          {range('polar-max', 'polar-max°', polarMax, setPolarMax, 60, 120, 5)}
          {range('rotate-speed', 'speed °/s', speed, setSpeed, -90, 90, 10)}
          <label className="flex min-h-10 items-center gap-2 self-end text-sm">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
            Auto-rotate
          </label>
          <p className={`${inputClass} flex w-full items-center font-mono text-xs`} aria-live="off">
            camera: {orbit}
          </p>
        </>
      }
    />
  );
}
