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
  // A slow push toward the subject while a shot holds (a few percent over many seconds).
  const creep = { k: 0 };
  let creepTween = null;
  let holdUntil = 0;
  const stopCreep = () => { if (creepTween) creepTween.kill(); creepTween = null; creep.k = 0; };
  const base = new THREE.Vector3().copy(cam.position);

  stage.onTick((dt, t) => {
    // A slow breathing drift keeps still frames alive; it is tiny and stops during flights.
    const a = drift.amp;
    const c = creep.k * 0.07;
    cam.position.set(base.x + (target.x - base.x) * c + Math.sin(t * 0.21) * a, base.y + (target.y - base.y) * c + Math.sin(t * 0.17 + 1.3) * a * 0.5, base.z + (target.z - base.z) * c + Math.cos(t * 0.19) * a);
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
      stopCreep();
      drift.amp = 0;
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
      // Fold the current push-in into the resting position so the flight starts where the eye is.
      if (creep.k) { const c = creep.k * 0.07; base.lerp(target, c); }
      stopCreep();
      const duration = o.duration ?? 2.6;
      // During a chapter card the camera waits, then glides in as the card clears.
      const delay = Math.max(0, (holdUntil - performance.now()) / 1000);
      if (opts.reduced || duration === 0) {
        return new Promise((resolve) => {
          gsap.to(stage.uniforms.fadeToBlack, { value: 1, duration: 0.18, onComplete: () => {
            base.set(...pos); target.set(...look); drift.amp = o.drift ?? 0;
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
      // The camera rests still between clicks: no sway, no slow push-in (a scene can still ask
      // for either, as the gate's view does).
      const driftTo = o.drift ?? 0;
      drift.amp = 0;
      return new Promise((resolve) => {
        tween = gsap.to(state, {
          u: 1, duration, delay, ease: o.ease || 'flight',
          onUpdate: () => {
            rail.getPointAt(state.u, base);
            target.copy(t0).lerp(t2, gsap.parseEase('power2.inOut')(state.u));
          },
          onComplete: () => {
            if (driftTo) gsap.to(drift, { amp: driftTo, duration: 2 });
            if (!opts.reduced && o.creep === true) creepTween = gsap.to(creep, { k: 1, duration: 22, ease: 'sine.inOut' });
            resolve();
          },
        });
      });
    },
    /** @param {number} a Drift amplitude in world units. */
    setDrift(a) { gsap.to(drift, { amp: a, duration: 1 }); },
    /** @param {number} s Seconds during which new flights wait (a chapter card is on screen). */
    hold(s) { holdUntil = performance.now() + s * 1000; },
    /** Flights start at once again (the card was cleared early). */
    release() { holdUntil = 0; },
    /**
     * A camera pose that frames a sphere of interest at any screen shape: the distance is solved
     * from the field of view and the aspect, so 16:9, 16:10 and 4:3 projectors all fit the subject.
     * @param {number[]} target Center of interest.
     * @param {number} radius Radius that must fit on screen.
     * @param {number} az Azimuth in degrees (0 looks north, toward -z).
     * @param {number} el Elevation in degrees above the horizon.
     * @param {number[]} [lookOffset] Shift of the look-at point.
     * @returns {{pos: number[], look: number[]}} Pose.
     */
    frame(target, radius, az, el, lookOffset = [0, 0, 0]) {
      const v = (cam.fov * Math.PI) / 180;
      const h = 2 * Math.atan(Math.tan(v / 2) * cam.aspect);
      const dist = radius / Math.sin(Math.min(v, h) / 2);
      const a = (az * Math.PI) / 180; const e = (el * Math.PI) / 180;
      const pos = [target[0] + Math.sin(a) * Math.cos(e) * dist, target[1] + Math.sin(e) * dist, target[2] + Math.cos(a) * Math.cos(e) * dist];
      return { pos, look: [target[0] + lookOffset[0], target[1] + lookOffset[1], target[2] + lookOffset[2]] };
    },
  };
}
