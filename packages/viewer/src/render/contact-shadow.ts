import type { Box3} from 'three';
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';

/**
 * A soft radial "blob" under the model. Much cheaper than shadow maps and
 * reads well for product shots; strength is driven by `shadow-intensity`.
 */
export function createContactShadow(): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(0,0,0,0.65)');
    gradient.addColorStop(0.45, 'rgba(0,0,0,0.3)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }

  const material = new MeshBasicMaterial({
    map: new CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}

export function fitContactShadow(shadow: Mesh, bounds: Box3, intensity: number): void {
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const footprint = Math.max(size.x, size.z) * 1.5;
  shadow.scale.set(footprint, footprint, 1);
  shadow.position.set(center.x, bounds.min.y + size.y * 0.001, center.z);
  setShadowIntensity(shadow, intensity);
}

export function setShadowIntensity(shadow: Mesh, intensity: number): void {
  (shadow.material as MeshBasicMaterial).opacity = intensity;
  shadow.visible = intensity > 0;
}
