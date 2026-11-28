/**
 * Scene 9, the spare seat. One road, six seats. The quick planner's polite rule lets one request
 * take at most half; the saved seats glow green; the buzzer sounds and they dissolve unused.
 * Our prediction (written first) and the surprise, with the 30-run numbers.
 */
import { makeBag, N, countTo, pct, pieces, pinNumber } from './common.js';
import { makeCity, makeRoad, makeBeads, makeArc, makeDust, PALETTE } from '../world/kit.js';

let bag = null;
const ORIGIN = [0, 0, 17];
const SEATS = 6;

/**
 * Build the one-road set (made fresh each visit).
 * @param {object} ctx Talk context.
 * @returns {object} The set.
 */
function buildSet(ctx) {
  const THREE = ctx.THREE;
  const group = bag.add(new THREE.Group());
  group.position.set(...ORIGIN);
  const A = new THREE.Vector3(-5, 0, 0); const B = new THREE.Vector3(5, 0, 0);
  const a = makeCity(A, 0.7); const b = makeCity(B, 0.7);
  group.add(a.group, b.group);
  const road = makeRoad(A, B, { radius: 0.05 });
  group.add(road.mesh);
  const slots = Array.from({ length: SEATS }, (_, k) => A.clone().lerp(B, 0.2 + k * 0.12).add(new THREE.Vector3(0, 0.25, 0)));
  const seats = makeBeads(SEATS, { radius: 0.22, glow: 1.8 });
  group.add(seats.mesh);
  slots.forEach((p, k) => seats.set(k, p, 1, PALETTE.gold));
  const dust = makeDust(240, PALETTE.ext, { size: 3, glow: 1.4 });
  group.add(dust.points);
  return { group, A, B, a, b, slots, seats, dust };
}

/**
 * Dissolve seats into rising dust.
 * @param {object} ctx Talk context.
 * @param {object} set The set.
 * @param {number[]} which Seat indices.
 */
function evaporate(ctx, set, which) {
  const parts = [];
  which.forEach((k) => {
    for (let i = 0; i < 40; i++) parts.push({ p: set.slots[k].clone(), v: new ctx.THREE.Vector3((Math.random() - 0.5) * 1.2, Math.random() * 1.5 + 0.4, (Math.random() - 0.5) * 1.2), life: 1.6 + Math.random() * 1.4 });
    const s = { k: 1 };
    bag.to(s, { k: 0, duration: 0.7, onUpdate: () => set.seats.set(k, set.slots[k], s.k, PALETTE.ext) });
  });
  const max = 3;
  bag.tick((dt) => {
    parts.forEach((pt, i) => {
      pt.life -= dt; pt.v.y += dt * 0.3; pt.p.addScaledVector(pt.v, dt);
      set.dust.pos[i * 3] = pt.p.x; set.dust.pos[i * 3 + 1] = pt.p.y; set.dust.pos[i * 3 + 2] = pt.p.z;
      set.dust.alpha[i] = Math.max(0, Math.min(1, pt.life / max));
    });
    set.dust.commit();
  });
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    pieces(ctx, []);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    ctx.rails.fly([ORIGIN[0] + 0.5, ORIGIN[1] + 6, ORIGIN[2] + 16], [ORIGIN[0], 1.9, ORIGIN[2]], { duration: instant ? 0 : 3, lift: 5 });
  },

  async play(ctx, step, { instant }) {
    const THREE = ctx.THREE;
    const d = instant ? 0 : 1;
    // The set is rebuilt for each step (it is step-scoped), so Back and Next always start clean.
    const set = buildSet(ctx);
    const W = (v) => set.group.localToWorld(v.clone());
    const arc = makeArc([set.A, set.B], PALETTE.mp, { lift: 1.2, radius: 0.09 });
    set.group.add(arc.mesh);
    arc.u.progress.value = 0;
    if (step === 0) {
      ctx.audio.chord('s9');
      if (!(await bag.wait(1.0 * d))) return;
      set.a.u.emitColor.value.set(PALETTE.mp);
      bag.fromTo(set.a.u.emit, { value: 1.4 }, { value: 0, duration: 1 });
      bag.to(arc.u.progress, { value: 1, duration: 1.2 * d + 0.01 });
      for (let k = 0; k < 3; k++) set.seats.set(k, set.slots[k], 0.9, PALETTE.mp);
      ctx.audio.sfx('served', W(set.A), { voice: 'mp', deg: 0 });
      if (!(await bag.wait(1.4 * d))) return;
      for (let k = 3; k < SEATS; k++) set.seats.set(k, set.slots[k], 1.1, PALETTE.ext);
      ctx.audio.sfx('rise', W(set.B), { deg: 3, oct: 5 });
      bag.label(W(set.slots[1]).add(new THREE.Vector3(0, 1.1, 0)), 'taken: at most half', { cls: 'tag3d mp' });
      bag.label(W(set.slots[4]).add(new THREE.Vector3(0, 1.1, 0)), 'saved for others', { cls: 'tag3d ext' });
      ctx.hud.panel('');
      return;
    }
    arc.u.progress.value = 1;
    for (let k = 0; k < 3; k++) set.seats.set(k, set.slots[k], 0.9, PALETTE.mp);
    for (let k = 3; k < SEATS; k++) set.seats.set(k, set.slots[k], 1.1, PALETTE.ext);
    if (step === 1) {
      pinNumber(bag, W(set.A).add(new THREE.Vector3(0, 2.4, 0)), { who: 'with the rule', value: pct(N(ctx, 'brMPHeuqFive')), unit: 'turned away', cls: 'mp' });
      const after = pinNumber(bag, W(set.B).add(new THREE.Vector3(0, 2.4, 0)), { who: 'rule off on the last chance', value: pct(N(ctx, 'brMPHeuqFive')), unit: `turned away. Predicted cut: at least ${ctx.story.num.extThreshold}. Measured: ${ctx.story.num.extDiffqFive}, ${ctx.story.num.extVerdict}`, cls: 'ext' });
      if (!(await bag.wait(1.2 * d))) return;
      countTo(bag, after.el.querySelector('.bignum'), N(ctx, 'brMPHeuqFive'), N(ctx, 'brMPHeuDeadqFive'), { duration: 1.6 * d + 0.01, fmt: pct });
      if (!instant) ctx.audio.sfx('answer');
      return;
    }
    // Step 2: the buzzer, the saved seats vanish, and the bigger surprise.
    ctx.hud.panel('');
    bag.label(W(set.slots[4]).add(new THREE.Vector3(0, 1.1, 0)), 'saved for others', { cls: 'tag3d ext' });
    if (!(await bag.wait(1.2 * d))) return;
    ctx.audio.sfx('buzzer');
    ctx.audio.hush();
    if (!(await bag.wait(0.25 * d))) return;
    evaporate(ctx, set, [3, 4, 5]);
    ctx.audio.sfx('evaporate', W(set.B));
    bag.label(W(set.slots[4]).add(new THREE.Vector3(0, -0.9, 0)), 'mostly unused, gone at the buzzer', { cls: 'tag3d fail' });
    if (!(await bag.wait(2.4 * d))) return;
    ctx.audio.chord('resolve');
    pinNumber(bag, W(set.A).add(new THREE.Vector3(0, 2.4, 0)), { who: 'with the rule', value: pct(N(ctx, 'brMPHeuqFive')), unit: 'turned away', cls: 'mp' });
    const done = pinNumber(bag, W(set.B).add(new THREE.Vector3(0, 2.4, 0)), { who: 'no spare seat for anyone', value: pct(N(ctx, 'brMPHeuqFive')), unit: `turned away, closes ${pct(N(ctx, 'extGapDoneqFive'))} of the gap`, cls: 'ext' });
    countTo(bag, done.el.querySelector('.bignum'), N(ctx, 'brMPHeuqFive'), N(ctx, 'brMPHeuDoneqFive'), { duration: 2 * d + 0.01, fmt: pct });
  },

  unmount(ctx) {
    ctx.hud.panel('');
    bag.dispose();
  },
};
