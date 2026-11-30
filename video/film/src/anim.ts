// Motion helpers: everything is a pure function of film time t (seconds).
import { Easing } from "remotion";
import { Cam, lerpCam } from "./world/Stage";

const bez = (a: number, b: number, c: number, d: number) => Easing.bezier(a, b, c, d);
export const E = {
  enter: bez(0.22, 1, 0.36, 1),
  camera: bez(0.65, 0, 0.35, 1),
  exit: bez(0.55, 0, 1, 0.45),
  linear: (x: number) => x,
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
/** eased progress of an event starting at t0 lasting d seconds */
export const prog = (t: number, t0: number, d: number, ease = E.enter) => ease(clamp01((t - t0) / Math.max(d, 1e-6)));
/** visible window: fade in at a over fi, fade out at b over fo */
export const vis = (t: number, a: number, b: number, fi = 0.35, fo = 0.35) =>
  Math.min(prog(t, a, fi), 1 - prog(t, b - fo, fo, E.exit));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type CamKey = { t: number; cam: Cam; d?: number }; // move to `cam` starting at t over d seconds
/** Keyframed camera with eased moves and a gentle continuous drift so no composition is ever frozen. */
export const camAt = (keys: CamKey[], t: number, drift = 0.012): Cam => {
  let cur = keys[0].cam;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t < k.t) break;
    const d = k.d ?? 2.4;
    cur = lerpCam(cur, k.cam, prog(t, k.t, d, E.camera));
  }
  // drift: slow orbit-free dolly so static holds still breathe (instructional motion comes from content)
  const s = Math.sin(t * 0.21) * drift, c = Math.cos(t * 0.17) * drift;
  return { ...cur, pos: [cur.pos[0] * (1 + s), cur.pos[1] * (1 + c), cur.pos[2] * (1 + s)] };
};

/** number that counts to its exact value (no overshoot) */
export const countTo = (t: number, t0: number, d: number, value: number, decimals = 0) => {
  const v = value * prog(t, t0, d, E.enter);
  return v.toFixed(decimals);
};

/** gentle float for 2D holds (RULES E1: no composition frozen > 8 s); a few px, within safe-area margins */
export const drift = (t: number, ax = 4, ay = 3) =>
  `translate(${(ax * Math.sin(t * 0.45)).toFixed(2)}px, ${(ay * Math.cos(t * 0.33)).toFixed(2)}px)`;
