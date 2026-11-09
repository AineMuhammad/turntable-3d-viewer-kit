import {
  BackSide,
  Color,
  DoubleSide,
  EquirectangularReflectionMapping,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { EnvironmentPreset, ViewerOptions } from '../core/attributes';

interface Panel {
  color: number;
  intensity: number;
  position: [number, number, number];
  size: [number, number];
}

interface GradientPreset {
  sky: number;
  horizon: number;
  ground: number;
  intensity: number;
  panels: Panel[];
}

/**
 * Presets are rendered procedurally into HDR (half-float) environment maps, so
 * the kit ships no image files and every preset is license-free. "studio" uses
 * three.js' RoomEnvironment; the rest are gradient domes with soft boxes.
 */
const GRADIENT_PRESETS: Record<Exclude<EnvironmentPreset, 'studio'>, GradientPreset> = {
  soft: {
    sky: 0xffffff,
    horizon: 0xe8eaee,
    ground: 0x8a8f99,
    intensity: 1.1,
    panels: [{ color: 0xffffff, intensity: 4, position: [0, 9, 3], size: [8, 8] }],
  },
  warm: {
    sky: 0xfff1de,
    horizon: 0xf3c99a,
    ground: 0x6b4c3b,
    intensity: 1,
    panels: [
      { color: 0xffd7a8, intensity: 6, position: [6, 5, 5], size: [5, 5] },
      { color: 0xffffff, intensity: 2, position: [-7, 4, -2], size: [4, 6] },
    ],
  },
  dusk: {
    sky: 0x3b4a7a,
    horizon: 0xf08a5d,
    ground: 0x1d1b2b,
    intensity: 1,
    panels: [{ color: 0xffb27a, intensity: 8, position: [-8, 2, 4], size: [6, 3] }],
  },
  contrast: {
    sky: 0x1a1c20,
    horizon: 0x2a2d33,
    ground: 0x0b0c0e,
    intensity: 1,
    panels: [
      { color: 0xffffff, intensity: 12, position: [7, 3, 0], size: [2, 9] },
      { color: 0xffffff, intensity: 12, position: [-7, 3, 0], size: [2, 9] },
      { color: 0xffffff, intensity: 5, position: [0, 9, 0], size: [6, 6] },
    ],
  },
};

const gradientVertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const gradientFragmentShader = /* glsl */ `
  uniform vec3 sky;
  uniform vec3 horizon;
  uniform vec3 ground;
  varying vec3 vDirection;
  void main() {
    float y = vDirection.y;
    vec3 color = y > 0.0
      ? mix(horizon, sky, smoothstep(0.0, 0.6, y))
      : mix(horizon, ground, smoothstep(0.0, 0.25, -y));
    gl_FragColor = vec4(color, 1.0);
  }
`;

function buildGradientScene(preset: GradientPreset): Scene {
  const scene = new Scene();
  const scale = (hex: number) => new Color(hex).multiplyScalar(preset.intensity);
  const dome = new Mesh(
    new SphereGeometry(20, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: {
        sky: { value: scale(preset.sky) },
        horizon: { value: scale(preset.horizon) },
        ground: { value: scale(preset.ground) },
      },
      vertexShader: gradientVertexShader,
      fragmentShader: gradientFragmentShader,
    }),
  );
  scene.add(dome);

  for (const panel of preset.panels) {
    const material = new MeshBasicMaterial({ side: DoubleSide });
    material.color.setHex(panel.color).multiplyScalar(panel.intensity);
    const mesh = new Mesh(new PlaneGeometry(...panel.size), material);
    mesh.position.set(...panel.position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  }
  return scene;
}

function disposeScene(scene: Scene): void {
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      (object.material as MeshBasicMaterial).dispose();
    }
  });
}

/** Builds and caches PMREM environment maps for one renderer. */
export class EnvironmentLibrary {
  readonly #pmrem: PMREMGenerator;
  readonly #cache = new Map<string, Promise<Texture>>();

  constructor(renderer: WebGLRenderer) {
    this.#pmrem = new PMREMGenerator(renderer);
  }

  get(environment: ViewerOptions['environment']): Promise<Texture> {
    const key = typeof environment === 'string' ? environment : environment.url;
    let entry = this.#cache.get(key);
    if (!entry) {
      entry = typeof environment === 'string' ? Promise.resolve(this.#preset(environment)) : this.#hdr(environment.url);
      // A failed HDR download falls back to the default preset instead of leaving the model unlit.
      entry = entry.catch((error: unknown) => {
        console.warn(`[product-viewer] Could not load environment "${key}", using "studio".`, error);
        this.#cache.delete(key);
        return this.get('studio');
      });
      this.#cache.set(key, entry);
    }
    return entry;
  }

  #preset(name: EnvironmentPreset): Texture {
    const scene = name === 'studio' ? new RoomEnvironment() : buildGradientScene(GRADIENT_PRESETS[name]);
    const target = this.#pmrem.fromScene(scene, 0.04);
    disposeScene(scene);
    return target.texture;
  }

  async #hdr(url: string): Promise<Texture> {
    const equirect = await new HDRLoader().loadAsync(url);
    equirect.mapping = EquirectangularReflectionMapping;
    const target = this.#pmrem.fromEquirectangular(equirect);
    equirect.dispose();
    return target.texture;
  }

  dispose(): void {
    for (const entry of this.#cache.values()) void entry.then((texture) => texture.dispose());
    this.#cache.clear();
    this.#pmrem.dispose();
  }
}
