import { type Box3, MathUtils, PerspectiveCamera, Sphere, Spherical, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { ViewerOptions } from '../core/attributes';
import { clampPhi, easeInOutCubic, lerpAngle, type Orbit, type PartialOrbit } from '../core/orbit';
import type { Vec3 } from '../core/units';

export type CameraChangeSource = 'user' | 'api' | 'auto-rotate';

export interface ResolvedOrbit {
  theta: number;
  phi: number;
  radius: number;
}

interface Tween {
  from: { spherical: Spherical; target: Vector3 };
  to: { spherical: Spherical; target: Vector3 };
  elapsed: number;
  duration: number;
  resolve: (completed: boolean) => void;
}

const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Perspective camera + OrbitControls with framing, zoom/polar limits,
 * idle auto-rotate and promise-based camera animations.
 */
export class CameraRig {
  readonly camera = new PerspectiveCamera(30, 1, 0.01, 1000);
  readonly controls: OrbitControls;

  #options: ViewerOptions;
  #framedRadius = 1;
  #boundingRadius = 1;
  #modelCenter = new Vector3();
  #tween: Tween | null = null;
  #interacting = false;
  #lastInteraction = -Infinity;
  #clock = 0;
  #lastSource: CameraChangeSource = 'api';

  constructor(domElement: HTMLElement, options: ViewerOptions) {
    this.#options = options;
    this.controls = new OrbitControls(this.camera, domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener('start', () => {
      this.#interacting = true;
      this.#lastSource = 'user';
      this.#cancelTween();
    });
    this.controls.addEventListener('end', () => {
      this.#interacting = false;
      this.#lastInteraction = this.#clock;
    });
    this.applyOptions(options);
  }

  get lastChangeSource(): CameraChangeSource {
    return this.#lastSource;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.#updateFraming();
  }

  /** Fits the camera to a model's bounds and jumps to the configured orbit. */
  frame(bounds: Box3): void {
    const sphere = bounds.getBoundingSphere(new Sphere());
    this.#modelCenter.copy(sphere.center);
    this.#boundingRadius = Math.max(sphere.radius, 1e-3);
    this.#updateFraming();
    this.jumpTo(this.#options.cameraOrbit, this.#options.cameraTarget);
  }

  #updateFraming(): void {
    const vertical = MathUtils.degToRad(this.camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * this.camera.aspect);
    this.#framedRadius = this.#boundingRadius / Math.sin(Math.min(vertical, horizontal) / 2);
    this.camera.near = this.#framedRadius / 100;
    this.camera.far = this.#framedRadius * 100;
    this.camera.updateProjectionMatrix();
    this.#applyLimits();
  }

  applyOptions(options: ViewerOptions): void {
    this.#options = options;
    this.camera.fov = options.fieldOfView;
    this.controls.enableZoom = options.zoomEnabled;
    this.controls.enablePan = options.panEnabled;
    this.controls.autoRotateSpeed = -options.autoRotateSpeed / 6; // OrbitControls: 1 unit = 6deg/s
    this.#updateFraming();
  }

  #applyLimits(): void {
    this.controls.minDistance = this.#framedRadius / this.#options.zoomMax;
    this.controls.maxDistance = this.#framedRadius / this.#options.zoomMin;
    this.controls.minPolarAngle = this.#options.polarMin;
    this.controls.maxPolarAngle = this.#options.polarMax;
  }

  get defaultTarget(): Vector3 {
    return this.#modelCenter.clone();
  }

  #goal(orbit: PartialOrbit, target: Vec3 | null | undefined): { spherical: Spherical; target: Vector3 } {
    const current = this.getOrbit();
    const merged: Orbit = {
      theta: orbit.theta ?? current.theta,
      phi: orbit.phi ?? current.phi,
      radius: orbit.radius === undefined ? current.radius : orbit.radius,
    };
    const radius = MathUtils.clamp(merged.radius ?? this.#framedRadius, this.controls.minDistance, this.controls.maxDistance);
    const phi = clampPhi(merged.phi, { min: this.#options.polarMin, max: this.#options.polarMax });
    const goalTarget = target ? new Vector3(...target) : target === null ? this.defaultTarget : this.controls.target.clone();
    return { spherical: new Spherical(radius, phi, merged.theta), target: goalTarget };
  }

  jumpTo(orbit: PartialOrbit, target: Vec3 | null | undefined): void {
    this.#cancelTween();
    const goal = this.#goal(orbit, target);
    this.#place(goal.spherical, goal.target);
    this.#lastSource = 'api';
  }

  /** Animates to an orbit; resolves false if the user interrupts it. */
  animateTo(orbit: PartialOrbit, target: Vec3 | null | undefined, duration = 900): Promise<boolean> {
    this.#cancelTween();
    this.#lastSource = 'api';
    const goal = this.#goal(orbit, target);
    if (duration <= 0 || reducedMotion()) {
      this.#place(goal.spherical, goal.target);
      return Promise.resolve(true);
    }
    const from = { spherical: this.#currentSpherical(), target: this.controls.target.clone() };
    return new Promise((resolve) => {
      this.#tween = { from, to: goal, elapsed: 0, duration: duration / 1000, resolve };
    });
  }

  /** Rotates so a world-space point/normal faces the camera, keeping height and distance. */
  faceDirection(normal: Vec3): Promise<boolean> {
    const theta = Math.atan2(normal[0], normal[2]);
    return this.animateTo({ theta }, undefined);
  }

  reset(): Promise<boolean> {
    return this.animateTo(this.#options.cameraOrbit, this.#options.cameraTarget ?? null);
  }

  /** Keyboard-style relative movement. */
  nudge(deltaTheta: number, deltaPhi: number, zoomFactor: number): void {
    const current = this.getOrbit();
    void this.animateTo(
      { theta: current.theta + deltaTheta, phi: current.phi + deltaPhi, radius: current.radius / zoomFactor },
      undefined,
      250,
    );
  }

  getOrbit(): ResolvedOrbit {
    const spherical = this.#currentSpherical();
    return { theta: spherical.theta, phi: spherical.phi, radius: spherical.radius };
  }

  #currentSpherical(): Spherical {
    return new Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
  }

  #place(spherical: Spherical, target: Vector3): void {
    this.controls.target.copy(target);
    this.camera.position.setFromSpherical(spherical).add(target);
    this.camera.lookAt(target);
  }

  #cancelTween(): void {
    this.#tween?.resolve(false);
    this.#tween = null;
  }

  /** Advances animation, auto-rotate and damping. Returns true when the view changed. */
  update(deltaSeconds: number): boolean {
    this.#clock += deltaSeconds * 1000;
    let moved = false;

    if (this.#tween) {
      const tween = this.#tween;
      tween.elapsed += deltaSeconds;
      const t = easeInOutCubic(Math.min(tween.elapsed / tween.duration, 1));
      const spherical = new Spherical(
        MathUtils.lerp(tween.from.spherical.radius, tween.to.spherical.radius, t),
        MathUtils.lerp(tween.from.spherical.phi, tween.to.spherical.phi, t),
        lerpAngle(tween.from.spherical.theta, tween.to.spherical.theta, t),
      );
      this.#place(spherical, tween.from.target.clone().lerp(tween.to.target, t));
      moved = true;
      if (t >= 1) {
        this.#tween = null;
        tween.resolve(true);
        this.#lastInteraction = this.#clock;
      }
    }

    const autoRotate =
      this.#options.autoRotate &&
      !reducedMotion() &&
      !this.#tween &&
      !this.#interacting &&
      this.#clock - this.#lastInteraction >= this.#options.autoRotateDelay;
    this.controls.autoRotate = autoRotate;
    if (autoRotate) this.#lastSource = 'auto-rotate';

    // While a tween drives the camera, OrbitControls must not fight it with damping.
    if (this.#tween) return true;
    return this.controls.update(deltaSeconds) || moved;
  }

  dispose(): void {
    this.#cancelTween();
    this.controls.dispose();
  }
}
