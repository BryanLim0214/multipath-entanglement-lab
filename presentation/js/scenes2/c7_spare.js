/**
 * Chapter 7, Part C, our extension: the spare seat (s7). Back in the world, low over one highway
 * on the hero's route: three seats taken, three saved and glowing green. Our prediction card shows
 * that the guess was committed before the first result. The second twist: letterbox, the buzzer,
 * the saved seats dissolve unused (our best guess why, ghosted), silence, and in the replay with
 * the rule off the hero gets through on one route.
 */
import { makeBag, N, countTo, pct } from '../scenes/common.js';
import { makeDust } from '../world/kit.js';
import { show, W, THREE, PALETTE, HERO_GOLD, heroRoutes, awayPose } from './world2.js';
import { townTags } from './c1_world.js';

let bag = null;
const ROAD = '5-6';

/**
 * The low shot along the highway, seats in the middle ground.
 * @param {object} grid World grid. @returns {{pos: number[], look: number[]}} Pose.
 */
function roadShot(grid) {
  const road = grid.road(ROAD);
  const m = road.curve.getPointAt(0.5);
  return { pos: [m.x - 2.5, m.y + 3.6, m.z + 9.5], look: [m.x + 0.4, m.y + 0.5, m.z] };
}

/**
 * The prediction card for the side panel: the guess was committed before the first result.
 * @param {object} num Story numbers. @returns {string} HTML.
 */
function predictionCard(num) {
  return `<div class="readout predict-card"><p class="label ext">the prediction, written first</p>
    <p class="when"><span>guess committed</span><b>${num.predictionWhen}</b><code>${num.predictionHash}</code></p>
    <p class="when"><span>first result</span><b>${num.firstResultWhen}</b><code>${num.firstResultHash}</code></p>
    <p class="caption">Break the rule only on a request's last chance: at least ${num.extThreshold} fewer turned away.</p></div>`;
}

/**
 * A big before-and-after number for the side panel.
 * @param {string} who Label. @param {string} unit Caption. @returns {string} HTML.
 */
function bigNumber(who, unit) {
  return `<div class="readout big-after"><p class="label ext">${who}</p><p class="bignum ext" data-n>0%</p><p class="caption">${unit}</p></div>`;
}

/**
 * Dissolve seats into rising green dust.
 * @param {object} ctx Talk context. @param {THREE.Vector3[]} at Seat positions.
 */
function evaporate(ctx, at) {
  const dust = makeDust(240, PALETTE.ext, { size: 3, glow: 1.4 });
  bag.add(dust.points);
  const parts = [];
  at.forEach((p0) => { for (let i = 0; i < 60; i++) parts.push({ p: p0.clone(), v: new THREE.Vector3((Math.random() - 0.5) * 1.4, Math.random() * 1.8 + 0.5, (Math.random() - 0.5) * 1.4), life: 1.8 + Math.random() * 1.6 }); });
  bag.tick((dt) => {
    parts.forEach((pt, i) => {
      pt.life -= dt; pt.v.y += dt * 0.3; pt.p.addScaledVector(pt.v, dt);
      dust.pos[i * 3] = pt.p.x; dust.pos[i * 3 + 1] = pt.p.y; dust.pos[i * 3 + 2] = pt.p.z;
      dust.alpha[i] = Math.max(0, Math.min(1, pt.life / 3));
    });
    dust.commit();
  });
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { grid, hero } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero']);
    grid.reset(); grid.build(true);
    hero.raise(0);
    ctx.audio.night(true);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3.4 });
    const p = roadShot(grid);
    ctx.rails.fly(p.pos, p.look, { duration: instant ? 0 : 3.6, lift: 10 });
  },

  async play(ctx, step, { instant }) {
    const { grid, basin } = W(ctx);
    const h = ctx.story.hero;
    const d = instant ? 0 : 1;
    const road = grid.road(ROAD);
    const seatAt = (k) => grid.group.localToWorld(road.slots[k].clone());
    grid.reset();
    townTags(ctx, bag);
    if (step < 2 || instant) { const p = roadShot(grid); ctx.rails.fly(p.pos, p.look, { duration: instant ? 0 : 2, lift: 1 }); }
    // Six seats on the highway: three taken by one request, three saved and glowing green.
    const fill = () => { grid.setSeats({ [ROAD]: 6 }, { hex: PALETTE.ext }); grid.takeSeats(ROAD, 3, PALETTE.mp); };
    ctx.look.set({ dof: true, focus: 10, bokeh: 1.2 }, { instant });
    if (W(ctx).props) W(ctx).props.receiver.wave(false);
    if (step < 2) ctx.audio.chord('s9');
    if (step === 0) {
      if (!(await bag.wait(1.2 * d))) return;
      grid.setSeats({ [ROAD]: 6 });
      if (!(await bag.wait(0.8 * d))) return;
      fill();
      ctx.audio.sfx('served', seatAt(4), { voice: 'mp', deg: 0 });
      ctx.audio.sfx('rise', seatAt(1), { deg: 3, oct: 5, delay: 0.6 });
      bag.label(seatAt(4).add(new THREE.Vector3(0, 0.9, 0)), 'taken: at most half', { cls: 'tag3d mp' });
      bag.label(seatAt(1).add(new THREE.Vector3(0, 0.9, 0)), 'saved for others', { cls: 'tag3d ext' });
      return;
    }
    fill();
    if (step === 1) {
      const panel = ctx.hud.panel(predictionCard(ctx.story.num) + bigNumber('rule off on the last chance', `turned away (was ${pct(N(ctx, 'brMPHeuqFive'))}). Measured cut: ${ctx.story.num.extDiffqFive}, ${ctx.story.num.extVerdict}.`));
      const el = panel.querySelector('[data-n]');
      el.textContent = pct(N(ctx, 'brMPHeuqFive'));
      if (!(await bag.wait(2.4 * d))) return;
      countTo(bag, el, N(ctx, 'brMPHeuqFive'), N(ctx, 'brMPHeuDeadqFive'), { duration: 1.6 * d + 0.01, fmt: pct });
      if (!instant) ctx.audio.sfx('answer');
      return;
    }
    // Step 2, the second twist.
    if (!instant) { ctx.audio.sfx('letterbox'); }
    ctx.look.set({ letterbox: 0.1, dof: true, focus: 10, bokeh: 1.2, exposure: 0.95 }, { instant, duration: 0.9 });
    bag.label(seatAt(1).add(new THREE.Vector3(0, 0.9, 0)), 'saved for others', { cls: 'tag3d ext' });
    if (!(await bag.wait(1.6 * d))) return;
    if (!instant) { ctx.audio.sfx('buzzer'); ctx.audio.hush(); }
    if (!(await bag.wait(0.25 * d))) return;
    const saved = [0, 1, 2].map(seatAt);
    if (!instant) evaporate(ctx, saved);
    grid.clearSeats({ dust: false });
    if (!instant) ctx.audio.sfx('evaporate', saved[1]);
    if (!(await bag.wait(2.6 * d))) return;
    const panel = ctx.hud.panel(bigNumber('no spare seat for anyone', `turned away (was ${pct(N(ctx, 'brMPHeuqFive'))}); closes ${pct(N(ctx, 'extGapDoneqFive'))} of the gap to the best-possible planner.`)
      + '<div class="readout best-guess"><p class="label">Our best guess why (not tested separately)</p><p class="caption">The most urgent requests go first, and every seat expires when the round ends, so the saved seats mostly go unused.</p></div>');
    const el = panel.querySelector('[data-n]');
    countTo(bag, el, N(ctx, 'brMPHeuqFive'), N(ctx, 'brMPHeuDoneqFive'), { duration: 2 * d + 0.01, fmt: pct });
    if (!(await bag.wait(3.2 * d))) return;
    // In the replay with the rule off, the hero gets through on one route.
    const r = heroRoutes(ctx);
    const mid = basin.towerTop(r.noRule[1]);
    const pose = awayPose(ctx, r.noRule, 24, 7);
    ctx.rails.fly(pose.pos, pose.look, { duration: 3.4 * d, lift: 4, drift: 0.15 });
    ctx.look.set({ letterbox: 0, dof: true, focus: 25, bokeh: 1.0 }, { instant, duration: 2 });
    if (!(await bag.wait(1.8 * d))) return;
    grid.arc(r.noRule, HERO_GOLD, { lift: 1.2, radius: 0.1, duration: 1.4 * d + 0.01, instant, glow: 1.8 });
    grid.pulse(h.to, HERO_GOLD);
    if (W(ctx).props) W(ctx).props.receiver.wave(true);
    if (!instant) ctx.audio.chord('resolve');
    if (!instant) ctx.audio.sfx('hero', basin.townPos(h.to), { delay: 1.2 });
    bag.label(mid.clone().add(new THREE.Vector3(0, 2.2, 0)), `request ${h.id}: through on one route, round ${h.fate['MP-Heu-d1'].served_round} (replay with the rule off)`, { cls: 'tag3d gold' });
  },

  unmount(ctx) {
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.receiver.wave(false);
    W(ctx).grid.reset();
    bag.dispose();
  },
};
