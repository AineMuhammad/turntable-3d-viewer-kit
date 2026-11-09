'use client';

import { ProductViewer, type VariantDefinition } from '@turntable/react';
import { SWATCH_POSITIONS, SWATCH_SHAPES, type SwatchPosition, type SwatchShape } from '@turntable/viewer';
import { useState } from 'react';
import { getProduct } from '@/lib/catalog';
import { DemoFrame, Field, inputClass, useEventLog } from './ui';

const mug = getProduct('mug');
const VARIANTS = mug.variants as VariantDefinition[];

export function ManualVariantsDemo() {
  const [position, setPosition] = useState<SwatchPosition>('bottom');
  const [shape, setShape] = useState<SwatchShape>('circle');
  const [labels, setLabels] = useState(true);
  const [log, add] = useEventLog();

  return (
    <DemoFrame
      log={log}
      viewer={
        <ProductViewer
          src={mug.model}
          poster={mug.poster}
          alt={mug.alt}
          variants={VARIANTS}
          swatches={position}
          swatchShape={shape}
          swatchLabels={labels}
          onVariantChange={({ label, source }) => add(`variant-change: ${label} (${source})`)}
        />
      }
      controls={
        <>
          <Field label="Position" htmlFor="swatch-position">
            <select
              id="swatch-position"
              className={inputClass}
              value={position}
              onChange={(e) => setPosition(e.target.value as SwatchPosition)}
            >
              {SWATCH_POSITIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Shape" htmlFor="swatch-shape">
            <select id="swatch-shape" className={inputClass} value={shape} onChange={(e) => setShape(e.target.value as SwatchShape)}>
              {SWATCH_SHAPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <label className="flex min-h-10 items-center gap-2 self-end text-sm">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={labels} onChange={(e) => setLabels(e.target.checked)} />
            Show labels
          </label>
        </>
      }
    />
  );
}
