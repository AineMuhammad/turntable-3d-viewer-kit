import { placePoint } from './gltf-builder';
import { shadeRadiusAt } from './lamp';
import { MUG_VARIANTS } from './mug';

/**
 * Demo products shown across the docs site. Hotspot positions are computed
 * from the same numbers the model builders use, so they sit on the surface.
 */
export function buildCatalog() {
  const shadeY = 0.42;
  return {
    products: [
      {
        slug: 'armchair',
        name: 'Hollis Lounge Chair',
        category: 'Living room',
        price: 1290,
        currency: 'USD',
        description:
          'A deep, low lounge chair with a feather-wrapped seat and solid hardwood legs. Four upholstery colours, each paired with an oak or walnut frame.',
        model: '/models/armchair.glb',
        poster: '/posters/armchair.webp',
        alt: 'Hollis lounge chair with upholstered seat, back and arms on four wooden legs',
        dimensions: 'W 80 × D 74 × H 86 cm',
        variants: [],
        hotspots: [
          {
            id: 'seat',
            position: [0, 0.54, 0.2],
            normal: [0, 1, 0.3],
            label: 'Feather-wrapped seat',
            description: 'High-resilience foam core wrapped in recycled down for a soft, supportive sit.',
          },
          {
            id: 'fabric',
            position: [0.345, 0.65, 0.18],
            normal: [0.2, 1, 0.2],
            label: 'Performance weave',
            description: 'Stain-resistant upholstery rated to 50,000 rubs, with removable covers.',
          },
          {
            id: 'legs',
            position: [-0.34, 0.1, 0.3],
            normal: [0, 0, 1],
            label: 'Solid hardwood legs',
            description: 'FSC-certified oak or walnut with a hard-wax oil finish.',
          },
          {
            id: 'back',
            position: placePoint([0, 0.08, -0.071], { position: [0, 0.62, -0.3], rotation: [-0.12, 0, 0] }),
            normal: [0, 0, -1],
            label: 'Tailored back panel',
            description: 'Finished on all sides, so the chair can float in the middle of a room.',
            view: 'back',
          },
        ],
      },
      {
        slug: 'mug',
        name: 'Fold Stoneware Mug',
        category: 'Kitchen',
        price: 28,
        currency: 'USD',
        description:
          'A 350 ml stoneware mug, wheel-thrown and dipped in a food-safe glaze. Unglazed foot ring for a warm, tactile base.',
        model: '/models/mug.glb',
        poster: '/posters/mug.webp',
        alt: 'Stoneware mug with a curved handle and an unglazed clay foot',
        dimensions: 'Ø 9 × H 10 cm · 350 ml',
        variants: MUG_VARIANTS,
        hotspots: [],
      },
      {
        slug: 'lamp',
        name: 'Arden Table Lamp',
        category: 'Lighting',
        price: 240,
        currency: 'USD',
        description:
          'Hand-stitched linen shade on a brushed brass stem and a solid marble base, with a touch dimmer built into the base.',
        model: '/models/lamp.glb',
        poster: '/posters/lamp.webp',
        alt: 'Table lamp with a conical linen shade, brass stem and round marble base',
        dimensions: 'Ø 32 × H 50 cm',
        variants: [],
        hotspots: [
          {
            id: 'shade',
            position: [0, shadeY, Number((shadeRadiusAt(shadeY) + 0.003).toFixed(3))],
            normal: [0, 0.33, 1],
            label: 'Hand-stitched linen shade',
            description: 'Belgian linen diffuses light into a warm, even glow.',
          },
          {
            id: 'dimmer',
            position: [0, 0.043, 0.06],
            normal: [0, 1, 0.4],
            label: 'Touch dimmer',
            description: 'Tap to cycle through three brightness levels.',
            orbit: '0deg 40deg 0.7m',
          },
          {
            id: 'base',
            position: [0.096, 0.015, 0],
            normal: [1, 0, 0],
            label: 'Solid marble base',
            description: 'Carrara marble, weighted so the lamp never tips.',
          },
          {
            id: 'cable',
            position: [0, 0.009, -0.14],
            normal: [0, 0.5, -1],
            label: 'Braided fabric cable',
            description: '2 m cable exits at the back to keep the front clean.',
            view: 'back',
          },
        ],
      },
    ],
  };
}
