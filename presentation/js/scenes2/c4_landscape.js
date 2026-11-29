/**
 * Chapter 4, Part A: every result at once (s4). The hologram becomes a frontal landscape of
 * ribbons over the table, bad luck on the left and good luck on the right. The paper's two rings
 * float far above our ribbons; a green bracket measures the quick planner's gap; pillars for the
 * other reading of the paper rise toward the rings.
 */
import { makeBag, readout, N } from '../scenes/common.js';
import { strandMaterial } from '../world/kit.js';
import { qx, mz, HEIGHT } from '../world/landscape.js';
import { show, W, THREE, PALETTE } from './world2.js';

let bag = null;
const ORDER = ['SP-SPF', 'SP-Heu', 'SP-ILP', 'MP-Heu', 'MP-ILP'];

/**
 * A camera pose in the landscape's own coordinates.
 * @param {object} L Landscape. @param {number[]} pos Local camera position. @param {number[]} look Local look-at.
 * @returns {{pos: number[], look: number[]}} World pose.
 */
const pose = (L, pos, look) => ({ pos: L.world(pos).toArray(), look: L.world(look).toArray() });

/** Method name tags, luck ticks and percent guides. @param {object} ctx Talk context. @param {object} L Landscape. */
function nameTags(ctx, L) {
  const nudge = { 'SP-SPF': -19, 'SP-Heu': 17, 'MP-Heu': 0, 'SP-ILP': -11, 'MP-ILP': 11 };
  for (const [m, r] of Object.entries(L.ribbons)) {
    const cls = m.startsWith('MP') ? 'mp' : m === 'SP-SPF' ? 'small' : 'sp';
    bag.label(L.group.localToWorld(r.pts[0].clone().add(new THREE.Vector3(-0.7, 0, 0))), r.style.name, { cls: `tag3d ${cls}`, anchor: 'right', dy: nudge[m] });
  }
  ctx.story.landscape.q.forEach((q) => bag.label(L.world([qx(q), -0.9, 9]), `luck ${q}`, { cls: 'tag3d small gold' }));
  // Percent guides sit at the bad-luck end, away from the paper's rings at the good-luck end.
  bag.label(L.world([qx(0.5) - 0.8, 0.25 * HEIGHT, -7]), '25%', { cls: 'tag3d small', anchor: 'right' });
  bag.label(L.world([qx(0.5) - 0.8, 0.5 * HEIGHT, -7]), '50%', { cls: 'tag3d small', anchor: 'right' });
}

/**
 * A vertical light bar in the landscape (the gap bracket and the pillars).
 * @param {object} L Landscape. @param {number[]} a Local start. @param {number[]} b Local end.
 * @param {number} hex Color. @param {number} r Radius. @returns {object} Material uniforms.
 */
function bar(L, a, b, hex, r) {
  const geo = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 2, r, 12);
  const mat = strandMaterial(hex, { glow: 1.3, flow: 0.5, density: 10, base: 0.9 });
  mat.u.progress.value = 0;
  mat.u.head.value = 1;
  const mesh = new THREE.Mesh(geo, mat.material);
  L.group.add(mesh);
  bag.el({ remove: () => { L.group.remove(mesh); geo.dispose(); mat.material.dispose(); } });
  return mat.u;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { land, table } = W(ctx);
    show(ctx, ['basin', 'table', 'landscape']);
    table.setVisible(true);
    land.group.scale.setScalar(0.62);
    land.reset();
    nameTags(ctx, land);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    const p = pose(land, [1.5, 4.2, 44], [1.5, 3.4, 0]);
    ctx.rails.fly(p.pos, p.look, { duration: instant ? 0 : 3.2, lift: 3 });
  },

  async play(ctx, step, { instant }) {
    const { land: L } = W(ctx);
    const d = instant ? 0 : 1;
    const focusDist = 44 * 0.62;
    ctx.look.set({ dof: true, focus: focusDist, bokeh: 1.2 }, { instant });
    for (const m of ORDER) L.emphasize(m, 1);
    if (step === 0) {
      for (let i = 0; i < ORDER.length; i++) {
        const m = ORDER[i];
        L.draw(m, 1.6 * d);
        if (!instant) {
          const mean = ctx.story.landscape.mean[ctx.story.landscape.methods.indexOf(m)];
          mean.forEach((v, k) => ctx.audio.sfx('rise', L.world([qx(0.5 + k * 0.1), v * HEIGHT, mz(m)]), { deg: Math.round(v * 14), oct: m.startsWith('MP') ? 5 : 4, delay: k * 0.3, vel: 0.5 }));
        }
        if (!(await bag.wait(instant ? 0 : 1.5))) return;
      }
      return;
    }
    for (const m of ORDER) L.draw(m, 0);
    if (step === 1) {
      const p = pose(L, [5, 4.2, 40], [qx(0.9) - 5, 3.4, 0]);
      ctx.rails.fly(p.pos, p.look, { duration: 2.6 * d, lift: 1.5 });
      if (!(await bag.wait(1.4 * d))) return;
      L.showRings(1.2 * d + 0.01);
      ctx.audio.sfx('gold');
      for (const [m, r] of Object.entries(L.rings)) bag.label(L.world([qx(0.9) + 1, r.value * HEIGHT, mz(m)]), `paper ${Math.round(r.value * 100)}%`, { cls: 'tag3d gold', anchor: 'left' });
      ctx.hud.panel(readout([
        { label: 'paper, best-possible, split', value: `${Math.round(N(ctx, 'paperBRMPILPqNine') * 100)}%`, cls: 'gold' },
        { label: 'paper, best-possible, one route', value: `${Math.round(N(ctx, 'paperBRSPILPqNine') * 100)}%`, cls: 'gold' },
        { label: 'ours, best-possible, split', value: `${Math.round(N(ctx, 'brMPILPqNine') * 100)}%`, cls: 'mp' },
        { label: 'ours, best-possible, one route', value: `${Math.round(N(ctx, 'brSPILPqNine') * 100)}%`, cls: 'sp' },
      ], 'at the best luck (0.9)'));
      return;
    }
    L.showRings(0);
    if (step === 2) {
      const p = pose(L, [-1, 4.2, 40], [qx(0.5) + 7, 3.4, 0]);
      ctx.rails.fly(p.pos, p.look, { duration: 2.6 * d, lift: 1.5 });
      ['SP-SPF', 'SP-Heu', 'SP-ILP'].forEach((m) => L.emphasize(m, 0.2));
      const top = N(ctx, 'brMPHeuqFive') * HEIGHT; const bottom = N(ctx, 'brMPILPqFive') * HEIGHT;
      const x = qx(0.5) - 0.8; const z = (mz('MP-Heu') + mz('MP-ILP')) / 2;
      const u = bar(L, [x, bottom, z], [x, top, z], PALETTE.ext, 0.03);
      bag.to(u.progress, { value: 1, duration: 1.2 * d + 0.01, delay: 1.2 * d });
      bag.label(L.world([x - 0.6, (top + bottom) / 2, z]), 'the gap', { cls: 'tag3d ext', anchor: 'right' });
      if (!instant) ctx.audio.sfx('question');
      ctx.hud.panel(readout([
        { label: 'quick planner, split', value: `${Math.round(N(ctx, 'brMPHeuqFive') * 100)}%`, cls: 'mp' },
        { label: 'best-possible planner, split', value: `${Math.round(N(ctx, 'brMPILPqFive') * 100)}%`, cls: 'mp' },
      ], 'at bad luck (0.5)'));
      return;
    }
    // Step 3: pillars for "pairs needed at every moment" rising toward the paper's rings.
    const p = pose(L, [6, 4.2, 40], [qx(0.9) - 3.5, 3.4, 0]);
    ctx.rails.fly(p.pos, p.look, { duration: 2.6 * d, lift: 1.5 });
    ['SP-SPF', 'SP-Heu', 'MP-Heu'].forEach((m) => L.emphasize(m, 0.15));
    [['SP-ILP', 'sensBRPerSlotSPILPqNine', PALETTE.sp], ['MP-ILP', 'sensBRPerSlotMPILPqNine', PALETTE.mp]].forEach(([m, key, hex], i) => {
      const v = N(ctx, key);
      const x = qx(0.9) + 1.7; const z = mz(m);
      const u = bar(L, [x, 0, z], [x, v * HEIGHT, z], hex, 0.16);
      bag.to(u.progress, { value: 1, duration: 2.2 * d + 0.01, delay: 0.8 * d + i * 0.4 * d, ease: 'power3.out' });
      bag.label(L.world([x + 0.5, v * HEIGHT + 0.4, z]), `every moment ${Math.round(v * 100)}%`, { cls: `tag3d ${m.startsWith('MP') ? 'mp' : 'sp'}`, anchor: 'left' });
      if (!instant) ctx.audio.sfx('rise', L.world([x, v * HEIGHT, z]), { deg: 4 + i * 2, oct: 4, delay: 0.8 + i * 0.4 });
    });
    ctx.hud.panel(readout([
      { label: 'paper', value: `<span class="sp">${Math.round(N(ctx, 'paperBRSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'paperBRMPILPqNine') * 100)}%</span>` },
      { label: 'pairs every moment', value: `<span class="sp">${Math.round(N(ctx, 'sensBRPerSlotSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'sensBRPerSlotMPILPqNine') * 100)}%</span>` },
      { label: 'our main reading', value: `<span class="sp">${Math.round(N(ctx, 'brSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'brMPILPqNine') * 100)}%</span>` },
    ], 'best-possible planner, one route / split, best luck'));
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const L = W(ctx).land;
    if (L) for (const m of Object.keys(L.ribbons)) L.emphasize(m, 1);
    bag.dispose();
  },
};
