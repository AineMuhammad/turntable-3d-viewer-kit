import { KHRMaterialsVariants } from '@gltf-transform/extensions';
import type { Material, Primitive } from '@gltf-transform/core';
import { CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ModelBuilder } from './gltf-builder';

/**
 * Lounge armchair with KHR_materials_variants: four upholstery colours, each
 * paired with a leg finish, so one variant switches several primitives.
 */
export const ARMCHAIR_VARIANTS = [
  { name: 'Sand', fabric: '#d9c8a9', wood: 'oak' },
  { name: 'Charcoal', fabric: '#3a3c41', wood: 'walnut' },
  { name: 'Sage', fabric: '#8ea489', wood: 'oak' },
  { name: 'Terracotta', fabric: '#b5603d', wood: 'walnut' },
] as const;

const WOODS = { oak: '#c39a6b', walnut: '#5b3c29' } as const;

export function buildArmchair(): ModelBuilder {
  const model = new ModelBuilder('Armchair');
  const fabrics = ARMCHAIR_VARIANTS.map((v) =>
    model.material({ name: `Fabric ${v.name}`, color: v.fabric, roughness: 0.92 }),
  );
  const woods = {
    oak: model.material({ name: 'Wood Oak', color: WOODS.oak, roughness: 0.55 }),
    walnut: model.material({ name: 'Wood Walnut', color: WOODS.walnut, roughness: 0.5 }),
  };
  const defaultFabric = fabrics[0]!;
  const defaultWood = woods.oak;

  const upholstery: Primitive[] = [];
  const legs: Primitive[] = [];
  const add = (list: Primitive[], ...args: Parameters<ModelBuilder['mesh']>) => {
    const node = model.mesh(...args);
    list.push(node.getMesh()!.listPrimitives()[0]!);
  };

  const box = (w: number, h: number, d: number, r = 0.035) => new RoundedBoxGeometry(w, h, d, 4, r);

  add(upholstery, 'Base', box(0.8, 0.18, 0.74), defaultFabric, { position: [0, 0.33, 0] });
  add(upholstery, 'Seat Cushion', box(0.6, 0.12, 0.58, 0.05), defaultFabric, { position: [0, 0.48, 0.05] });
  add(upholstery, 'Backrest', box(0.8, 0.52, 0.14, 0.05), defaultFabric, {
    position: [0, 0.62, -0.3],
    rotation: [-0.12, 0, 0],
  });
  add(upholstery, 'Back Cushion', box(0.58, 0.36, 0.1, 0.045), defaultFabric, {
    position: [0, 0.68, -0.2],
    rotation: [-0.14, 0, 0],
  });
  for (const side of [-1, 1]) {
    add(upholstery, side < 0 ? 'Arm Left' : 'Arm Right', box(0.11, 0.24, 0.74, 0.045), defaultFabric, {
      position: [side * 0.345, 0.53, 0],
    });
  }

  const leg = new CylinderGeometry(0.022, 0.015, 0.25, 20);
  for (const [x, z, name] of [
    [-0.33, 0.29, 'Leg Front Left'],
    [0.33, 0.29, 'Leg Front Right'],
    [-0.33, -0.29, 'Leg Back Left'],
    [0.33, -0.29, 'Leg Back Right'],
  ] as const) {
    // Splay each leg slightly outwards, mid-century style.
    add(legs, name, leg.clone(), defaultWood, {
      position: [x * 1.03, 0.12, z * 1.03],
      rotation: [z > 0 ? 0.08 : -0.08, 0, x > 0 ? -0.08 : 0.08],
    });
  }

  addVariants(model, upholstery, legs, fabrics, woods);
  return model;
}

function addVariants(
  model: ModelBuilder,
  upholstery: Primitive[],
  legs: Primitive[],
  fabrics: Material[],
  woods: Record<'oak' | 'walnut', Material>,
): void {
  const extension = model.document.createExtension(KHRMaterialsVariants);
  const variants = ARMCHAIR_VARIANTS.map((v) => extension.createVariant(v.name));

  const mappingList = (materialFor: (index: number) => Material) => {
    const list = extension.createMappingList();
    // Group variants that share a material into one mapping, as the spec intends.
    const byMaterial = new Map<Material, number[]>();
    variants.forEach((_, i) => byMaterial.set(materialFor(i), [...(byMaterial.get(materialFor(i)) ?? []), i]));
    for (const [material, indices] of byMaterial) {
      const mapping = extension.createMapping().setMaterial(material);
      for (const i of indices) mapping.addVariant(variants[i]!);
      list.addMapping(mapping);
    }
    return list;
  };

  for (const primitive of upholstery) {
    primitive.setExtension('KHR_materials_variants', mappingList((i) => fabrics[i]!));
  }
  for (const primitive of legs) {
    primitive.setExtension('KHR_materials_variants', mappingList((i) => woods[ARMCHAIR_VARIANTS[i]!.wood]));
  }
}
