import type { Material} from 'three';
import { Mesh, type Object3D, Texture } from 'three';
import { GLTFLoader, type GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { deriveKhrSwatches, parseKhrVariants, type KhrVariantsInfo, type Swatch } from '../core/variants';

export interface LoadedModel {
  root: Object3D;
  parser: GLTFParser;
  khr: KhrVariantsInfo;
  khrSwatches: Swatch[];
}

export interface LoadModelOptions {
  dracoDecoder: string;
  onProgress: (fraction: number) => void;
}

let draco: DRACOLoader | null = null;

function sharedDracoLoader(decoderPath: string): DRACOLoader {
  // The decoder (wasm) is only downloaded when a Draco-compressed file is decoded.
  draco ??= new DRACOLoader();
  draco.setDecoderPath(decoderPath);
  return draco;
}

export async function loadModel(url: string, { dracoDecoder, onProgress }: LoadModelOptions): Promise<LoadedModel> {
  const loader = new GLTFLoader()
    .setDRACOLoader(sharedDracoLoader(dracoDecoder))
    .setMeshoptDecoder(MeshoptDecoder);

  const gltf = await loader.loadAsync(url, (event) => {
    if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
  });
  onProgress(1);

  const json = gltf.parser.json as unknown;
  const khr = parseKhrVariants(json);
  return {
    root: gltf.scene,
    parser: gltf.parser,
    khr,
    khrSwatches: deriveKhrSwatches(json, khr),
  };
}

export function disposeObject(root: Object3D): void {
  const materials = new Set<Material>();
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of [object.material].flat()) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) value.dispose();
    }
    material.dispose();
  }
}
