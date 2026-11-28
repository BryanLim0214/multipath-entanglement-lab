/**
 * Chapter 4, Part A: same dice, two worlds (s4). Two hologram copies of the network on the table
 * replay one real run from our results (seed 0, q = 0.5, quick planner): the same requests and the
 * same seats every round. Left: one route per request. Right: split allowed. Every delivered pair
 * plays a note; every request lost for good thuds. The hero request is marked in gold in both.
 */
import { makeBag, N, countTo, pinNumber } from '../scenes/common.js';
import { computeFates, countersAt, statusAt } from '../../../quantumlab/js/arena-model.js';
import { show, W, THREE, PALETTE, HERO_GOLD, TABLE, SHOTS } from './world2.js';

let bag = null;

/**
 * Replay one window in one world: each placement as an arc, seats used, and a note per pair.
 * @param {object} ctx Talk context. @param {object} grid World. @param {object} win Trace window.
 * @param {'sp'|'mp'} voice Voice. @param {number} spread Seconds. @param {number} heroId Hero.
 */
function playWindow(ctx, grid, win, voice, spread, heroId) {
  const hex = voice === 'sp' ? PALETTE.sp : PALETTE.mp;
  const n = win.allocations.length;
  win.allocations.forEach((alloc, k) => {
    bag.wait(n > 1 ? (k / n) * spread : 0).then((alive) => {
      if (!alive) return;
      const isHero = alloc.request === heroId;
      alloc.paths.forEach((p, j) => {
        const arc = grid.arc(p.nodes, isHero ? HERO_GOLD : hex, { lift: 0.75 + j * 0.45, radius: (0.05 + 0.012 * p.pairs) * (isHero ? 1.6 : 1), duration: 0.45, glow: isHero ? 1.8 : voice === 'mp' ? 0.85 : 1.35 });
        for (let i = 0; i + 1 < p.nodes.length; i++) grid.takeSeats(`${p.nodes[i]}-${p.nodes[i + 1]}`, p.pairs, hex);
        const at = grid.worldPos(p.nodes[Math.floor(p.nodes.length / 2)]);
        for (let q = 0; q < p.pairs; q++) ctx.audio.sfx('served', at, { voice, deg: (alloc.request % 7) + j * 2 + q, vel: 0.7, delay: q * 0.07 });
        bag.wait(spread + (isHero ? 3.5 : 0.5)).then((ok) => ok && arc.fade(0.4));
      });
      if (isHero) ctx.audio.sfx('hero', grid.worldPos(alloc.paths[0].nodes[0]), { delay: 0.3 });
    });
  });
}

/** Score board between the two worlds. @returns {string} HTML. */
function counterHtml(w, Wn, a, b) {
  return `<div class="pin board"><p class="who gold">round ${w} of ${Wn}</p>
    <div class="board-grid"><span></span><span class="h sp">one route</span><span class="h mp">split</span>
    <span class="k">served</span><b class="sp">${a.served}</b><b class="mp">${b.served}</b>
    <span class="k">turned away</span><b class="sp">${a.blocked}</b><b class="mp">${b.blocked}</b></div></div>`;
}

/**
 * The hero's start town marked in both worlds with a gold label.
 * @param {object} ctx Talk context. @param {object} grid World. @param {string} text Label.
 * @param {string} cls Class. @returns {object} Label.
 */
const heroTag = (ctx, grid, text, cls) => bag.label(grid.worldPos(ctx.story.hero.from).add(new THREE.Vector3(0, 0.9, 0)), text, { cls: `tag3d ${cls}` });

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { twins, table } = W(ctx);
    show(ctx, ['basin', 'table', 'twins']);
    table.setVisible(true);
    twins.sp.reset(); twins.mp.reset();
    const shot = SHOTS.table(ctx, 9.2);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    ctx.rails.fly(shot.pos, shot.look, { duration: instant ? 0 : 3.2, lift: 4 });
    await Promise.all([twins.sp.build(instant, false), twins.mp.build(instant, false)]);
  },

  async play(ctx, step, { instant }) {
    const { twins } = W(ctx);
    const { sp, mp } = twins;
    const current = bag.token();
    const h = ctx.story.hero;
    let arena;
    try { arena = await ctx.arena(); } catch (e) {
      ctx.hud.panel('<div class="readout"><p class="label" style="color:var(--fail)">The replay data did not load. Step back and forward to retry.</p></div>');
      return;
    }
    if (!current()) return;
    const run = arena.runs[h.run];
    const tSP = run.traces['SP-Heu']; const tMP = run.traces['MP-Heu'];
    const fSP = computeFates(run, tSP); const fMP = computeFates(run, tMP);
    const Wn = tSP.windows.length;
    const center = new THREE.Vector3(TABLE.x, TABLE.y + 0.9, TABLE.z + 4.2);
    if (step !== 1 || instant) { const shot = SHOTS.table(ctx, 9.2); ctx.rails.fly(shot.pos, shot.look, { duration: instant ? 0 : 2.2, lift: 1 }); }
    if (step < 2) {
      bag.label(sp.group.localToWorld(new THREE.Vector3(0, 0.6, -sp.S * 1.75)), 'one route', { cls: 'tag3d sp big' });
      bag.label(mp.group.localToWorld(new THREE.Vector3(0, 0.6, -mp.S * 1.75)), 'split allowed', { cls: 'tag3d mp big' });
    }
    if (step === 0) {
      sp.setSeats(run.capacity[0]); mp.setSeats(run.capacity[0]);
      if (!instant) ctx.audio.sfx('pairSplit');
      bag.label(center, '<div class="pin"><p class="small">same requests<br>same seats</p></div>', { cls: 'pinwrap' });
      heroTag(ctx, sp, `request ${h.id}`, 'gold'); heroTag(ctx, mp, `request ${h.id}`, 'gold');
      return;
    }
    const zero = { served: 0, blocked: 0 };
    const board = bag.label(center, counterHtml(0, Wn, zero, zero), { cls: 'pinwrap' });
    const showBoard = (w) => board.set(counterHtml(w + 1, Wn, countersAt(fSP, w), countersAt(fMP, w)));
    if (step === 2 || instant) {
      showBoard(Wn - 1);
      sp.setSeats({}); mp.setSeats({});
      heroTag(ctx, sp, `request ${h.id}: turned away`, 'fail');
      heroTag(ctx, mp, `request ${h.id}: served in round ${h.fate['MP-Heu'].served_round}`, 'gold');
      if (step === 2) {
        board.remove();
        const a = pinNumber(bag, sp.group.localToWorld(new THREE.Vector3(0, 3.6, 0)), { who: 'one route', value: '0%', unit: `turned away, ${ctx.story.num.seedsPartA} nights<br>this night: ${h.turned_away_in_run['SP-Heu']} of ${h.requests_in_run}`, cls: 'sp' });
        const b = pinNumber(bag, mp.group.localToWorld(new THREE.Vector3(0, 3.6, 0)), { who: 'split', value: '0%', unit: `turned away, ${ctx.story.num.seedsPartA} nights<br>this night: ${h.turned_away_in_run['MP-Heu']} of ${h.requests_in_run}`, cls: 'mp' });
        countTo(bag, a.el.querySelector('.bignum'), 0, Math.round(N(ctx, 'brSPHeuqFive') * 100), { duration: instant ? 0.01 : 1.8, fmt: (v) => `${Math.round(v)}%` });
        countTo(bag, b.el.querySelector('.bignum'), 0, Math.round(N(ctx, 'brMPHeuqFive') * 100), { duration: instant ? 0.01 : 1.8, fmt: (v) => `${Math.round(v)}%` });
        ctx.audio.chord('s5');
      }
      return;
    }
    // Step 1: replay every round with the music generated from the traces.
    const ROUND = 2.1;
    const fromMP = mp.worldPos(h.from);
    heroTag(ctx, sp, `request ${h.id}`, 'gold'); heroTag(ctx, mp, `request ${h.id}`, 'gold');
    for (let w = 0; w < Wn; w++) {
      if (!current()) return;
      sp.setSeats(run.capacity[w]); mp.setSeats(run.capacity[w]);
      ctx.audio.sfx('tick', null, { vel: 0.4 });
      playWindow(ctx, sp, tSP.windows[w], 'sp', ROUND * 0.55, h.id);
      playWindow(ctx, mp, tMP.windows[w], 'mp', ROUND * 0.55, h.id);
      for (const [world, fates, voice] of [[sp, fSP, 'sp'], [mp, fMP, 'mp']]) {
        for (const r of run.requests) {
          if (statusAt(fates.get(r[0]), w) !== 'blocked-now') continue;
          bag.wait(ROUND * 0.7).then((ok) => {
            if (!ok) return;
            world.pulse(r[1], PALETTE.fail);
            ctx.audio.sfx('blocked', world.worldPos(r[1]), { voice });
          });
        }
      }
      // Waiting rounds: the hero's town pulses gold in both worlds while it still waits.
      const waiting = w + 1 >= h.fate['SP-Heu'].first_round && w + 1 <= h.fate['SP-Heu'].last_round;
      if (waiting) { sp.pulse(h.from, HERO_GOLD, { ring: false }); if (fMP.get(h.id).servedWindow === null || fMP.get(h.id).servedWindow >= w) mp.pulse(h.from, HERO_GOLD, { ring: false }); }
      if (fMP.get(h.id).servedWindow === w) {
        bag.wait(ROUND * 0.45).then((ok) => { if (ok) heroTag(ctx, mp, `request ${h.id}: served`, 'gold'); });
        if (!instant) {
          const close = mp.group.localToWorld(new THREE.Vector3(2.5, 6.5, 9.5));
          ctx.rails.fly(close.toArray(), fromMP.toArray(), { duration: 2.2, lift: 0.5, drift: 0.05 });
        }
      }
      if (fSP.get(h.id).lastPending === w) bag.wait(ROUND * 0.7).then((ok) => { if (ok) heroTag(ctx, sp, `request ${h.id}: turned away`, 'fail'); });
      bag.wait(ROUND * 0.75).then((ok) => ok && showBoard(w));
      if (!(await bag.wait(ROUND))) return;
      sp.clearSeats({ dust: false }); mp.clearSeats({ dust: false });
      if (w === fMP.get(h.id).servedWindow + 1) {
        const shot = SHOTS.table(ctx, 9.2);
        ctx.rails.fly(shot.pos, shot.look, { duration: 2.4, lift: 1 });
      }
    }
    showBoard(Wn - 1);
  },

  unmount(ctx) {
    const t = W(ctx).twins;
    if (t) { t.sp.reset(); t.mp.reset(); }
    ctx.hud.panel('');
    bag.dispose();
  },
};
