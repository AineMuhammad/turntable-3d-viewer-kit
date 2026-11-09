import * as z from 'zod/mini';
import { decodeJsonInput, formatIssues, type ParseResult } from './validation';

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

const hexColor = z.string().check(z.regex(HEX_COLOR, 'must be a hex color like #1f2937'));
const unit = z.number().check(z.gte(0), z.lte(1));

const materialPatchSchema = z.object({
  color: z.optional(hexColor),
  roughness: z.optional(unit),
  metalness: z.optional(unit),
  emissive: z.optional(hexColor),
  emissiveIntensity: z.optional(z.number().check(z.gte(0), z.lte(100))),
  opacity: z.optional(unit),
  map: z.optional(z.string().check(z.minLength(1))),
});

const swatchSchema = z.union([
  hexColor,
  z.object({ image: z.string().check(z.minLength(1)) }),
]);

const variantSchema = z.object({
  name: z.string().check(z.minLength(1), z.maxLength(80)),
  label: z.optional(z.string().check(z.maxLength(80))),
  swatch: z.optional(swatchSchema),
  materials: z.optional(z.record(z.string(), materialPatchSchema)),
  visibility: z.optional(z.record(z.string(), z.boolean())),
});

const variantConfigSchema = z.array(variantSchema).check(z.maxLength(64));

export type MaterialPatch = z.infer<typeof materialPatchSchema>;
export type VariantDefinition = z.infer<typeof variantSchema>;

export type Swatch = { kind: 'color'; color: string } | { kind: 'image'; url: string } | null;

/** A selectable option shown in the swatch UI and exposed as `availableVariants`. */
export interface VariantOption {
  name: string;
  label: string;
  swatch: Swatch;
  /** Index into the glTF's KHR_materials_variants list, or null for manual-only variants. */
  khrIndex: number | null;
  /** Manual material/visibility overrides, applied on top of any KHR mapping. */
  patch: Pick<VariantDefinition, 'materials' | 'visibility'> | null;
}

/**
 * Validates a manual variant config (array or JSON string).
 * Names must be unique so `variant="Name"` is unambiguous.
 */
export function parseVariantConfig(input: unknown): ParseResult<VariantDefinition[]> {
  const decoded = decodeJsonInput(input);
  if (!decoded.ok) return { ok: false, error: `variants ${decoded.error}` };
  if (decoded.value == null) return { ok: true, value: [] };

  const result = variantConfigSchema.safeParse(decoded.value);
  if (!result.success) return { ok: false, error: `variants ${formatIssues(result.error.issues)}` };

  const seen = new Set<string>();
  for (const variant of result.data) {
    if (seen.has(variant.name)) {
      return { ok: false, error: `variants: duplicate name "${variant.name}"` };
    }
    seen.add(variant.name);
  }
  return { ok: true, value: result.data };
}

export interface KhrMappingEntry {
  material: number;
  variants: number[];
}

export interface KhrPrimitiveMapping {
  mesh: number;
  primitive: number;
  mappings: KhrMappingEntry[];
}

export interface KhrVariantsInfo {
  names: string[];
  primitives: KhrPrimitiveMapping[];
}

const khrRootSchema = z.object({
  variants: z.array(z.object({ name: z.string() })),
});

const khrPrimitiveSchema = z.object({
  mappings: z.array(
    z.object({
      material: z.number().check(z.int(), z.gte(0)),
      variants: z.array(z.number().check(z.int(), z.gte(0))),
    }),
  ),
});

type LooseGltf = {
  extensions?: Record<string, unknown>;
  meshes?: { primitives?: { extensions?: Record<string, unknown> }[] }[];
  materials?: { pbrMetallicRoughness?: { baseColorFactor?: number[]; baseColorTexture?: unknown } }[];
};

const EXTENSION = 'KHR_materials_variants';

/**
 * Reads KHR_materials_variants from a glTF JSON document. Malformed or
 * out-of-range data is dropped rather than thrown, so a slightly broken
 * asset still renders with its default materials.
 */
export function parseKhrVariants(json: unknown): KhrVariantsInfo {
  const gltf = (json ?? {}) as LooseGltf;
  const root = khrRootSchema.safeParse(gltf.extensions?.[EXTENSION]);
  if (!root.success) return { names: [], primitives: [] };

  const names = root.data.variants.map((v, i) => v.name.trim() || `Variant ${i + 1}`);
  const materialCount = gltf.materials?.length ?? 0;
  const primitives: KhrPrimitiveMapping[] = [];

  gltf.meshes?.forEach((mesh, meshIndex) => {
    mesh.primitives?.forEach((primitive, primitiveIndex) => {
      const parsed = khrPrimitiveSchema.safeParse(primitive.extensions?.[EXTENSION]);
      if (!parsed.success) return;
      const mappings = parsed.data.mappings
        .filter((m) => m.material < materialCount)
        .map((m) => ({ material: m.material, variants: m.variants.filter((v) => v < names.length) }))
        .filter((m) => m.variants.length > 0);
      if (mappings.length > 0) primitives.push({ mesh: meshIndex, primitive: primitiveIndex, mappings });
    });
  });

  return { names, primitives };
}

/** Material index a primitive should use for a variant, or null to keep its default. */
export function materialForVariant(mappings: KhrMappingEntry[], variantIndex: number): number | null {
  return mappings.find((m) => m.variants.includes(variantIndex))?.material ?? null;
}

/** Converts a linear-space glTF color factor to an sRGB hex string for swatches. */
export function linearToHex(rgb: readonly number[]): string {
  const channel = (c: number) => {
    const clamped = Math.min(Math.max(c, 0), 1);
    const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(srgb * 255).toString(16).padStart(2, '0');
  };
  return `#${channel(rgb[0] ?? 1)}${channel(rgb[1] ?? 1)}${channel(rgb[2] ?? 1)}`;
}

/**
 * Picks a swatch color for each KHR variant from the base color of the first
 * material it maps to. Textured materials give no reliable color, so they
 * yield null and the UI falls back to a text label.
 */
export function deriveKhrSwatches(json: unknown, info: KhrVariantsInfo): Swatch[] {
  const materials = ((json ?? {}) as LooseGltf).materials ?? [];
  return info.names.map((_, variantIndex) => {
    for (const primitive of info.primitives) {
      const materialIndex = materialForVariant(primitive.mappings, variantIndex);
      if (materialIndex === null) continue;
      const pbr = materials[materialIndex]?.pbrMetallicRoughness;
      if (pbr?.baseColorTexture) return null;
      return { kind: 'color', color: linearToHex(pbr?.baseColorFactor ?? [1, 1, 1]) };
    }
    return null;
  });
}

function toSwatch(swatch: VariantDefinition['swatch']): Swatch | undefined {
  if (swatch === undefined) return undefined;
  return typeof swatch === 'string' ? { kind: 'color', color: swatch } : { kind: 'image', url: swatch.image };
}

/**
 * Merges the model's KHR variants with the manual config. A manual entry whose
 * name matches a KHR variant decorates it (label, swatch, extra patches);
 * other manual entries become variants of their own, after the KHR ones.
 */
export function buildVariantOptions(
  khrNames: readonly string[],
  khrSwatches: readonly Swatch[],
  manual: readonly VariantDefinition[],
): VariantOption[] {
  const manualByName = new Map(manual.map((v) => [v.name, v]));

  const fromKhr = khrNames.map<VariantOption>((name, index) => {
    const extra = manualByName.get(name);
    return {
      name,
      label: extra?.label ?? name,
      swatch: toSwatch(extra?.swatch) ?? khrSwatches[index] ?? null,
      khrIndex: index,
      patch: extra ? patchOf(extra) : null,
    };
  });

  const khrSet = new Set(khrNames);
  const manualOnly = manual
    .filter((v) => !khrSet.has(v.name))
    .map<VariantOption>((v) => ({
      name: v.name,
      label: v.label ?? v.name,
      swatch: toSwatch(v.swatch) ?? null,
      khrIndex: null,
      patch: patchOf(v),
    }));

  return [...fromKhr, ...manualOnly];
}

function patchOf(variant: VariantDefinition): VariantOption['patch'] {
  if (!variant.materials && !variant.visibility) return null;
  return { materials: variant.materials, visibility: variant.visibility };
}

/** The variant to show initially: the requested one if it exists, else the first. */
export function resolveInitialVariant(options: readonly VariantOption[], requested: string | null): string | null {
  if (requested && options.some((o) => o.name === requested)) return requested;
  return options[0]?.name ?? null;
}
