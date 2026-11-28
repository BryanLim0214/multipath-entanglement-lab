/**
 * Scene 6, every result at once (the landscape), and scene 7, why our numbers are lower (pillars
 * for the other reading of the paper rising toward the paper's rings).
 */
import { makeBag, readout, N, pieces } from './common.js';
import { strandMaterial } from '../world/kit.js';
import { createLandscape, qx, mz, HEIGHT, ORIGIN } from '../world/landscape.js';
import { PALETTE } from '../world/kit.js';

let bag = null;
const O = ORIGIN;

/** @param {object} ctx Talk context. @returns {object} The landscape. */
function land(ctx) { return ctx.keep('landscape', () => createLandscape(ctx)); }

/**
 * Method name labels at the right end of each ribbon.
 * @param {object} ctx Talk context.
 * @param {object} L Landscape.
 */
function nameTags(ctx, L) {
  // Names sit at the left end, where bad luck spreads the ribbons apart; pairs that start close
  // together are nudged apart on screen.
  const nudge = { 'SP-SPF': -19, 'SP-Heu': 17, 'MP-Heu': 0, 'SP-ILP': -11, 'MP-ILP': 11 };
  for (const [m, r] of Object.entries(L.ribbons)) {
    const cls = m.startsWith('MP') ? 'mp' : m === 'SP-SPF' ? 'small' : 'sp';
    bag.label(L.group.localToWorld(r.pts[0].clone().add(new ctx.THREE.Vector3(-0.7, 0, 0))), r.style.name, { cls: `tag3d ${cls}`, anchor: 'right', dy: nudge[m] });
  }
  [0.5, 0.6, 0.7, 0.8, 0.9].forEach((q) => bag.label(L.world([qx(q), -0.9, 9]), `q ${q}`, { cls: 'tag3d small gold' }));
  bag.label(L.world([qx(0.9) + 0.8, 0.25 * HEIGHT, -7]), '25%', { cls: 'tag3d small', anchor: 'left' });
  bag.label(L.world([qx(0.9) + 0.8, 0.5 * HEIGHT, -7]), '50%', { cls: 'tag3d small', anchor: 'left' });
}

export const landscapeScene = {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const L = land(ctx);
    pieces(ctx, ['landscape']);
    L.reset();
    nameTags(ctx, L);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    ctx.rails.fly([O[0] + 1.5, O[1] + 4.2, O[2] + 46], [O[0] + 1.5, O[1] + 3.4, O[2]], { duration: instant ? 0 : 3.2, lift: 5 });
  },

  async play(ctx, step, { instant }) {
    const L = land(ctx);
    const d = instant ? 0 : 1;
    const order = ['SP-SPF', 'SP-Heu', 'SP-ILP', 'MP-Heu', 'MP-ILP'];
    if (step === 0) {
      ctx.hud.panel('');
      for (let i = 0; i < order.length; i++) {
        const m = order[i];
        L.draw(m, 1.6 * d);
        if (!instant) {
          const mean = ctx.story.landscape.mean[ctx.story.landscape.methods.indexOf(m)];
          mean.forEach((v, k) => ctx.audio.sfx('rise', L.world([qx(0.5 + k * 0.1), v * HEIGHT, mz(m)]), { deg: Math.round(v * 14), oct: m.startsWith('MP') ? 5 : 4, delay: k * 0.3, vel: 0.5 }));
        }
        if (!(await bag.wait(instant ? 0 : 1.5))) return;
      }
      return;
    }
    for (const m of order) L.draw(m, 0);
    if (step === 1) {
      ctx.rails.fly([O[0] + 5, O[1] + 4.2, O[2] + 40], [O[0] + qx(0.9) - 5, O[1] + 3.4, O[2]], { duration: 2.6 * d, lift: 2 });
      if (!(await bag.wait(1.4 * d))) return;
      L.showRings(1.2 * d + 0.01);
      ctx.audio.sfx('gold');
      for (const [m, r] of Object.entries(L.rings)) bag.label(L.world([qx(0.9) + 1, r.value * HEIGHT, mz(m)]), `paper ${Math.round(r.value * 100)}%`, { cls: 'tag3d gold', anchor: 'left' });
      ctx.hud.panel(readout([
        { label: 'paper, best-possible, split', value: `${Math.round(N(ctx, 'paperBRMPILPqNine') * 100)}%`, cls: 'gold' },
        { label: 'paper, best-possible, one route', value: `${Math.round(N(ctx, 'paperBRSPILPqNine') * 100)}%`, cls: 'gold' },
        { label: 'ours, best-possible, split', value: `${Math.round(N(ctx, 'brMPILPqNine') * 100)}%`, cls: 'mp' },
        { label: 'ours, best-possible, one route', value: `${Math.round(N(ctx, 'brSPILPqNine') * 100)}%`, cls: 'sp' },
      ], 'best luck, q = 0.9'));
      return;
    }
    // Step 2: the gap between the quick and best-possible, split planners at bad luck.
    ctx.rails.fly([O[0] - 1, O[1] + 4.2, O[2] + 40], [O[0] + qx(0.5) + 7, O[1] + 3.4, O[2]], { duration: 2.6 * d, lift: 2 });
    ['SP-SPF', 'SP-Heu', 'SP-ILP'].forEach((m) => L.emphasize(m, 0.2));
    const top = N(ctx, 'brMPHeuqFive') * HEIGHT; const bottom = N(ctx, 'brMPILPqFive') * HEIGHT;
    const x = qx(0.5) - 0.8; const z = (mz('MP-Heu') + mz('MP-ILP')) / 2;
    const geo = new ctx.THREE.TubeGeometry(new ctx.THREE.LineCurve3(new ctx.THREE.Vector3(x, bottom, z), new ctx.THREE.Vector3(x, top, z)), 2, 0.03, 6);
    const s = strandMaterial(PALETTE.ext, { glow: 1.2, flow: 0.6, density: 12 });
    s.u.progress.value = 0;
    const mesh = new ctx.THREE.Mesh(geo, s.material);
    L.group.add(mesh);
    bag.el({ remove: () => { L.group.remove(mesh); geo.dispose(); s.material.dispose(); } });
    bag.to(s.u.progress, { value: 1, duration: 1.2 * d + 0.01, delay: 1.2 * d });
    bag.label(L.world([x - 0.6, (top + bottom) / 2, z]), 'the gap', { cls: 'tag3d ext', anchor: 'right' });
    if (!instant) ctx.audio.sfx('question');
    ctx.hud.panel(readout([
      { label: 'quick planner, split', value: `${Math.round(N(ctx, 'brMPHeuqFive') * 100)}%`, cls: 'mp' },
      { label: 'best-possible planner, split', value: `${Math.round(N(ctx, 'brMPILPqFive') * 100)}%`, cls: 'mp' },
    ], 'bad luck, q = 0.5'));
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const L = ctx.world.get('landscape');
    if (L) for (const m of Object.keys(L.ribbons)) L.emphasize(m, 1);
    bag.dispose();
  },
};

export const readingsScene = {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const L = land(ctx);
    pieces(ctx, ['landscape']);
    for (const m of Object.keys(L.ribbons)) L.draw(m, 0);
    L.showRings(0);
    nameTags(ctx, L);
    ctx.rails.fly([O[0] + 6, O[1] + 4.2, O[2] + 40], [O[0] + qx(0.9) - 3.5, O[1] + 3.4, O[2]], { duration: instant ? 0 : 2.6, lift: 2 });
  },

  async play(ctx, step, { instant }) {
    const L = land(ctx);
    const d = instant ? 0 : 1;
    ['SP-SPF', 'SP-Heu', 'MP-Heu'].forEach((m) => L.emphasize(m, 0.15));
    const items = [['SP-ILP', 'sensBRPerSlotSPILPqNine', PALETTE.sp], ['MP-ILP', 'sensBRPerSlotMPILPqNine', PALETTE.mp]];
    items.forEach(([m, key, hex], i) => {
      const v = N(ctx, key);
      const x = qx(0.9) + 1.7;
      const z = mz(m);
      const geo = new ctx.THREE.TubeGeometry(new ctx.THREE.LineCurve3(new ctx.THREE.Vector3(x, 0, z), new ctx.THREE.Vector3(x, v * HEIGHT, z)), 2, 0.16, 12);
      const mat = strandMaterial(hex, { glow: 1.3, flow: 0.5, density: 10, base: 0.9 });
      mat.u.progress.value = 0;
      mat.u.head.value = 1;
      const mesh = new ctx.THREE.Mesh(geo, mat.material);
      L.group.add(mesh);
      bag.el({ remove: () => { L.group.remove(mesh); geo.dispose(); mat.material.dispose(); } });
      bag.to(mat.u.progress, { value: 1, duration: 2.2 * d + 0.01, delay: 0.8 * d + i * 0.4 * d, ease: 'power3.out' });
      bag.label(L.world([x + 0.5, v * HEIGHT + 0.4, z]), `every moment ${Math.round(v * 100)}%`, { cls: `tag3d ${m.startsWith('MP') ? 'mp' : 'sp'}`, anchor: 'left' });
      if (!instant) ctx.audio.sfx('rise', L.world([x, v * HEIGHT, z]), { deg: 4 + i * 2, oct: 4, delay: 0.8 + i * 0.4 });
    });
    ctx.hud.panel(readout([
      { label: 'paper', value: `<span class="sp">${Math.round(N(ctx, 'paperBRSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'paperBRMPILPqNine') * 100)}%</span>` },
      { label: 'pairs every moment', value: `<span class="sp">${Math.round(N(ctx, 'sensBRPerSlotSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'sensBRPerSlotMPILPqNine') * 100)}%</span>` },
      { label: 'our main reading', value: `<span class="sp">${Math.round(N(ctx, 'brSPILPqNine') * 100)}%</span> / <span class="mp">${Math.round(N(ctx, 'brMPILPqNine') * 100)}%</span>` },
    ], 'best-possible planner, one route / split, q = 0.9'));
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const L = ctx.world.get('landscape');
    if (L) for (const m of Object.keys(L.ribbons)) L.emphasize(m, 1);
    bag.dispose();
  },
};
