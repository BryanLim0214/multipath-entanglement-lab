/**
 * Scene 3, the question. One request crosses the grid on one route (vermillion), then split over
 * two roads that share no stretch (blue). Then the paper's claim as one hundred requests per side.
 */
import { makeBag, N, countTo, pieces, pinNumber } from './common.js';
import { mainGrid } from './s2_world.js';
import { makeBeads, PALETTE } from '../world/kit.js';

let bag = null;

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const grid = mainGrid(ctx);
    pieces(ctx, ['grid']);
    grid.reset();
    grid.build(true);
    if (instant) ctx.rails.cut([9, 12, 16], [0, 0, 0]);
  },

  async play(ctx, step, { instant }) {
    const grid = mainGrid(ctx);
    const THREE = ctx.THREE;
    const d = instant ? 0 : 1;
    grid.reset();
    grid.build(true);
    if (step === 0) {
      grid.setVisible(true);
      ctx.rails.fly([9, 12, 16], [0, 0, 0], { duration: 2.4 * d, lift: 2 });
      grid.pulse(7, 0xffffff); grid.pulse(3, 0xffffff);
      bag.label(grid.worldPos(7).add(new THREE.Vector3(0, 1.2, 0)), 'from', { cls: 'tag3d' });
      bag.label(grid.worldPos(3).add(new THREE.Vector3(0, 1.2, 0)), 'to', { cls: 'tag3d' });
      if (!(await bag.wait(1.2 * d))) return;
      const one = grid.arc([7, 4, 1, 2, 3], PALETTE.sp, { lift: 1.1, duration: 1.6 * d + 0.01, instant });
      ctx.audio.sfx('served', grid.worldPos(1), { voice: 'sp', deg: 0 });
      const tag = bag.label(grid.worldPos(1).add(new THREE.Vector3(-1.2, 2.2, 0)), 'one route', { cls: 'tag3d sp big' });
      if (!(await bag.wait(3.2 * d))) return;
      one.fade(0.6);
      tag.remove();
      grid.arc([7, 4, 5, 2, 3], PALETTE.mp, { lift: 1.1, duration: 1.6 * d + 0.01, instant });
      grid.arc([7, 8, 9, 6, 3], PALETTE.mp, { lift: 1.5, duration: 1.6 * d + 0.01, instant });
      ctx.audio.sfx('served', grid.worldPos(5), { voice: 'mp', deg: 0 });
      ctx.audio.sfx('served', grid.worldPos(9), { voice: 'mp', deg: 3, delay: 0.33 });
      bag.label(grid.worldPos(9).add(new THREE.Vector3(1.6, 2.4, 0)), 'split', { cls: 'tag3d mp big' });
      return;
    }
    // Step 1: the paper's claim, as 100 requests per side, floating in front of the grid.
    grid.setVisible(false);
    ctx.rails.fly([0, 3.4, 21.5], [0, 2.9, 3], { duration: 2.2 * d, lift: 1.5 });
    const tokens = makeBeads(200, { radius: 0.13, glow: 1.4 });
    bag.add(tokens.mesh);
    const pos = (side, i) => new THREE.Vector3((side < 0 ? 1.6 : 7.4) + ((i % 10) - 4.5) * 0.48, 0.6 + Math.floor(i / 10) * 0.48, 3);
    for (let i = 0; i < 100; i++) { tokens.set(i, pos(-1, i), 1, PALETTE.sp); tokens.set(100 + i, pos(1, i), 1, PALETTE.mp); }
    const spAway = Math.round(N(ctx, 'paperBRSPILPqNine') * 100);
    const mpAway = Math.round(N(ctx, 'paperBRMPILPqNine') * 100);
    const lSP = pinNumber(bag, new THREE.Vector3(1.6, 5.6, 3), { who: 'paper, one route', value: '0%', unit: 'turned away at q = 0.9', cls: 'sp' });
    const lMP = pinNumber(bag, new THREE.Vector3(7.4, 5.6, 3), { who: 'paper, split', value: '0%', unit: 'turned away at q = 0.9', cls: 'mp' });
    const drop = (base, k, side) => {
      const i = base + 99 - k;
      const from = pos(side, 99 - k);
      const st = { t: 0 };
      bag.to(st, {
        t: 1, duration: 0.9 * d + 0.01, delay: k * 0.045 * d, ease: 'power2.in',
        onStart: () => { if (k % 6 === 0) ctx.audio.sfx('blocked', from, { voice: side < 0 ? 'sp' : 'mp' }); },
        onUpdate: () => tokens.set(i, from.clone().add(new THREE.Vector3(0, -3.2 * st.t, 1.2 * st.t)), 1 - st.t * 0.65, 0x4a4038),
      });
    };
    if (!(await bag.wait(0.8 * d))) return;
    for (let k = 0; k < spAway; k++) drop(0, k, -1);
    for (let k = 0; k < mpAway; k++) drop(100, k, 1);
    countTo(bag, lSP.el.querySelector('.bignum'), 0, spAway, { duration: spAway * 0.045 * d + 0.9, fmt: (v) => `${Math.round(v)}%` });
    countTo(bag, lMP.el.querySelector('.bignum'), 0, mpAway, { duration: mpAway * 0.045 * d + 0.9, fmt: (v) => `${Math.round(v)}%` });
  },

  unmount(ctx) {
    mainGrid(ctx).reset();
    bag.dispose();
  },
};
