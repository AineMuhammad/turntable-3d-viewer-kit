'use client';

import { ProductViewer, type VariantDefinition } from '@turntable/react';
import { ENVIRONMENT_PRESETS, type EnvironmentPreset } from '@turntable/viewer';
import { useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, Field, inputClass } from './ui';

const mug = getProduct('mug');

export function EnvironmentDemo() {
  const [environment, setEnvironment] = useState<EnvironmentPreset>('studio');
  const [exposure, setExposure] = useState(1);
  const [shadow, setShadow] = useState(0.5);
  const [backdrop, setBackdrop] = useState(false);

  return (
    <DemoFrame
      viewer={
        <ProductViewer
          src={mug.model}
          poster={mug.poster}
          alt={mug.alt}
          variants={mug.variants as VariantDefinition[]}
          environment={environment}
          exposure={exposure}
          shadowIntensity={shadow}
          background={backdrop ? 'environment' : 'transparent'}
        />
      }
      controls={
        <>
          <Field label="Environment" htmlFor="env">
            <select id="env" className={inputClass} value={environment} onChange={(e) => setEnvironment(e.target.value as EnvironmentPreset)}>
              {ENVIRONMENT_PRESETS.map((preset) => (
                <option key={preset}>{preset}</option>
              ))}
            </select>
          </Field>
          <Field label={`Exposure: ${exposure}`} htmlFor="exposure">
            <input id="exposure" type="range" className="accent-[var(--accent)]" min={0.3} max={2} step={0.1} value={exposure} onChange={(e) => setExposure(Number(e.target.value))} />
          </Field>
          <Field label={`Shadow: ${shadow}`} htmlFor="shadow">
            <input id="shadow" type="range" className="accent-[var(--accent)]" min={0} max={1} step={0.1} value={shadow} onChange={(e) => setShadow(Number(e.target.value))} />
          </Field>
          <label className="flex min-h-10 items-center gap-2 self-end text-sm">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={backdrop} onChange={(e) => setBackdrop(e.target.checked)} />
            Show environment
          </label>
        </>
      }
    />
  );
}
