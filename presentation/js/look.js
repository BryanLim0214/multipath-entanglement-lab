/**
 * The per-step look: field of view, letterbox, fog density, exposure and rack focus. Every step
 * starts from the default look; a step changes only what it needs. Going forward the look tweens,
 * going back it is set at once, so a dolly zoom or a letterbox never leaks into another step.
 */
import { gsap } from 'gsap';

export const DEFAULT_LOOK = { fov: 34, letterbox: 0, fog: null, exposure: 1, dof: false, focus: 30, bokeh: 0 };

/**
 * Create the look controller.
 * @param {object} stage The stage API.
 * @param {{reduced: boolean}} opts Motion preference.
 * @returns {object} Look API.
 */
export function createLook(stage, opts) {
  const bars = [document.getElementById('lb-top'), document.getElementById('lb-bottom')];
  const state = { ...DEFAULT_LOOK, fog: stage.scene.fog.density };
  let baseFog = stage.scene.fog.density;
  let tweens = [];

  /** Kill running look tweens. */
  const kill = () => { tweens.forEach((t) => t.kill()); tweens = []; };

  /**
   * Apply one look value now or over time.
   * @param {object} target Object to tween.
   * @param {object} vars Values.
   * @param {number} d Duration in seconds (0 = now).
   * @param {Function} [onUpdate] Called while it changes.
   */
  const go = (target, vars, d, onUpdate) => {
    if (d <= 0 || opts.reduced) { Object.assign(target, vars); if (onUpdate) onUpdate(); return; }
    tweens.push(gsap.to(target, { ...vars, duration: d, ease: 'power2.inOut', onUpdate }));
  };

  const api = {
    /** @param {number} density The world's normal fog density (set by the scene that owns the world). */
    setBaseFog(density) { baseFog = density; },
    /**
     * Set a look. Unspecified fields return to the default.
     * @param {object} look Partial look.
     * @param {{instant?: boolean, duration?: number}} [o] Timing.
     */
    set(look = {}, o = {}) {
      kill();
      const d = o.instant ? 0 : (o.duration ?? 1.2);
      const want = { ...DEFAULT_LOOK, fog: baseFog, ...look };
      const cam = stage.camera;
      go(cam, { fov: want.fov }, d, () => cam.updateProjectionMatrix());
      go(stage.scene.fog, { density: want.fog }, d);
      go(stage.uniforms.exposure, { value: want.exposure }, d);
      go(stage.uniforms.focus, { value: want.focus }, d);
      go(stage.uniforms.bokeh, { value: want.dof ? (want.bokeh || 1.2) : 0 }, d * 0.7);
      stage.setDof(want.dof && stage.dofAvailable());
      const h = `${(want.letterbox * 100).toFixed(1)}vh`;
      bars.forEach((b) => {
        if (!b) return;
        if (d <= 0 || opts.reduced) b.style.height = h;
        else tweens.push(gsap.to(b, { height: h, duration: d * 0.8, ease: 'power2.inOut' }));
      });
      // The cinema bars would cover the chapter title, so the title steps aside while they are down.
      const head = document.getElementById('scene-head');
      if (head) {
        const o = want.letterbox > 0 ? 0 : 1;
        if (d <= 0 || opts.reduced) head.style.opacity = String(o);
        // It hides before the bars come down and returns only once they are up again.
        else tweens.push(gsap.to(head, { opacity: o, duration: d * 0.5, delay: o === 1 && Number(head.style.opacity || 1) < 1 ? d * 0.8 : 0 }));
      }
      Object.assign(state, want);
    },
    /** Reset to the default look. @param {boolean} instant Skip motion. */
    reset(instant) { api.set({}, { instant }); },
    /**
     * Dolly zoom: change the field of view while moving the camera along its view line so the
     * subject keeps its size on screen (the twist shot).
     * @param {object} rails Camera rig.
     * @param {object} subject World point that stays the same size.
     * @param {number} toFov Final field of view in degrees.
     * @param {number} d Seconds.
     * @returns {Promise<void>} Resolves at the end.
     */
    dollyZoom(rails, subject, toFov, d) {
      const cam = stage.camera;
      const pos = rails.position();
      const dir = pos.clone().sub(subject).normalize();
      const dist0 = pos.distanceTo(subject);
      const width = 2 * dist0 * Math.tan((cam.fov * Math.PI) / 360);
      const s = { fov: cam.fov };
      return new Promise((resolve) => {
        if (opts.reduced) { resolve(); return; }
        tweens.push(gsap.to(s, {
          fov: toFov, duration: d, ease: 'power1.inOut',
          onUpdate: () => {
            cam.fov = s.fov; cam.updateProjectionMatrix();
            const dist = width / (2 * Math.tan((s.fov * Math.PI) / 360));
            rails.cut(subject.clone().addScaledVector(dir, dist).toArray(), subject.toArray());
          },
          onComplete: resolve,
        }));
      });
    },
    state,
  };
  return api;
}
