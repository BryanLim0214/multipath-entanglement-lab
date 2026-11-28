/**
 * Quality tiers for unknown classroom machines. The talk starts on "high" and steps down on its
 * own if frames run slow. Q cycles tiers by hand. ?tier=low|mid|high forces one.
 */
export const TIERS = {
  ultra: { name: 'ultra', dpr: 2, post: true, dof: true, shadows: 4096, bloom: 0.42, grain: 0.004, particles: 1 },
  high: { name: 'high', dpr: 1.5, post: true, dof: true, shadows: 2048, bloom: 0.4, grain: 0.005, particles: 1 },
  mid: { name: 'mid', dpr: 1.25, post: true, bloom: 0.5, grain: 0.008, particles: 0.6 },
  low: { name: 'low', dpr: 1, post: false, bloom: 0, grain: 0, particles: 0.35 },
};
const ORDER = ['ultra', 'high', 'mid', 'low'];

/**
 * Pick the starting tier from the URL or a quick guess from the device.
 * @returns {object} A tier.
 */
export function initialTier() {
  const forced = new URLSearchParams(location.search).get('tier');
  if (forced && TIERS[forced]) return TIERS[forced];
  const cores = navigator.hardwareConcurrency || 4;
  // A strong presenting PC (the talk machine has an RTX 4070) starts at ultra and steps down if needed.
  return cores <= 4 ? TIERS.mid : cores >= 12 ? TIERS.ultra : TIERS.high;
}

/**
 * Watch frame time and step down when the stage cannot keep up (over 22 ms for 3 s), at step boundaries.
 * @param {object} stage The stage API (frameMs, setTier).
 * @param {object} tier Starting tier.
 * @param {(tier:object)=>void} onChange Called after a change.
 * @returns {{cycle: ()=>void, current: ()=>object, applyPending: ()=>void}} Control.
 */
export function watchQuality(stage, tier, onChange) {
  let current = tier;
  let slowFor = 0;
  const forced = new URLSearchParams(location.search).has('tier');
  let pending = null;
  stage.onTick((dt) => {
    if (forced || pending) return;
    slowFor = stage.frameMs() > 22 ? slowFor + dt : 0;
    if (slowFor > 3 && current.name !== 'low') {
      // A slow machine steps down one tier, but only at the next step boundary, so effects
      // never pop in the middle of a shot.
      pending = TIERS[ORDER[ORDER.indexOf(current.name) + 1]];
      slowFor = 0;
    }
  });
  return {
    /** Apply a waiting tier change (the director calls this when a step starts). */
    applyPending() {
      if (!pending) return;
      current = pending; pending = null;
      stage.setTier(current);
      onChange(current);
    },
    cycle() {
      current = TIERS[ORDER[(ORDER.indexOf(current.name) + 1) % ORDER.length]];
      stage.setTier(current);
      onChange(current);
    },
    current: () => current,
  };
}

/** @returns {boolean} True when the viewer asked for less motion. */
export function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || new URLSearchParams(location.search).has('reduce');
}
