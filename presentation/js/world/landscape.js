/**
 * Every Part A result at once: one ribbon of light per method across link luck q = 0.5 to 0.9,
 * height = share of requests turned away (30-run mean), with a shell for the 95% interval. The
 * paper's two printed values float as gold rings. Built from story.landscape (results/partA_small.csv).
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { strandMaterial, makeBeads, PALETTE } from './kit.js';

export const ORIGIN = [0, 0, 84];
export const HEIGHT = 14;
const X0 = -9; const X1 = 9;
const ROWS = { 'SP-SPF': -7, 'SP-Heu': -3.5, 'SP-ILP': 0, 'MP-Heu': 3.5, 'MP-ILP': 7 };
const STYLE = {
  'SP-SPF': { hex: 0x9a9086, r: 0.07, name: 'fewest stops' },
  'SP-Heu': { hex: PALETTE.sp, r: 0.075, name: 'quick, one route' },
  'SP-ILP': { hex: PALETTE.sp, r: 0.13, name: 'best-possible, one route' },
  'MP-Heu': { hex: PALETTE.mp, r: 0.075, name: 'quick, split' },
  'MP-ILP': { hex: PALETTE.mp, r: 0.13, name: 'best-possible, split' },
};

/** @param {number} q Link luck. @returns {number} x position. */
export function qx(q) { return X0 + (q - 0.5) / 0.4 * (X1 - X0); }
/** @param {string} m Method. @returns {number} z position. */
export function mz(m) { return ROWS[m]; }

/**
 * Build the landscape.
 * @param {object} ctx Talk context.
 * @param {{origin?: number[]}} [o] Where to place it.
 * @returns {object} Landscape API.
 */
export function createLandscape(ctx, o = {}) {
  const L = ctx.story.landscape;
  const group = new THREE.Group();
  group.position.set(...(o.origin || ORIGIN));
  ctx.scene.add(group);

  // Instrument rules: floor line per row and faint height rules at 25% and 50%.
  const ruleMat = strandMaterial(0x4a4038, { glow: 0, base: 1, flow: 0, density: 0, additive: false });
  for (const z of Object.values(ROWS)) {
    group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(X0 - 0.5, 0, z), new THREE.Vector3(X1 + 0.5, 0, z)), 2, 0.012, 4), ruleMat.material));
  }
  for (const z of Object.values(ROWS)) {
    for (const h of [0.25, 0.5]) {
      const y = h * HEIGHT;
      group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(X0 - 0.5, y, z), new THREE.Vector3(X1 + 0.5, y, z)), 2, 0.008, 4), ruleMat.material));
    }
  }

  const ribbons = {};
  L.methods.forEach((m, mi) => {
    const st = STYLE[m];
    const pts = L.q.map((q, qi) => new THREE.Vector3(qx(q), L.mean[mi][qi] * HEIGHT, ROWS[m]));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const { material, u } = strandMaterial(st.hex, { glow: 1.0, flow: 0.18, density: 6, base: 0.85 });
    u.progress.value = 0;
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, st.r, 10), material);
    group.add(mesh);
    // 95% interval shell: a vertical band from mean - ci to mean + ci, sampled along the curve.
    const N = 60; const pos = []; const idx = []; const uvs = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const q = 0.5 + t * 0.4;
      const fi = t * (L.q.length - 1); const i0 = Math.floor(fi); const i1 = Math.min(L.q.length - 1, i0 + 1); const f = fi - i0;
      const mean = L.mean[mi][i0] * (1 - f) + L.mean[mi][i1] * f;
      const ci = L.ci[mi][i0] * (1 - f) + L.ci[mi][i1] * f;
      pos.push(qx(q), Math.max(0, mean - ci) * HEIGHT, ROWS[m], qx(q), (mean + ci) * HEIGHT, ROWS[m]);
      uvs.push(t, 0, t, 1);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    const shell = strandMaterial(st.hex, { glow: 0.15, base: 0.5, flow: 0, density: 0 });
    shell.u.alpha.value = 0;
    const band = new THREE.Mesh(g, shell.material);
    group.add(band);
    const end = pts[pts.length - 1].clone();
    ribbons[m] = { mesh, u, band, shell: shell.u, pts, end, style: st };
  });

  // Paper rings at q = 0.9 for the two best-possible planners.
  const ringGeo = new THREE.TorusGeometry(0.7, 0.045, 10, 72);
  const rings = {};
  for (const [m, v] of Object.entries(ctx.story.paper.blocking_ratio_q09)) {
    const { material, u } = strandMaterial(PALETTE.gold, { glow: 1.6, base: 1.2, flow: 0, density: 0 });
    u.alpha.value = 0;
    const ring = new THREE.Mesh(ringGeo, material);
    ring.position.set(qx(0.9), v * HEIGHT, ROWS[m]);
    group.add(ring);
    const drop = strandMaterial(PALETTE.goldDeep, { glow: 0.4, base: 0.8, flow: 0.4, density: 20 });
    drop.u.alpha.value = 0;
    const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(ring.position.clone().add(new THREE.Vector3(0, -0.7, 0)), new THREE.Vector3(qx(0.9), 0.05, ROWS[m])), 2, 0.015, 4), drop.material);
    group.add(line);
    rings[m] = { ring, u, drop: drop.u, value: v };
  }

  const pillars = makeBeads(4, { radius: 1, glow: 1.4 });
  group.add(pillars.mesh);
  group.visible = false;

  return {
    group, ribbons, rings, pillars,
    /** @param {number[]} p Local point. @returns {THREE.Vector3} World point. */
    world(p) { return group.localToWorld(new THREE.Vector3(...p)); },
    /**
     * Draw one ribbon.
     * @param {string} m Method.
     * @param {number} dur Seconds (0 for instant).
     * @returns {object} Tween.
     */
    draw(m, dur) {
      const r = ribbons[m];
      r.u.head.value = dur ? 1 : 0;
      gsap.to(r.shell.alpha, { value: 0.32, duration: dur ? dur * 0.6 : 0, delay: dur * 0.6 });
      return gsap.to(r.u.progress, { value: 1, duration: dur, ease: 'power2.inOut', onComplete: () => gsap.to(r.u.head, { value: 0, duration: 0.5 }) });
    },
    /** @param {string} m Method. @param {number} glow Emphasis (1 normal, 0.2 dim). */
    emphasize(m, glow) { const r = ribbons[m]; gsap.to(r.u.glow, { value: glow, duration: 0.6 }); gsap.to(r.u.base, { value: 0.25 + glow * 0.6, duration: 0.6 }); },
    /** @param {number} dur Show the paper rings. */
    showRings(dur) { for (const r of Object.values(rings)) { gsap.to(r.u.alpha, { value: 1, duration: dur }); gsap.to(r.drop.alpha, { value: 1, duration: dur, delay: dur * 0.5 }); } },
    /** Hide everything that animates in. */
    reset() {
      for (const r of Object.values(ribbons)) { r.u.progress.value = 0; r.u.glow.value = 1; r.u.base.value = 0.85; r.shell.alpha.value = 0; }
      for (const r of Object.values(rings)) { r.u.alpha.value = 0; r.drop.alpha.value = 0; }
      pillars.hideAll();
    },
  };
}
