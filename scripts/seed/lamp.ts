import { BoxGeometry, CylinderGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { ModelBuilder } from './gltf-builder';

// Shade cone: radius 0.16 at the bottom (y 0.32) narrowing to 0.1 at the top (y 0.5).
const SHADE = { bottom: { r: 0.16, y: 0.32 }, top: { r: 0.1, y: 0.5 } };

export function shadeRadiusAt(y: number): number {
  const t = (y - SHADE.bottom.y) / (SHADE.top.y - SHADE.bottom.y);
  return SHADE.bottom.r + (SHADE.top.r - SHADE.bottom.r) * t;
}

/** Table lamp used for the hotspot and camera-animation examples. */
export function buildLamp(): ModelBuilder {
  const model = new ModelBuilder('Table Lamp');
  const marble = model.material({ name: 'Marble', color: '#ece9e4', roughness: 0.25 });
  const brass = model.material({ name: 'Brass', color: '#c8a15a', roughness: 0.32, metalness: 1 });
  const linen = model.material({ name: 'Linen', color: '#efe6d6', roughness: 0.95, doubleSided: true });
  const bulb = model.material({ name: 'Bulb', color: '#fff6e0', roughness: 0.2, emissive: '#ffe2a8' });
  const cable = model.material({ name: 'Cable', color: '#2b2b2e', roughness: 0.8 });

  model.mesh('Base', new CylinderGeometry(0.09, 0.1, 0.03, 64), marble, { position: [0, 0.015, 0] });
  model.mesh('Dimmer', new CylinderGeometry(0.012, 0.012, 0.012, 32), brass, { position: [0, 0.036, 0.06] });
  model.mesh('Stem', new CylinderGeometry(0.007, 0.007, 0.36, 24), brass, { position: [0, 0.21, 0] });
  model.mesh('Bulb', new SphereGeometry(0.028, 32, 16), bulb, { position: [0, 0.37, 0] });

  const shadeProfile = [new Vector2(SHADE.bottom.r, SHADE.bottom.y), new Vector2(SHADE.top.r, SHADE.top.y)];
  model.mesh('Shade', new LatheGeometry(shadeProfile, 96), linen);

  model.mesh('Cable', new BoxGeometry(0.01, 0.008, 0.06), cable, { position: [0, 0.004, -0.12] });
  return model;
}
