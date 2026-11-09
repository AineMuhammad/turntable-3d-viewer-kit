import type {
  HotspotInput,
  ProductViewerElement,
  ProductViewerEventMap,
  ProductViewerEventName,
  VariantDefinition,
} from '@turntable/viewer';
import { useCallback, useEffect, useMemo, useRef, type HTMLAttributes, type Ref } from 'react';
import { ATTRIBUTE_PROP_KEYS, toAttributes, type ViewerAttributeProps } from './attributes';

type Handler<K extends ProductViewerEventName> = (detail: ProductViewerEventMap[K]) => void;

export interface ProductViewerEventProps {
  onLoad?: Handler<'load'>;
  onError?: Handler<'error'>;
  onProgress?: Handler<'progress'>;
  onVariantChange?: Handler<'variant-change'>;
  onCameraChange?: Handler<'camera-change'>;
  onHotspotSelect?: Handler<'hotspot-select'>;
  onArStatus?: Handler<'ar-status'>;
}

const EVENT_PROPS: Record<keyof ProductViewerEventProps, ProductViewerEventName> = {
  onLoad: 'load',
  onError: 'error',
  onProgress: 'progress',
  onVariantChange: 'variant-change',
  onCameraChange: 'camera-change',
  onHotspotSelect: 'hotspot-select',
  onArStatus: 'ar-status',
};

/** Props of the raw <product-viewer> tag in JSX (attributes are kebab-case strings). */
export type ProductViewerTagProps = HTMLAttributes<HTMLElement> & Record<string, unknown> & { ref?: Ref<ProductViewerElement> };

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- JSX typing for the raw tag
  namespace JSX {
    interface IntrinsicElements {
      'product-viewer': ProductViewerTagProps;
    }
  }
}

type NativeProps = Omit<HTMLAttributes<HTMLElement>, keyof ProductViewerEventProps | 'children'>;

export interface ProductViewerProps extends ViewerAttributeProps, ProductViewerEventProps, NativeProps {
  /** Manual variants for models without KHR_materials_variants (or to add swatches/labels to theirs). */
  variants?: readonly VariantDefinition[];
  hotspots?: readonly HotspotInput[];
  /** The underlying <product-viewer> element, for the imperative API (showView, focusHotspot, …). */
  ref?: Ref<ProductViewerElement>;
}

/**
 * React wrapper around <product-viewer>. Renders the custom element directly
 * (SSR-safe) and registers it on the client the first time it mounts.
 */
export function ProductViewer({ ref, variants, hotspots, ...props }: ProductViewerProps) {
  const elementRef = useRef<ProductViewerElement | null>(null);
  const handlersRef = useRef<ProductViewerEventProps>({});

  const attributeProps: ViewerAttributeProps = {};
  const nativeProps: Record<string, unknown> = {};
  const handlers: ProductViewerEventProps = {};
  for (const [key, value] of Object.entries(props)) {
    if (key in EVENT_PROPS) (handlers as Record<string, unknown>)[key] = value;
    else if ((ATTRIBUTE_PROP_KEYS as string[]).includes(key)) (attributeProps as Record<string, unknown>)[key] = value;
    else nativeProps[key] = value;
  }

  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    void import('@turntable/viewer/define');
  }, []);

  // Listeners are attached once and read the latest handler, so inline callbacks don't re-subscribe.
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const entries = Object.entries(EVENT_PROPS) as [keyof ProductViewerEventProps, ProductViewerEventName][];
    const listeners = entries.map(([prop, type]) => {
      const listener = (event: Event) => {
        const handler = handlersRef.current[prop] as ((detail: unknown) => void) | undefined;
        handler?.((event as CustomEvent).detail);
      };
      element.addEventListener(type, listener);
      return () => element.removeEventListener(type, listener);
    });
    return () => listeners.forEach((remove) => remove());
  }, []);

  // Structured config goes through properties; compare by content so inline arrays don't thrash.
  const variantsKey = useMemo(() => JSON.stringify(variants ?? null), [variants]);
  const hotspotsKey = useMemo(() => JSON.stringify(hotspots ?? null), [hotspots]);
  useEffect(() => {
    if (elementRef.current) elementRef.current.variants = JSON.parse(variantsKey);
  }, [variantsKey]);
  useEffect(() => {
    if (elementRef.current) elementRef.current.hotspots = JSON.parse(hotspotsKey);
  }, [hotspotsKey]);

  const setRef = useCallback(
    (element: ProductViewerElement | null) => {
      elementRef.current = element;
      if (typeof ref === 'function') return ref(element);
      if (ref) ref.current = element;
    },
    [ref],
  );

  return <product-viewer {...nativeProps} {...toAttributes(attributeProps)} ref={setRef} />;
}
