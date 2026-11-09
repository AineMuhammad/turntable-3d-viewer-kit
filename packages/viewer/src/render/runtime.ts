import { Box3, Group, Matrix3, NeutralToneMapping, Scene, type Texture, Vector3, WebGLRenderer } from 'three';
import type { ViewerOptions } from '../core/attributes';
import { isFacingCamera, type Hotspot } from '../core/hotspots';
import type { PartialOrbit } from '../core/orbit';
import type { Vec3 } from '../core/units';
import type { Swatch, VariantOption } from '../core/variants';
import { CameraRig, type CameraChangeSource, type ResolvedOrbit } from './camera-rig';
import { createContactShadow, fitContactShadow, setShadowIntensity } from './contact-shadow';
import { EnvironmentLibrary } from './environments';
import { disposeObject, loadModel, type LoadedModel } from './model-loader';
import { VariantApplier } from './variant-applier';

export interface HotspotScreenPosition {
  id: string;
  x: number;
  y: number;
  /** False when the hotspot's surface faces away from the camera. */
  facing: boolean;
}

export interface FrameInfo {
  hotspots: HotspotScreenPosition[];
  orbit: ResolvedOrbit;
  source: CameraChangeSource;
}

export interface RuntimeHooks {
  onProgress(fraction: number): void;
  onFrame(info: FrameInfo): void;
}

export interface ModelInfo {
  khrNames: string[];
  khrSwatches: Swatch[];
}

export class WebGLUnavailableError extends Error {
  constructor() {
    super('WebGL is not available in this browser.');
    this.name = 'WebGLUnavailableError';
  }
}

/**
 * Everything that needs three.js. Loaded on demand by the element, so pages
 * pay for WebGL only once a viewer is about to be seen.
 */
export class ViewerRuntime {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #stage = new Group();
  readonly #shadow = createContactShadow();
  readonly #rig: CameraRig;
  readonly #environments: EnvironmentLibrary;
  readonly #hooks: RuntimeHooks;

  #options: ViewerOptions;
  #model: LoadedModel | null = null;
  #variants: VariantApplier | null = null;
  #hotspots: Hotspot[] = [];
  #environmentKey = '';
  #dirty = true;
  #visible = false;
  #frame = 0;
  #lastTime = 0;
  #loadToken = 0;

  constructor(container: HTMLElement, options: ViewerOptions, hooks: RuntimeHooks) {
    this.#options = options;
    this.#hooks = hooks;
    try {
      this.#renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      throw new WebGLUnavailableError();
    }
    this.#renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
    this.#renderer.toneMapping = NeutralToneMapping;
    this.#renderer.setClearColor(0x000000, 0);

    const canvas = this.#renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    container.append(canvas);

    this.#environments = new EnvironmentLibrary(this.#renderer);
    this.#rig = new CameraRig(canvas, options);
    this.#rig.controls.addEventListener('change', () => this.#invalidate());

    this.#scene.add(this.#stage, this.#shadow);
    this.setOptions(options);
  }

  async load(src: string): Promise<ModelInfo> {
    const token = ++this.#loadToken;
    const model = await loadModel(src, {
      dracoDecoder: this.#options.dracoDecoder,
      onProgress: (fraction) => token === this.#loadToken && this.#hooks.onProgress(fraction),
    });
    if (token !== this.#loadToken) {
      disposeObject(model.root);
      throw new DOMException('Superseded by a newer load', 'AbortError');
    }

    this.#unloadModel();
    this.#model = model;
    this.#variants = new VariantApplier(model.root, model.parser, model.khr.primitives);
    this.#stage.add(model.root);

    const bounds = new Box3().setFromObject(model.root);
    fitContactShadow(this.#shadow, bounds, this.#options.shadowIntensity);
    this.#rig.frame(bounds);
    this.#invalidate();
    return { khrNames: model.khr.names, khrSwatches: model.khrSwatches };
  }

  async applyVariant(option: VariantOption | null): Promise<void> {
    await this.#variants?.apply(option);
    this.#invalidate();
  }

  setOptions(options: ViewerOptions): void {
    this.#options = options;
    this.#rig.applyOptions(options);
    this.#renderer.toneMappingExposure = options.exposure;
    setShadowIntensity(this.#shadow, this.#model ? options.shadowIntensity : 0);
    void this.#syncEnvironment();
    this.#invalidate();
  }

  async #syncEnvironment(): Promise<void> {
    const { environment, background } = this.#options;
    const key = `${typeof environment === 'string' ? environment : environment.url}|${background}`;
    if (key === this.#environmentKey) return;
    this.#environmentKey = key;
    const texture: Texture = await this.#environments.get(environment);
    if (key !== this.#environmentKey) return;
    this.#scene.environment = texture;
    this.#scene.background = background === 'environment' ? texture : null;
    this.#scene.backgroundBlurriness = 0.4;
    this.#invalidate();
  }

  setHotspots(hotspots: Hotspot[]): void {
    this.#hotspots = hotspots;
    this.#invalidate();
  }

  animateTo(orbit: PartialOrbit, target: Vec3 | null | undefined, duration?: number): Promise<boolean> {
    const done = this.#rig.animateTo(orbit, target, duration);
    this.#invalidate();
    return done;
  }

  /** Turns the model so a hotspot without its own camera setting faces the viewer. */
  faceHotspot(hotspot: Hotspot): Promise<boolean> {
    if (!hotspot.normal) return Promise.resolve(false);
    const normal = new Vector3(...hotspot.normal).applyMatrix3(new Matrix3().getNormalMatrix(this.#stage.matrixWorld));
    const done = this.#rig.faceDirection(normal.toArray() as Vec3);
    this.#invalidate();
    return done;
  }

  resetCamera(): Promise<boolean> {
    const done = this.#rig.reset();
    this.#invalidate();
    return done;
  }

  nudge(deltaTheta: number, deltaPhi: number, zoomFactor: number): void {
    this.#rig.nudge(deltaTheta, deltaPhi, zoomFactor);
    this.#invalidate();
  }

  getOrbit(): ResolvedOrbit {
    return this.#rig.getOrbit();
  }

  setSize(width: number, height: number): void {
    if (width === 0 || height === 0) return;
    this.#renderer.setSize(width, height, false);
    this.#rig.setAspect(width / height);
    this.#invalidate();
  }

  /** Pauses the render loop while the element is off-screen. */
  setVisible(visible: boolean): void {
    if (visible === this.#visible) return;
    this.#visible = visible;
    if (visible) {
      this.#lastTime = performance.now();
      this.#frame = requestAnimationFrame(this.#tick);
    } else {
      cancelAnimationFrame(this.#frame);
    }
  }

  /** Renders the current view and returns it as an image data URL. */
  snapshot(type = 'image/png', quality?: number): string {
    this.#render();
    return this.#renderer.domElement.toDataURL(type, quality);
  }

  /** Exports the model, with the active variant, as USDZ for AR Quick Look. */
  async exportUsdz(): Promise<Blob> {
    if (!this.#model) throw new Error('No model loaded');
    const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js');
    const data = await new USDZExporter().parseAsync(this.#model.root);
    return new Blob([data as Uint8Array<ArrayBuffer>], { type: 'model/vnd.usdz+zip' });
  }

  #invalidate(): void {
    this.#dirty = true;
  }

  readonly #tick = (now: number): void => {
    this.#frame = requestAnimationFrame(this.#tick);
    const delta = Math.min((now - this.#lastTime) / 1000, 0.1);
    this.#lastTime = now;
    const moved = this.#rig.update(delta);
    if (moved || this.#dirty) this.#render();
  };

  #render(): void {
    this.#dirty = false;
    this.#renderer.render(this.#scene, this.#rig.camera);
    this.#hooks.onFrame({
      hotspots: this.#projectHotspots(),
      orbit: this.#rig.getOrbit(),
      source: this.#rig.lastChangeSource,
    });
  }

  #projectHotspots(): HotspotScreenPosition[] {
    if (this.#hotspots.length === 0 || !this.#model) return [];
    const canvas = this.#renderer.domElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const camera = this.#rig.camera;
    const cameraPosition = camera.position.toArray() as Vec3;
    const normalMatrix = new Matrix3().getNormalMatrix(this.#stage.matrixWorld);
    const point = new Vector3();

    return this.#hotspots.map((hotspot) => {
      point.set(...hotspot.position).applyMatrix4(this.#stage.matrixWorld);
      const world = point.toArray() as Vec3;
      const normal = hotspot.normal
        ? (new Vector3(...hotspot.normal).applyMatrix3(normalMatrix).normalize().toArray() as Vec3)
        : null;
      point.project(camera);
      return {
        id: hotspot.id,
        x: ((point.x + 1) / 2) * width,
        y: ((1 - point.y) / 2) * height,
        facing: point.z < 1 && isFacingCamera(world, normal, cameraPosition),
      };
    });
  }

  #unloadModel(): void {
    if (!this.#model) return;
    this.#stage.remove(this.#model.root);
    disposeObject(this.#model.root);
    this.#variants?.dispose();
    this.#model = null;
    this.#variants = null;
  }

  dispose(): void {
    this.setVisible(false);
    this.#loadToken++;
    this.#unloadModel();
    this.#rig.dispose();
    this.#environments.dispose();
    this.#shadow.geometry.dispose();
    this.#shadow.material.map?.dispose();
    this.#shadow.material.dispose();
    this.#renderer.dispose();
    this.#renderer.domElement.remove();
  }
}
