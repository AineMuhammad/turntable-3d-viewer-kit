// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';

class StubObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(async () => {
  // jsdom has no layout observers; lazy loading never triggers without them, which is what we want here.
  vi.stubGlobal('IntersectionObserver', StubObserver);
  vi.stubGlobal('ResizeObserver', StubObserver);
  await import('../src/define');
});

function mount(html: string) {
  document.body.innerHTML = html;
  return document.querySelector('product-viewer')!;
}

describe('<product-viewer> attribute handling', () => {
  it('registers once and renders its shadow DOM', async () => {
    const { defineProductViewer } = await import('../src/register');
    defineProductViewer(); // second call is a no-op
    const viewer = mount('<product-viewer src="/chair.glb" alt="Chair"></product-viewer>');
    expect(viewer.shadowRoot?.querySelector('[part="canvas"]')).not.toBeNull();
    expect(viewer.shadowRoot?.querySelector('[part="canvas"]')?.getAttribute('aria-label')).toMatch(/^Chair\. Drag/);
  });

  it('shows the empty state without a src', () => {
    const viewer = mount('<product-viewer></product-viewer>');
    expect(viewer.state).toBe('empty');
    expect(viewer.dataset.state).toBe('empty');
    expect(viewer.shadowRoot?.querySelector('.message .title')?.textContent).toBe('No 3D model');
  });

  it('waits for visibility before loading (lazy by default)', () => {
    const viewer = mount('<product-viewer src="/chair.glb"></product-viewer>');
    expect(viewer.state).toBe('idle');
  });

  it('shows a "View in 3D" button for reveal="interaction"', () => {
    const viewer = mount('<product-viewer src="/chair.glb" reveal="interaction"></product-viewer>');
    const reveal = viewer.shadowRoot?.querySelector<HTMLElement>('.reveal');
    expect(reveal?.hidden).toBe(false);
  });

  it('shows the poster and hides the placeholder when a poster is set', () => {
    const viewer = mount('<product-viewer src="/a.glb" poster="/a.webp" alt="A"></product-viewer>');
    const poster = viewer.shadowRoot!.querySelector<HTMLImageElement>('.poster')!;
    expect(poster.hidden).toBe(false);
    expect(poster.getAttribute('src')).toBe('/a.webp');
    expect(poster.alt).toBe('A');
    expect(viewer.shadowRoot!.querySelector<HTMLElement>('.placeholder')!.hidden).toBe(true);
  });

  it('reflects the variant property to the attribute', () => {
    const viewer = mount('<product-viewer src="/a.glb"></product-viewer>');
    viewer.variant = 'Charcoal';
    expect(viewer.getAttribute('variant')).toBe('Charcoal');
    expect(viewer.variant).toBe('Charcoal');
    viewer.variant = null;
    expect(viewer.hasAttribute('variant')).toBe(false);
  });

  it('reads variants and hotspots from inline JSON', () => {
    const viewer = mount(`<product-viewer src="/a.glb">
      <script type="application/json">{"variants":[{"name":"ink"}],"hotspots":[{"id":"a","position":[0,0,0],"label":"A"}]}</script>
    </product-viewer>`);
    expect(viewer.variants).toEqual([{ name: 'ink' }]);
    expect(viewer.hotspots).toHaveLength(1);
  });

  it('prefers properties over attributes', () => {
    const viewer = mount(`<product-viewer src="/a.glb" variants='[{"name":"from-attribute"}]'></product-viewer>`);
    expect(viewer.variants).toEqual([{ name: 'from-attribute' }]);
    viewer.variants = [{ name: 'from-property' }];
    expect(viewer.variants).toEqual([{ name: 'from-property' }]);
  });

  it('emits invalid-config and keeps the last good config when JSON is invalid', () => {
    const viewer = mount(`<product-viewer src="/a.glb" variants='[{"name":"ok"}]'></product-viewer>`);
    const errors: string[] = [];
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    viewer.addEventListener('error', (event) => errors.push((event as unknown as CustomEvent).detail.reason));
    viewer.setAttribute('variants', '[{"name":');
    expect(errors).toEqual(['invalid-config']);
    expect(viewer.variants).toEqual([{ name: 'ok' }]);
  });

  it('applies properties set before the element was upgraded', async () => {
    const element = document.createElement('lazy-viewer') as HTMLElement & { hotspots?: unknown };
    element.setAttribute('src', '/a.glb');
    element.hotspots = [{ id: 'early', position: [0, 0, 0], label: 'Early' }];
    document.body.replaceChildren(element);
    const { defineProductViewer } = await import('../src/register');
    defineProductViewer('lazy-viewer');
    expect(Object.prototype.hasOwnProperty.call(element, 'hotspots')).toBe(false);
    expect(element.hotspots).toEqual([{ id: 'early', position: [0, 0, 0], label: 'Early' }]);
  });

  it('shows the fullscreen button only when requested and supported', () => {
    Object.defineProperty(document, 'fullscreenEnabled', { value: true, configurable: true });
    const viewer = mount('<product-viewer src="/a.glb" fullscreen></product-viewer>');
    const button = viewer.shadowRoot!.querySelector<HTMLButtonElement>('[part~="fullscreen-button"]')!;
    expect(button.hidden).toBe(false);
    viewer.removeAttribute('fullscreen');
    expect(button.hidden).toBe(true);
  });
});
