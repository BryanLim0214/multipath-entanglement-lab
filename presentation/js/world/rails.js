/**
 * Camera choreography. Every move is a flight along a CatmullRom rail through a lifted midpoint,
 * with the look-at point gliding on its own path, eased by one signature curve. With reduced
 * motion, flights become cuts behind a short fade.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';

/**
 * Create the camera rig.
 * @param {object} stage The stage API.
 * @param {{reduced: boolean}} opts Motion preference.
 * @returns {object} Rig API.
 */
export function createRails(stage, opts) {
  const cam = stage.camera;
  const target = new THREE.Vector3(0, 0, 0);
  const drift = { amp: 0, t: 0 };
  let tween = null;
  const base = new THREE.Vector3().copy(cam.position);

  stage.onTick((dt, t) => {
    // A slow breathing drift keeps still frames alive; it is tiny and stops during flights.
    const a = drift.amp;
    cam.position.set(base.x + Math.sin(t * 0.21) * a, base.y + Math.sin(t * 0.17 + 1.3) * a * 0.5, base.z + Math.cos(t * 0.19) * a);
    cam.lookAt(target);
  });

  return {
    target,
    /** @returns {THREE.Vector3} Resting camera position. */
    position: () => base,
    /**
     * Jump with no motion.
     * @param {number[]} pos Camera position.
     * @param {number[]} look Look-at point.
     */
    cut(pos, look) {
      if (tween) tween.kill();
      base.set(...pos);
      target.set(...look);
    },
    /**
     * Fly to a new view.
     * @param {number[]} pos Camera position.
     * @param {number[]} look Look-at point.
     * @param {{duration?: number, lift?: number, drift?: number, ease?: string}} [o] Options.
     * @returns {Promise<void>} Resolves on arrival.
     */
    fly(pos, look, o = {}) {
      if (tween) tween.kill();
      const duration = o.duration ?? 2.6;
      if (opts.reduced || duration === 0) {
        return new Promise((resolve) => {
          gsap.to(stage.uniforms.fadeToBlack, { value: 1, duration: 0.18, onComplete: () => {
            base.set(...pos); target.set(...look); drift.amp = o.drift ?? 0.12;
            gsap.to(stage.uniforms.fadeToBlack, { value: 0, duration: 0.25, onComplete: resolve });
          } });
        });
      }
      const p0 = base.clone();
      const p2 = new THREE.Vector3(...pos);
      const lift = o.lift ?? p0.distanceTo(p2) * 0.18;
      const mid = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(0, lift, 0));
      const rail = new THREE.CatmullRomCurve3([p0, mid, p2], false, 'centripetal');
      const t0 = target.clone();
      const t2 = new THREE.Vector3(...look);
      const state = { u: 0 };
      const driftTo = o.drift ?? 0.12;
      drift.amp = 0;
      return new Promise((resolve) => {
        tween = gsap.to(state, {
          u: 1, duration, ease: o.ease || 'flight',
          onUpdate: () => {
            rail.getPointAt(state.u, base);
            target.copy(t0).lerp(t2, gsap.parseEase('power2.inOut')(state.u));
          },
          onComplete: () => { gsap.to(drift, { amp: driftTo, duration: 2 }); resolve(); },
        });
      });
    },
    /** @param {number} a Drift amplitude in world units. */
    setDrift(a) { gsap.to(drift, { amp: a, duration: 1 }); },
  };
}
