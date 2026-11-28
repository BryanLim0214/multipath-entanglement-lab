/**
 * Quality tiers for unknown classroom machines. The talk starts on "high" and steps down on its
 * own if frames run slow. Q cycles tiers by hand. ?tier=low|mid|high forces one.
 */
export const TIERS = {
  high: { name: 'high', dpr: 2, post: true, bloom: 0.55, grain: 0.011, particles: 1 },
  mid: { name: 'mid', dpr: 1.25, post: true, bloom: 0.5, grain: 0.008, particles: 0.6 },
  low: { name: 'low', dpr: 1, post: false, bloom: 0, grain: 0, particles: 0.35 },
};
const ORDER = ['high', 'mid', 'low'];

/**
 * Pick the starting tier from the URL or a quick guess from the device.
 * @returns {object} A tier.
 */
export function initialTier() {
  const forced = new URLSearchParams(location.search).get('tier');
  if (forced && TIERS[forced]) return TIERS[forced];
  const cores = navigator.hardwareConcurrency || 4;
  return cores <= 4 ? TIERS.mid : TIERS.high;
}

/**
 * Watch frame time and step down when the stage cannot keep up (over 22 ms for 3 s).
 * @param {object} stage The stage API (frameMs, setTier).
 * @param {object} tier Starting tier.
 * @param {(tier:object)=>void} onChange Called after a change.
 * @returns {{cycle: ()=>void, current: ()=>object}} Manual control.
 */
export function watchQuality(stage, tier, onChange) {
  let current = tier;
  let slowFor = 0;
  const forced = new URLSearchParams(location.search).has('tier');
  stage.onTick((dt) => {
    if (forced) return;
    slowFor = stage.frameMs() > 22 ? slowFor + dt : 0;
    if (slowFor > 3 && current.name !== 'low') {
      current = TIERS[ORDER[ORDER.indexOf(current.name) + 1]];
      stage.setTier(current);
      slowFor = 0;
      onChange(current);
    }
  });
  return {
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
