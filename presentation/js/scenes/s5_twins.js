/**
 * Scene 5, same dice, two worlds. Two copies of the grid replay one real run from our results
 * (seed 0, q = 0.5, quick planner): the same requests and the same seats every round. Left world:
 * one route per request. Right world: split allowed. Every placed pair plays a note (same request,
 * same pitch, in both worlds); every request lost for good makes an off-key thud. Counters sit
 * under each world; the 30-run result rises above them at the end.
 */
import { makeBag, N, countTo, pieces, pinNumber } from './common.js';
import { createGrid } from '../world/grid.js';
import { PALETTE } from '../world/kit.js';
import { computeFates, countersAt, statusAt, requestMap } from '../../../quantumlab/js/arena-model.js';

let bag = null;
const RUN = '0.5/0';
const SPACING = 4;

/** @param {object} ctx Talk context. @returns {{sp: object, mp: object}} The two worlds. */
function twins(ctx) {
  return ctx.keep('twins', () => ({
    sp: createGrid(ctx, { origin: [-8.5, 0, 34], spacing: SPACING }),
    mp: createGrid(ctx, { origin: [8.5, 0, 34], spacing: SPACING }),
  }));
}

/**
 * Replay one window in one world: each placement as an arc, seats used, and a note.
 * @param {object} ctx Talk context.
 * @param {object} grid World.
 * @param {object} win Trace window.
 * @param {'sp'|'mp'} voice Which voice.
 * @param {number} spread Seconds over which placements are spread.
 */
function playWindow(ctx, grid, win, voice, spread) {
  const hex = voice === 'sp' ? PALETTE.sp : PALETTE.mp;
  const n = win.allocations.length;
  win.allocations.forEach((alloc, k) => {
    bag.wait(n > 1 ? (k / n) * spread : 0).then((alive) => {
      if (!alive) return;
      alloc.paths.forEach((p, j) => {
        const arc = grid.arc(p.nodes, hex, { lift: 0.75 + j * 0.45, radius: 0.05 + 0.012 * p.pairs, duration: 0.45, glow: voice === 'mp' ? 0.85 : 1.35 });
        for (let i = 0; i + 1 < p.nodes.length; i++) grid.takeSeats(`${p.nodes[i]}-${p.nodes[i + 1]}`, p.pairs, hex);
        // One note per delivered pair, so both worlds sound the same amount per served request.
        const at = grid.worldPos(p.nodes[Math.floor(p.nodes.length / 2)]);
        for (let q = 0; q < p.pairs; q++) ctx.audio.sfx('served', at, { voice, deg: (alloc.request % 7) + j * 2 + q, vel: 0.7, delay: q * 0.07 });
        bag.wait(spread + 0.5).then((ok) => ok && arc.fade(0.4));
      });
    });
  });
}

/**
 * Counter block under one world.
 * @param {string} cls Color class.
 * @param {number} w Round shown (1-based).
 * @param {number} W Rounds.
 * @param {{served: number, blocked: number}} c Counts.
 * @returns {string} HTML.
 */
function counterHtml(w, W, a, b) {
  return `<div class="pin board"><p class="who gold">round ${w} of ${W}</p>
    <div class="board-grid"><span></span><span class="h sp">one route</span><span class="h mp">split</span>
    <span class="k">served</span><b class="sp">${a.served}</b><b class="mp">${b.served}</b>
    <span class="k">turned away</span><b class="sp">${a.blocked}</b><b class="mp">${b.blocked}</b></div></div>`;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { sp, mp } = twins(ctx);
    pieces(ctx, ['twins']);
    sp.reset(); mp.reset();
    ctx.rails.fly([0, 19, 61], [0, -1.2, 33], { duration: instant ? 0 : 3.2, lift: 4 });
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    await Promise.all([sp.build(instant, false), mp.build(instant, false)]);
    bag.label(sp.group.localToWorld(new ctx.THREE.Vector3(0, 0.2, -SPACING * 1.7)), 'one route', { cls: 'tag3d sp big' });
    bag.label(mp.group.localToWorld(new ctx.THREE.Vector3(0, 0.2, -SPACING * 1.7)), 'split allowed', { cls: 'tag3d mp big' });
  },

  async play(ctx, step, { instant }) {
    const { sp, mp } = twins(ctx);
    const current = bag.token();
    let arena;
    try { arena = await ctx.arena(); } catch (e) {
      ctx.hud.panel('<div class="readout"><p class="label" style="color:var(--fail)">The replay data did not load. Step back and forward to retry.</p></div>');
      return;
    }
    if (!current()) return;
    const run = arena.runs[RUN];
    const tSP = run.traces['SP-Heu'];
    const tMP = run.traces['MP-Heu'];
    const fSP = computeFates(run, tSP);
    const fMP = computeFates(run, tMP);
    const W = tSP.windows.length;
    const center = new ctx.THREE.Vector3(0, 0.6, 34);
    if (step === 0) {
      sp.setSeats(run.capacity[0]); mp.setSeats(run.capacity[0]);
      if (!instant) ctx.audio.sfx('pairSplit');
      bag.label(center, '<div class="pin"><p class="small">same requests<br>same seats</p></div>', { cls: 'pinwrap' });
      return;
    }
    const zero = { served: 0, blocked: 0 };
    const board = bag.label(center, counterHtml(0, W, zero, zero), { cls: 'pinwrap' });
    const show = (w) => board.set(counterHtml(w + 1, W, countersAt(fSP, w), countersAt(fMP, w)));
    if (step === 2 || instant) {
      show(W - 1);
      sp.setSeats({}); mp.setSeats({});
      if (step === 2) {
        board.remove();
        const a = pinNumber(bag, new ctx.THREE.Vector3(0, 5.2, 34), { who: 'one route', value: '0%', unit: `turned away, ${ctx.story.num.seedsPartA} runs`, cls: 'sp' });
        const b = pinNumber(bag, new ctx.THREE.Vector3(0, -1.0, 34), { who: 'split', value: '0%', unit: `turned away, ${ctx.story.num.seedsPartA} runs`, cls: 'mp' });
        countTo(bag, a.el.querySelector('.bignum'), 0, Math.round(N(ctx, 'brSPHeuqFive') * 100), { duration: instant ? 0.01 : 1.8, fmt: (v) => `${Math.round(v)}%` });
        countTo(bag, b.el.querySelector('.bignum'), 0, Math.round(N(ctx, 'brMPHeuqFive') * 100), { duration: instant ? 0.01 : 1.8, fmt: (v) => `${Math.round(v)}%` });
        ctx.audio.chord('s5');
      }
      return;
    }
    // Step 1: replay all rounds with the music generated from the traces. One real request is
    // followed: turned away on one route, served when split (the first such request in the run).
    const ROUND = 2.1;
    const reqs = requestMap(run);
    const star = run.requests.map((r) => r[0]).find((id) => fMP.get(id).servedWindow !== null && fSP.get(id).servedWindow === null && fSP.get(id).lastPending !== null);
    const starReq = star !== undefined ? reqs.get(star) : null;
    for (let w = 0; w < W; w++) {
      if (!current()) return;
      sp.setSeats(run.capacity[w]); mp.setSeats(run.capacity[w]);
      ctx.audio.sfx('tick', null, { vel: 0.4 });
      playWindow(ctx, sp, tSP.windows[w], 'sp', ROUND * 0.55);
      playWindow(ctx, mp, tMP.windows[w], 'mp', ROUND * 0.55);
      for (const [world, fates, voice] of [[sp, fSP, 'sp'], [mp, fMP, 'mp']]) {
        for (const r of run.requests) {
          if (statusAt(fates.get(r[0]), w) === 'blocked-now') {
            bag.wait(ROUND * 0.7).then((ok) => {
              if (!ok) return;
              world.pulse(r[1], PALETTE.fail);
              ctx.audio.sfx('blocked', world.worldPos(r[1]), { voice });
            });
          }
        }
      }
      if (starReq) {
        if (fMP.get(star).servedWindow === w) bag.wait(ROUND * 0.4).then((ok) => { if (!ok) return; mp.pulse(starReq.s, 0xffffff); bag.label(mp.worldPos(starReq.s).add(new ctx.THREE.Vector3(0, 1.4, 0)), `request ${star}: served`, { cls: 'tag3d mp' }); });
        if (fSP.get(star).lastPending === w) bag.wait(ROUND * 0.7).then((ok) => { if (!ok) return; bag.label(sp.worldPos(starReq.s).add(new ctx.THREE.Vector3(0, 1.4, 0)), `request ${star}: turned away`, { cls: 'tag3d fail' }); });
      }
      bag.wait(ROUND * 0.75).then((ok) => ok && show(w));
      if (!(await bag.wait(ROUND))) return;
      sp.clearSeats({ dust: false }); mp.clearSeats({ dust: false });
    }
    show(W - 1);
  },

  unmount(ctx) {
    const t = ctx.world.get('twins');
    if (t) { t.sp.reset(); t.mp.reset(); }
    bag.dispose();
  },
};
