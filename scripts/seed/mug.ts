import { LatheGeometry, TorusGeometry, Vector2 } from 'three';
import { ModelBuilder } from './gltf-builder';

/**
 * Stoneware mug without KHR_materials_variants: colours come from the manual
 * variant config, which patches the material named "Glaze".
 */
export function buildMug(): ModelBuilder {
  const model = new ModelBuilder('Mug');
  const glaze = model.material({ name: 'Glaze', color: '#f1ede6', roughness: 0.28 });
  const clay = model.material({ name: 'Clay', color: '#b89a7c', roughness: 0.95 });

  // Closed profile (outside up, over the rim, inside down) so the wall has thickness.
  const wall = [
    [0.036, 0.008],
    [0.042, 0.02],
    [0.045, 0.06],
    [0.046, 0.1],
    [0.0445, 0.103],
    [0.041, 0.1],
    [0.04, 0.06],
    [0.037, 0.02],
    [0.0, 0.014],
  ].map(([x, y]) => new Vector2(x, y));
  model.mesh('Body', new LatheGeometry(wall, 64), glaze);

  const foot = [
    [0.0, 0.0],
    [0.034, 0.0],
    [0.037, 0.004],
    [0.036, 0.008],
    [0.0, 0.008],
  ].map(([x, y]) => new Vector2(x, y));
  model.mesh('Foot', new LatheGeometry(foot, 64), clay);

  model.mesh('Handle', new TorusGeometry(0.028, 0.0075, 16, 40, Math.PI), glaze, {
    position: [0.044, 0.056, 0],
    rotation: [0, 0, -Math.PI / 2],
  });
  return model;
}

export const MUG_VARIANTS = [
  { name: 'cloud', label: 'Cloud', swatch: '#f1ede6', materials: { Glaze: { color: '#f1ede6', roughness: 0.28 } } },
  { name: 'ink', label: 'Ink', swatch: '#1f2a44', materials: { Glaze: { color: '#1f2a44', roughness: 0.18 } } },
  { name: 'moss', label: 'Moss', swatch: '#5d7a50', materials: { Glaze: { color: '#5d7a50', roughness: 0.35 } } },
  { name: 'blush', label: 'Blush', swatch: '#e5b4a3', materials: { Glaze: { color: '#e5b4a3', roughness: 0.3 } } },
  {
    name: 'matte-black',
    label: 'Matte black',
    swatch: '#26262a',
    materials: { Glaze: { color: '#26262a', roughness: 0.85 }, Clay: { color: '#6f5a48' } },
  },
];
