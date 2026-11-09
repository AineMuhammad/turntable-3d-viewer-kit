import { detectArMode, buildSceneViewerIntent, toAbsoluteUrl, type ArMode } from '../core/ar';
import { OBSERVED_ATTRIBUTES, readOptions, RELOAD_ATTRIBUTES, type ObservedAttribute, type ViewerOptions } from '../core/attributes';
import { parseHotspots, type Hotspot } from '../core/hotspots';
import { parseOrbit, type PartialOrbit } from '../core/orbit';
import { degrees, parseVec3, toDegrees, type Vec3 } from '../core/units';
import {
  buildVariantOptions,
  parseVariantConfig,
  resolveInitialVariant,
  type VariantDefinition,
  type VariantOption,
} from '../core/variants';
import { isViewName, resolveView, type ViewName } from '../core/views';
import type { ModelInfo, ViewerRuntime, FrameInfo } from '../render/runtime';
import { HotspotLayer } from '../ui/hotspot-layer';
import { ICONS } from '../ui/icons';
import { SwatchPicker } from '../ui/swatches';
import { renderShadow, type ViewerParts } from '../ui/template';
import { readInlineConfig } from './config-source';
import type {
  CameraOrbitDegrees,
  ProductViewerEventMap,
  ProductViewerEventName,
  VariantChangeSource,
  ViewerErrorReason,
  ViewerState,
} from './events';

export interface AnimateCameraOptions {
  /** "theta phi radius", e.g. "180deg 75deg auto", or a partial orbit in degrees/meters. */
  orbit?: string | Partial<CameraOrbitDegrees>;
  /** "x y z" or [x, y, z] in model units; null re-centres on the model. */
  target?: string | Vec3 | null;
  /** Milliseconds. Defaults to 900; 0 jumps immediately. */
  duration?: number;
}

export type PublicVariant = Pick<VariantOption, 'name' | 'label' | 'swatch'>;

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
  settled: boolean;
}

function deferred(): Deferred {
  const result = { settled: false } as Deferred;
  result.promise = new Promise<void>((resolve, reject) => {
    result.resolve = () => {
      result.settled = true;
      resolve();
    };
    result.reject = (error) => {
      result.settled = true;
      reject(error);
    };
  });
  result.promise.catch(() => undefined); // callers opt in via whenLoaded()
  return result;
}

const KEY_ROTATE = degrees(15);
const KEY_TILT = degrees(10);
const KEY_ZOOM = 1.25;

// Lets the module be imported during SSR without touching `HTMLElement`.
const BaseElement = (globalThis.HTMLElement ?? class {}) as typeof HTMLElement;

/**
 * <product-viewer>: a lazily initialised glTF viewer. The element itself is
 * tiny; three.js and the renderer load the first time it nears the viewport.
 */
export class ProductViewerElement extends BaseElement {
  static readonly observedAttributes = OBSERVED_ATTRIBUTES;

  #parts: ViewerParts | null = null;
  #options: ViewerOptions = readOptions(() => null);
  #state: ViewerState = 'idle';
  #runtime: ViewerRuntime | null = null;
  #loading: Promise<void> | null = null;
  #loaded = deferred();
  #intersecting = false;
  #revealed = false;
  #intersectionObserver: IntersectionObserver | null = null;
  #resizeObserver: ResizeObserver | null = null;

  #variantsProperty: unknown = undefined;
  #hotspotsProperty: unknown = undefined;
  #manualVariants: VariantDefinition[] = [];
  #hotspots: Hotspot[] = [];
  #modelInfo: ModelInfo | null = null;
  #variantOptions: VariantOption[] = [];
  #currentVariant: string | null = null;
  #nextVariantSource: VariantChangeSource = 'api';
  #lastOrbitKey = '';
  #swatches: SwatchPicker | null = null;
  #hotspotLayer: HotspotLayer | null = null;
  #usdzUrl: { variant: string | null; url: string } | null = null;

  // ---------------------------------------------------------------- lifecycle

  connectedCallback(): void {
    if (!this.#parts) {
      this.#upgradeProperties();
      this.#setUpShadow();
    }
    this.#options = this.#readOptions();
    this.#reloadConfig();
    this.#syncUi();

    this.#intersectionObserver ??= new IntersectionObserver(
      ([entry]) => {
        this.#intersecting = entry?.isIntersecting ?? false;
        this.#runtime?.setVisible(this.#intersecting);
        if (this.#intersecting) this.#maybeStart();
      },
      { rootMargin: '200px' },
    );
    this.#intersectionObserver.observe(this);

    this.#resizeObserver ??= new ResizeObserver(() => this.#resize());
    this.#resizeObserver.observe(this);
    document.addEventListener('fullscreenchange', this.#onFullscreenChange);

    this.#maybeStart();
  }

  disconnectedCallback(): void {
    this.#intersectionObserver?.disconnect();
    this.#resizeObserver?.disconnect();
    document.removeEventListener('fullscreenchange', this.#onFullscreenChange);
    // Moving the element (disconnect + reconnect in one task) must not throw away the GPU state.
    queueMicrotask(() => {
      if (!this.isConnected) this.#teardown();
    });
  }

  attributeChangedCallback(name: ObservedAttribute, oldValue: string | null, newValue: string | null): void {
    if (!this.#parts || oldValue === newValue) return;
    this.#options = this.#readOptions();

    if (RELOAD_ATTRIBUTES.has(name)) {
      this.#teardownModel();
      this.#maybeStart();
    } else if (name === 'variants' || name === 'hotspots') {
      this.#reloadConfig();
    } else if (name === 'variant') {
      if (this.#options.variant) void this.#selectVariant(this.#options.variant);
    } else if (name === 'camera-orbit' || name === 'camera-target') {
      void this.#runtime?.animateTo(this.#options.cameraOrbit, this.#options.cameraTarget ?? null);
    } else if (name === 'loading' || name === 'reveal') {
      this.#maybeStart();
    }

    this.#runtime?.setOptions(this.#options);
    this.#syncUi();
  }

  // --------------------------------------------------------------- public API

  get src(): string | null {
    return this.getAttribute('src');
  }

  set src(value: string | null) {
    this.#reflect('src', value);
  }

  /** Name of the active variant. Setting it switches variants (and reflects to the attribute). */
  get variant(): string | null {
    return this.#currentVariant ?? this.#options.variant;
  }

  set variant(value: string | null) {
    this.#reflect('variant', value);
  }

  /** Manual variant config (array or JSON string). Takes precedence over the attribute. */
  get variants(): unknown {
    return this.#variantsProperty ?? this.#manualVariants;
  }

  set variants(value: unknown) {
    this.#variantsProperty = value ?? undefined;
    this.#reloadConfig();
  }

  /** Hotspot definitions (array or JSON string). Takes precedence over the attribute. */
  get hotspots(): unknown {
    return this.#hotspotsProperty ?? this.#hotspots;
  }

  set hotspots(value: unknown) {
    this.#hotspotsProperty = value ?? undefined;
    this.#reloadConfig();
  }

  /** Variants available for the loaded model: KHR_materials_variants first, then manual ones. */
  get availableVariants(): PublicVariant[] {
    return this.#variantOptions.map(({ name, label, swatch }) => ({ name, label, swatch }));
  }

  get state(): ViewerState {
    return this.#state;
  }

  get loaded(): boolean {
    return this.#state === 'ready';
  }

  /** Resolves when the current model has loaded; rejects if it fails. */
  whenLoaded(): Promise<void> {
    return this.#loaded.promise;
  }

  /** Starts loading now, bypassing lazy loading and `reveal="interaction"`. */
  load(): Promise<void> {
    this.#revealed = true;
    this.#maybeStart(true);
    return this.whenLoaded();
  }

  async animateCamera({ orbit, target, duration }: AnimateCameraOptions = {}): Promise<boolean> {
    const runtime = await this.#ready();
    if (!runtime) return false;
    const resolvedOrbit = typeof orbit === 'string' ? parseOrbit(orbit) : orbit ? fromDegrees(orbit) : {};
    if (!resolvedOrbit) {
      console.warn(`[product-viewer] animateCamera: invalid orbit "${String(orbit)}".`);
      return false;
    }
    let resolvedTarget: Vec3 | null | undefined = target === null ? null : undefined;
    if (target !== null && target !== undefined) {
      resolvedTarget = parseVec3(target);
      if (!resolvedTarget) {
        console.warn(`[product-viewer] animateCamera: invalid target "${String(target)}".`);
        return false;
      }
    }
    return runtime.animateTo(resolvedOrbit, resolvedTarget, duration);
  }

  /** Animates to a named view: front, back, left, right, top or bottom. */
  async showView(view: ViewName, options: { duration?: number } = {}): Promise<boolean> {
    if (!isViewName(view)) {
      console.warn(`[product-viewer] showView: unknown view "${String(view)}".`);
      return false;
    }
    const runtime = await this.#ready();
    return runtime ? runtime.animateTo(resolveView(view), undefined, options.duration) : false;
  }

  /** Opens a hotspot's label and moves the camera to it. */
  async focusHotspot(id: string): Promise<boolean> {
    const runtime = await this.#ready();
    const hotspot = this.#hotspotLayer?.get(id);
    if (!runtime || !hotspot) return false;
    this.#hotspotLayer?.setOpen(id);
    return this.#moveToHotspot(runtime, hotspot);
  }

  async resetCamera(): Promise<boolean> {
    this.#hotspotLayer?.setOpen(null);
    const runtime = await this.#ready();
    return runtime ? runtime.resetCamera() : false;
  }

  getCameraOrbit(): CameraOrbitDegrees | null {
    return this.#runtime ? toOrbitDegrees(this.#runtime.getOrbit()) : null;
  }

  /** Renders the current view to an image, e.g. for cart thumbnails. */
  toDataURL(type?: string, quality?: number): string | null {
    return this.#runtime && this.loaded ? this.#runtime.snapshot(type, quality) : null;
  }

  async enterFullscreen(): Promise<void> {
    if (document.fullscreenElement !== this) await this.requestFullscreen();
  }

  async exitFullscreen(): Promise<void> {
    if (document.fullscreenElement === this) await document.exitFullscreen();
  }

  get arMode(): ArMode | null {
    return detectArMode({
      userAgent: navigator.userAgent,
      quickLookSupported: document.createElement('a').relList.supports('ar'),
    });
  }

  /** Opens AR Quick Look (iOS) or Scene Viewer (Android). */
  async activateAR(): Promise<boolean> {
    const mode = this.arMode;
    const src = this.#options.src;
    if (!mode || !src) return false;
    try {
      if (mode === 'quick-look') {
        await this.#openQuickLook();
      } else {
        location.href = buildSceneViewerIntent({
          modelUrl: toAbsoluteUrl(src, location.href),
          title: this.#options.alt,
          fallbackUrl: location.href,
        });
      }
      this.#emit('ar-status', { status: 'launched', mode });
      return true;
    } catch (error) {
      console.warn('[product-viewer] Could not start AR.', error);
      this.#emit('ar-status', { status: 'failed', mode });
      return false;
    }
  }

  // ------------------------------------------------------------------ loading

  #readOptions(): ViewerOptions {
    return readOptions((name) => this.getAttribute(name));
  }

  #maybeStart(force = false): void {
    if (!this.#parts || !this.isConnected) return;
    if (!this.#options.src) {
      this.#setState('empty');
      this.#showMessage('No 3D model', 'Add a src attribute that points to a .glb or .gltf file.', false);
      return;
    }
    if (this.#loading || this.#state === 'ready') return;

    const eager = this.#options.loading === 'eager';
    const needsInteraction = this.#options.reveal === 'interaction' && !this.#revealed;
    const canStart = force || (!needsInteraction && (eager || this.#intersecting));
    this.#parts.reveal.hidden = !needsInteraction || this.#state === 'error';
    if (this.#state !== 'error') this.#setState('idle');
    if (canStart) void this.#start();
  }

  #start(): Promise<void> {
    this.#loading ??= (async () => {
      // If src changes while a model is downloading, load the newest one next.
      let src: string | null;
      do {
        src = this.#options.src;
        if (src) await this.#loadModel(src);
      } while (src !== this.#options.src && this.#options.src);
    })().finally(() => {
      this.#loading = null;
    });
    return this.#loading;
  }

  async #loadModel(src: string): Promise<void> {
    if (this.#loaded.settled) this.#loaded = deferred();
    this.#setState('loading');
    this.#hideMessage();
    this.#setProgress(0);

    try {
      const runtime = await this.#ensureRuntime();
      const info = await runtime.load(src);
      if (src !== this.#options.src) return; // superseded; #start loads the new src
      this.#modelInfo = info;
      this.#rebuildVariants();
      runtime.setHotspots(this.#hotspots);
      this.#hotspotLayer?.render(this.#hotspots);
      await runtime.applyVariant(this.#activeOption());
      this.#setState('ready');
      this.#syncUi();
      this.#loaded.resolve();
      this.#emit('load', { src, variants: this.#variantOptions.map((v) => v.name) });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const webgl = error instanceof Error && error.name === 'WebGLUnavailableError';
      this.#fail(
        webgl ? 'webgl-unavailable' : 'load-failed',
        webgl ? "3D preview isn't available" : "Couldn't load the 3D model",
        webgl ? "Your browser or device doesn't support WebGL." : 'Check your connection and try again.',
        !webgl,
        error,
      );
    }
  }

  async #ensureRuntime(): Promise<ViewerRuntime> {
    if (this.#runtime) return this.#runtime;
    const { ViewerRuntime } = await import('../render/runtime');
    const runtime = new ViewerRuntime(this.#parts!.canvasHost, this.#options, {
      onProgress: (fraction) => this.#setProgress(fraction),
      onFrame: (frame) => this.#onFrame(frame),
    });
    this.#runtime = runtime;
    this.#resize();
    runtime.setVisible(this.#intersecting || this.#options.loading === 'eager');
    return runtime;
  }

  async #ready(): Promise<ViewerRuntime | null> {
    try {
      await this.#loaded.promise;
      return this.#runtime;
    } catch {
      return null;
    }
  }

  #fail(reason: ViewerErrorReason, title: string, detail: string, retry: boolean, error: unknown): void {
    this.#setState('error');
    this.#showMessage(title, detail, retry);
    this.#loaded.reject(error);
    this.#emit('error', { reason, message: error instanceof Error ? error.message : String(error) });
  }

  #teardownModel(): void {
    this.#modelInfo = null;
    this.#variantOptions = [];
    this.#currentVariant = null;
    this.#revokeUsdz();
    if (this.#state === 'ready' || this.#state === 'error') this.#setState('idle');
    this.#syncUi();
  }

  #teardown(): void {
    this.#teardownModel();
    this.#runtime?.dispose();
    this.#runtime = null;
    if (this.#loaded.settled) this.#loaded = deferred();
  }

  // ------------------------------------------------------------ configuration

  #reloadConfig(): void {
    const inline = readInlineConfig(this);
    const pick = (property: unknown, attribute: ObservedAttribute, fromScript: unknown) =>
      property !== undefined ? property : this.hasAttribute(attribute) ? this.getAttribute(attribute) : fromScript;

    const variants = parseVariantConfig(pick(this.#variantsProperty, 'variants', inline.variants));
    if (variants.ok) this.#manualVariants = variants.value;
    else this.#warnConfig(variants.error);

    const hotspots = parseHotspots(pick(this.#hotspotsProperty, 'hotspots', inline.hotspots));
    if (hotspots.ok) this.#hotspots = hotspots.value;
    else this.#warnConfig(hotspots.error);

    if (this.#modelInfo && this.#runtime) {
      this.#rebuildVariants();
      void this.#runtime.applyVariant(this.#activeOption());
      this.#runtime.setHotspots(this.#hotspots);
      this.#hotspotLayer?.render(this.#hotspots);
    }
  }

  #warnConfig(message: string): void {
    console.warn(`[product-viewer] Ignoring invalid ${message}`);
    this.#emit('error', { reason: 'invalid-config', message });
  }

  // ----------------------------------------------------------------- variants

  #rebuildVariants(): void {
    if (!this.#modelInfo) return;
    this.#variantOptions = buildVariantOptions(this.#modelInfo.khrNames, this.#modelInfo.khrSwatches, this.#manualVariants);
    this.#currentVariant = resolveInitialVariant(this.#variantOptions, this.#currentVariant ?? this.#options.variant);
    this.#renderSwatches();
  }

  #activeOption(): VariantOption | null {
    return this.#variantOptions.find((o) => o.name === this.#currentVariant) ?? null;
  }

  async #selectVariant(name: string): Promise<void> {
    const source = this.#nextVariantSource;
    this.#nextVariantSource = 'api';
    if (!this.#modelInfo) return; // applied on load via the attribute
    const option = this.#variantOptions.find((o) => o.name === name);
    if (!option) {
      console.warn(`[product-viewer] Unknown variant "${name}".`);
      return;
    }
    if (option.name === this.#currentVariant) return;
    this.#currentVariant = option.name;
    this.#swatches?.select(option.name);
    this.#announce(`${option.label} selected`);
    await this.#runtime?.applyVariant(option);
    this.#emit('variant-change', { name: option.name, label: option.label, source });
  }

  #renderSwatches(): void {
    this.#swatches?.render(this.#variantOptions, this.#currentVariant, {
      position: this.#options.swatches,
      shape: this.#options.swatchShape,
      showLabels: this.#options.swatchLabels,
    });
  }

  // ------------------------------------------------------------------- camera

  #moveToHotspot(runtime: ViewerRuntime, hotspot: Hotspot): Promise<boolean> {
    const camera = hotspot.camera;
    if (typeof camera === 'string') return runtime.animateTo(resolveView(camera), undefined);
    if (camera) return runtime.animateTo(camera, undefined);
    return runtime.faceHotspot(hotspot);
  }

  #onFrame({ hotspots, orbit, source }: FrameInfo): void {
    this.#hotspotLayer?.update(hotspots);
    const degreesOrbit = toOrbitDegrees(orbit);
    const key = `${degreesOrbit.theta}|${degreesOrbit.phi}|${degreesOrbit.radius}`;
    if (key === this.#lastOrbitKey) return;
    this.#lastOrbitKey = key;
    this.#emit('camera-change', { ...degreesOrbit, source });
  }

  readonly #onKeyDown = (event: KeyboardEvent): void => {
    const runtime = this.#runtime;
    if (!runtime || !this.loaded) return;
    const zoom = this.#options.zoomEnabled;
    const moves: Record<string, [number, number, number]> = {
      ArrowLeft: [-KEY_ROTATE, 0, 1],
      ArrowRight: [KEY_ROTATE, 0, 1],
      ArrowUp: [0, -KEY_TILT, 1],
      ArrowDown: [0, KEY_TILT, 1],
      ...(zoom ? { '+': [0, 0, KEY_ZOOM], '=': [0, 0, KEY_ZOOM], '-': [0, 0, 1 / KEY_ZOOM] } : {}),
    } as Record<string, [number, number, number]>;
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      runtime.nudge(...move);
    } else if (event.key === 'Home') {
      event.preventDefault();
      void this.resetCamera();
    }
  };

  #resize(): void {
    const host = this.#parts?.canvasHost;
    if (host) this.#runtime?.setSize(host.clientWidth, host.clientHeight);
  }

  // ---------------------------------------------------------------------- AR

  async #openQuickLook(): Promise<void> {
    let href: string;
    if (this.#options.iosSrc) {
      href = toAbsoluteUrl(this.#options.iosSrc, location.href);
    } else {
      const runtime = await this.#ready();
      if (!runtime) throw new Error('Model not loaded');
      if (this.#usdzUrl?.variant !== this.#currentVariant) {
        this.#revokeUsdz();
        const blob = await runtime.exportUsdz();
        this.#usdzUrl = { variant: this.#currentVariant, url: URL.createObjectURL(blob) };
      }
      href = this.#usdzUrl!.url;
    }
    // Quick Look only intercepts rel="ar" links that wrap an image.
    const anchor = document.createElement('a');
    anchor.rel = 'ar';
    anchor.href = href;
    anchor.append(document.createElement('img'));
    anchor.click();
  }

  #revokeUsdz(): void {
    if (this.#usdzUrl) URL.revokeObjectURL(this.#usdzUrl.url);
    this.#usdzUrl = null;
  }

  // ----------------------------------------------------------------------- UI

  /**
   * Frameworks may set properties before the element is defined, creating
   * instance fields that shadow our accessors. Re-apply them through the setters.
   */
  #upgradeProperties(): void {
    for (const property of ['src', 'variant', 'variants', 'hotspots'] as const) {
      if (!Object.prototype.hasOwnProperty.call(this, property)) continue;
      const value: unknown = (this as unknown as Record<string, unknown>)[property];
      delete (this as unknown as Record<string, unknown>)[property];
      (this as unknown as Record<string, unknown>)[property] = value;
    }
  }

  #setUpShadow(): void {
    const parts = renderShadow(this.attachShadow({ mode: 'open', delegatesFocus: false }));
    this.#parts = parts;
    this.#swatches = new SwatchPicker(parts.swatches, (name) => {
      this.#nextVariantSource = 'user';
      this.variant = name;
    });
    this.#hotspotLayer = new HotspotLayer(parts.hotspots, (hotspot) => {
      this.#emit('hotspot-select', { id: hotspot.id, label: hotspot.label });
      if (this.#runtime) void this.#moveToHotspot(this.#runtime, hotspot);
    });
    parts.canvasHost.addEventListener('keydown', this.#onKeyDown);
    parts.revealButton.addEventListener('click', () => void this.load().catch(() => undefined));
    parts.retryButton.addEventListener('click', () => {
      this.#teardownModel();
      this.#maybeStart(true);
    });
    parts.fullscreenButton.addEventListener('click', () => {
      const action = document.fullscreenElement === this ? this.exitFullscreen() : this.enterFullscreen();
      action.catch((error: unknown) => console.warn('[product-viewer] Fullscreen failed.', error));
    });
    parts.arButton.addEventListener('click', () => void this.activateAR());
  }

  #syncUi(): void {
    const parts = this.#parts;
    if (!parts) return;
    const options = this.#options;
    const ready = this.#state === 'ready';

    const instructions = options.zoomEnabled
      ? 'Drag or use arrow keys to rotate, scroll or press + and − to zoom.'
      : 'Drag or use arrow keys to rotate.';
    parts.canvasHost.setAttribute('aria-label', `${options.alt}. ${instructions}`);

    if (options.poster) {
      if (parts.poster.getAttribute('src') !== options.poster) parts.poster.src = options.poster;
      parts.poster.alt = options.alt;
    }
    parts.poster.hidden = !options.poster;
    parts.placeholder.hidden = Boolean(options.poster);

    parts.fullscreenButton.hidden = !(options.fullscreen && document.fullscreenEnabled);
    parts.arButton.hidden = !(options.ar && ready && this.arMode !== null);
    this.#onFullscreenChange();

    if (this.#modelInfo) this.#renderSwatches();
  }

  readonly #onFullscreenChange = (): void => {
    const button = this.#parts?.fullscreenButton;
    if (!button) return;
    const active = document.fullscreenElement === this;
    button.innerHTML = active ? ICONS.exitFullscreen : ICONS.enterFullscreen;
    button.setAttribute('aria-label', active ? 'Exit full screen' : 'Enter full screen');
    this.#resize();
  };

  #setState(state: ViewerState): void {
    this.#state = state;
    this.dataset.state = state;
    this.setAttribute('aria-busy', String(state === 'loading'));
    if (state !== 'error' && state !== 'empty') this.#hideMessage();
  }

  #setProgress(fraction: number): void {
    const progress = this.#parts?.progress;
    if (!progress) return;
    const percent = Math.round(fraction * 100);
    progress.style.setProperty('--progress', String(Math.max(fraction, 0.05)));
    progress.setAttribute('aria-valuenow', String(percent));
    this.#emit('progress', { progress: fraction });
  }

  #showMessage(title: string, detail: string, retry: boolean): void {
    const parts = this.#parts;
    if (!parts) return;
    parts.messageTitle.textContent = title;
    parts.messageDetail.textContent = detail;
    parts.retryButton.hidden = !retry;
    parts.message.hidden = false;
    parts.reveal.hidden = true;
  }

  #hideMessage(): void {
    if (this.#parts) this.#parts.message.hidden = true;
  }

  #announce(text: string): void {
    if (this.#parts) this.#parts.announcer.textContent = text;
  }

  #reflect(name: ObservedAttribute, value: string | null): void {
    if (value === null || value === undefined) this.removeAttribute(name);
    else this.setAttribute(name, value);
  }

  #emit<K extends ProductViewerEventName>(type: K, detail: ProductViewerEventMap[K]): void {
    this.dispatchEvent(new CustomEvent(type, { detail }));
  }
}

function fromDegrees(orbit: Partial<CameraOrbitDegrees>): PartialOrbit {
  return {
    ...(orbit.theta !== undefined && { theta: degrees(orbit.theta) }),
    ...(orbit.phi !== undefined && { phi: degrees(orbit.phi) }),
    ...(orbit.radius !== undefined && { radius: orbit.radius }),
  };
}

function toOrbitDegrees(orbit: { theta: number; phi: number; radius: number }): CameraOrbitDegrees {
  const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;
  return {
    theta: round(toDegrees(orbit.theta), 1),
    phi: round(toDegrees(orbit.phi), 1),
    radius: round(orbit.radius, 3),
  };
}
