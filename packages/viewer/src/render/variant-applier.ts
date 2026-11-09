import {
  type Color,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PropertyBinding,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import type { GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import { materialForVariant, type KhrMappingEntry, type MaterialPatch, type VariantOption } from '../core/variants';

interface KhrBinding {
  mesh: Mesh;
  original: Material | Material[];
  mappings: KhrMappingEntry[];
}

type PatchableMaterial = MeshStandardMaterial;

interface MaterialSnapshot {
  color: Color;
  roughness: number;
  metalness: number;
  emissive: Color;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
  map: Texture | null;
}

function isPatchable(material: Material): material is PatchableMaterial {
  return material instanceof MeshStandardMaterial;
}

/**
 * Switches a loaded glTF between variants. KHR_materials_variants mappings swap
 * whole materials per primitive; manual patches then tweak material properties
 * (by material name) and node visibility (by node name). Every manual change is
 * snapshotted so switching variants never accumulates edits.
 */
export class VariantApplier {
  readonly #root: Object3D;
  readonly #parser: GLTFParser;
  readonly #bindings: KhrBinding[] = [];
  readonly #snapshots = new Map<PatchableMaterial, MaterialSnapshot>();
  readonly #visibility = new Map<Object3D, boolean>();
  readonly #textures = new Map<string, Promise<Texture>>();
  readonly #textureLoader = new TextureLoader();
  #generation = 0;

  constructor(root: Object3D, parser: GLTFParser, primitives: { mesh: number; primitive: number; mappings: KhrMappingEntry[] }[]) {
    this.#root = root;
    this.#parser = parser;
    if (primitives.length === 0) return;

    root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const association = parser.associations.get(object);
      if (association?.meshes === undefined || association.primitives === undefined) return;
      const mapping = primitives.find((p) => p.mesh === association.meshes && p.primitive === association.primitives);
      if (mapping) this.#bindings.push({ mesh: object, original: object.material, mappings: mapping.mappings });
    });
  }

  /** Applies a variant; resolves once materials (and textures) are in place. */
  async apply(option: VariantOption | null): Promise<void> {
    const generation = ++this.#generation;
    const khrIndex = option?.khrIndex ?? null;

    // Resolve everything first so a slow request can't apply out of order.
    const khrMaterials = await Promise.all(
      this.#bindings.map(async (binding) => {
        const index = khrIndex === null ? null : materialForVariant(binding.mappings, khrIndex);
        return index === null ? binding.original : ((await this.#parser.getDependency('material', index)) as Material);
      }),
    );
    const textures = await this.#loadPatchTextures(option?.patch?.materials);
    if (generation !== this.#generation) return;

    this.#restoreManualChanges();
    this.#bindings.forEach((binding, i) => {
      binding.mesh.material = khrMaterials[i]!;
      this.#parser.assignFinalMaterial(binding.mesh);
    });
    if (option?.patch?.materials) this.#patchMaterials(option.patch.materials, textures);
    if (option?.patch?.visibility) this.#patchVisibility(option.patch.visibility);
  }

  async #loadPatchTextures(materials: Record<string, MaterialPatch> | undefined): Promise<Map<string, Texture>> {
    const urls = Object.values(materials ?? {}).flatMap((patch) => (patch.map ? [patch.map] : []));
    const loaded = await Promise.all(urls.map((url) => this.#texture(url).then((texture) => [url, texture] as const)));
    return new Map(loaded);
  }

  #texture(url: string): Promise<Texture> {
    let texture = this.#textures.get(url);
    if (!texture) {
      texture = this.#textureLoader.loadAsync(url).then((t) => {
        t.colorSpace = SRGBColorSpace;
        t.flipY = false; // glTF UV convention
        return t;
      });
      this.#textures.set(url, texture);
    }
    return texture;
  }

  #patchMaterials(patches: Record<string, MaterialPatch>, textures: Map<string, Texture>): void {
    this.#root.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      for (const material of [object.material as Material | Material[]].flat()) {
        const patch = patches[material.name];
        if (!patch || !isPatchable(material)) continue;
        this.#snapshot(material);
        if (patch.color !== undefined) material.color.set(patch.color);
        if (patch.roughness !== undefined) material.roughness = patch.roughness;
        if (patch.metalness !== undefined) material.metalness = patch.metalness;
        if (patch.emissive !== undefined) material.emissive.set(patch.emissive);
        if (patch.emissiveIntensity !== undefined) material.emissiveIntensity = patch.emissiveIntensity;
        if (patch.opacity !== undefined) {
          material.opacity = patch.opacity;
          material.transparent = patch.opacity < 1;
        }
        if (patch.map !== undefined) material.map = textures.get(patch.map) ?? null;
        material.needsUpdate = true;
      }
    });
  }

  #patchVisibility(visibility: Record<string, boolean>): void {
    for (const [name, visible] of Object.entries(visibility)) {
      const node =
        this.#root.getObjectByName(PropertyBinding.sanitizeNodeName(name)) ?? this.#root.getObjectByName(name);
      if (!node) continue;
      if (!this.#visibility.has(node)) this.#visibility.set(node, node.visible);
      node.visible = visible;
    }
  }

  #snapshot(material: PatchableMaterial): void {
    if (this.#snapshots.has(material)) return;
    this.#snapshots.set(material, {
      color: material.color.clone(),
      roughness: material.roughness,
      metalness: material.metalness,
      emissive: material.emissive.clone(),
      emissiveIntensity: material.emissiveIntensity,
      opacity: material.opacity,
      transparent: material.transparent,
      map: material.map,
    });
  }

  #restoreManualChanges(): void {
    for (const [material, snapshot] of this.#snapshots) {
      material.color.copy(snapshot.color);
      material.roughness = snapshot.roughness;
      material.metalness = snapshot.metalness;
      material.emissive.copy(snapshot.emissive);
      material.emissiveIntensity = snapshot.emissiveIntensity;
      material.opacity = snapshot.opacity;
      material.transparent = snapshot.transparent;
      material.map = snapshot.map;
      material.needsUpdate = true;
    }
    this.#snapshots.clear();
    for (const [node, visible] of this.#visibility) node.visible = visible;
    this.#visibility.clear();
  }

  dispose(): void {
    for (const texture of this.#textures.values()) void texture.then((t) => t.dispose(), () => undefined);
    this.#textures.clear();
  }
}
