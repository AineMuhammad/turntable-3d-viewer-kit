import { Document, type Material, type Node } from '@gltf-transform/core';
import type { BufferGeometry} from 'three';
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export interface Placement {
  position?: [number, number, number];
  rotation?: [number, number, number];
}

export interface MaterialSpec {
  name: string;
  /** sRGB hex, converted to the linear factor glTF expects. */
  color: string;
  roughness: number;
  metalness?: number;
  emissive?: string;
  doubleSided?: boolean;
}

/** Thin wrapper over a gltf-transform Document for building models from three.js geometry. */
export class ModelBuilder {
  readonly document = new Document();
  readonly #buffer = this.document.createBuffer();
  readonly #scene = this.document.createScene('Scene');
  readonly root: Node;

  constructor(name: string) {
    this.document.getRoot().getAsset().generator = 'turntable-kit seed script';
    this.root = this.document.createNode(name);
    this.#scene.addChild(this.root);
  }

  material(spec: MaterialSpec): Material {
    const material = this.document
      .createMaterial(spec.name)
      .setBaseColorFactor([...hexToLinear(spec.color), 1])
      .setRoughnessFactor(spec.roughness)
      .setMetallicFactor(spec.metalness ?? 0)
      .setDoubleSided(spec.doubleSided ?? false);
    if (spec.emissive) material.setEmissiveFactor(hexToLinear(spec.emissive));
    return material;
  }

  /** Adds a node with one mesh primitive built from a three.js geometry. */
  mesh(name: string, geometry: BufferGeometry, material: Material, placement: Placement = {}, parent = this.root): Node {
    const doc = this.document;
    // Rounded boxes come out non-indexed; welding shared vertices keeps the GLB small.
    const indexed = geometry.index ? geometry : mergeVertices(geometry);
    const primitive = doc.createPrimitive().setMaterial(material);

    const accessor = (attribute: 'position' | 'normal' | 'uv', type: 'VEC3' | 'VEC2') => {
      const source = indexed.getAttribute(attribute);
      if (!source) return null;
      return doc
        .createAccessor(`${name}_${attribute}`)
        .setType(type)
        .setArray(new Float32Array(source.array))
        .setBuffer(this.#buffer);
    };

    const position = accessor('position', 'VEC3');
    if (!position) throw new Error(`${name}: geometry has no positions`);
    primitive.setAttribute('POSITION', position);
    const normal = accessor('normal', 'VEC3');
    if (normal) primitive.setAttribute('NORMAL', normal);
    const uv = accessor('uv', 'VEC2');
    if (uv) primitive.setAttribute('TEXCOORD_0', uv);

    const indices = indexed.index!.array;
    primitive.setIndices(
      doc
        .createAccessor(`${name}_indices`)
        .setType('SCALAR')
        .setArray(position.getCount() > 65535 ? new Uint32Array(indices) : new Uint16Array(indices))
        .setBuffer(this.#buffer),
    );

    const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive));
    applyPlacement(node, placement);
    parent.addChild(node);
    return node;
  }
}

function applyPlacement(node: Node, { position, rotation }: Placement): void {
  if (position) node.setTranslation(position);
  if (rotation) {
    const q = new Quaternion().setFromEuler(new Euler(...rotation));
    node.setRotation([q.x, q.y, q.z, q.w]);
  }
}

export function hexToLinear(hex: string): [number, number, number] {
  const value = parseInt(hex.replace('#', ''), 16);
  const channel = (shift: number) => {
    const c = ((value >> shift) & 0xff) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return [channel(16), channel(8), channel(0)];
}

/** Applies a placement to a point so hotspot coordinates match the exported node transforms. */
export function placePoint(point: [number, number, number], placement: Placement): [number, number, number] {
  const matrix = new Matrix4().compose(
    new Vector3(...(placement.position ?? [0, 0, 0])),
    new Quaternion().setFromEuler(new Euler(...(placement.rotation ?? [0, 0, 0]))),
    new Vector3(1, 1, 1),
  );
  const v = new Vector3(...point).applyMatrix4(matrix);
  return [round(v.x), round(v.y), round(v.z)];
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}
