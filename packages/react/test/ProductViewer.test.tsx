// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductViewer } from '../src/ProductViewer';

vi.mock('@turntable/viewer/define', () => ({}));

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('<ProductViewer>', () => {
  it('renders the custom element with attributes and native props', () => {
    act(() => root.render(<ProductViewer src="/a.glb" alt="A" autoRotate cameraOrbit="0deg 70deg auto" className="hero" id="v" />));
    const element = container.querySelector('product-viewer')!;
    expect(element.getAttribute('src')).toBe('/a.glb');
    expect(element.getAttribute('auto-rotate')).toBe('');
    expect(element.getAttribute('camera-orbit')).toBe('0deg 70deg auto');
    expect(element.getAttribute('class')).toBe('hero');
    expect(element.id).toBe('v');
    expect(element.hasAttribute('autoRotate')).toBe(false);
  });

  it('passes variants and hotspots as properties', () => {
    const variants = [{ name: 'ink', swatch: '#1f2a44' }];
    const hotspots = [{ id: 'a', position: [0, 0, 0] as [number, number, number], label: 'A' }];
    act(() => root.render(<ProductViewer src="/a.glb" variants={variants} hotspots={hotspots} />));
    const element = container.querySelector('product-viewer') as unknown as { variants: unknown; hotspots: unknown };
    expect(element.variants).toEqual(variants);
    expect(element.hotspots).toEqual(hotspots);
  });

  it('calls event props with the event detail, using the latest handler', () => {
    const first = vi.fn();
    const second = vi.fn();
    act(() => root.render(<ProductViewer src="/a.glb" onVariantChange={first} />));
    act(() => root.render(<ProductViewer src="/a.glb" onVariantChange={second} />));
    const detail = { name: 'Sage', label: 'Sage', source: 'user' };
    act(() => {
      container.querySelector('product-viewer')!.dispatchEvent(new CustomEvent('variant-change', { detail }));
    });
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(detail);
  });

  it('forwards the element through ref', () => {
    const ref = { current: null as HTMLElement | null };
    act(() => root.render(<ProductViewer src="/a.glb" ref={ref as never} />));
    expect(ref.current?.tagName).toBe('PRODUCT-VIEWER');
  });
});
