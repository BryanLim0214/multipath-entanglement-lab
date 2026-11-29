/**
 * Scene s3, "Time, tries and waiting". The time strip (slots grouped into windows), one link making
 * short pairs by tries in two windows (unused pairs thrown away in between), request 9 waiting
 * window after window as its priority climbs, and the stack of runs with their seeds.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, PALETTE, SHOTS3, fitPose, THREE } from './world3.js';
import { begin, clearPanel, fly, leftPose, tag, anchor, showList, F, V } from './kit3.js';
import { TRAYS, STRIP, CARDS } from './layout.js';
import { escapeHtml } from '../text.js';

let bag = null;
const up = (v, y) => v.clone().add(new THREE.Vector3(0, y, 0));
// Example dice for one link in two windows (q = 0.5 means about half work; the dice decide which).
const DICE = [[true, false, true, false, false, true], [false, true, true, true, false, true]];
const MUTED = 0x34405e;

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
  },

  async play(ctx, step, { instant }) {
    const { strip, model, cards } = W3(ctx);
    const h = ctx.story.hero;
    const ok = bag.token();
    begin(ctx, instant);
    strip.reset(); model.reset(); cards.reset();
    const slotsT = V(ctx, 'slotsT'); const perW = V(ctx, 'windowSlots');

    if (step === 0) {
      show3(ctx, ['strip']);
      await fly(ctx, SHOTS3.strip(ctx), instant, { duration: 2.8 });
      if (!ok()) return;
      strip.windowLabels(true);
      tag(bag, up(strip.slotPos(1), -0.62), 'one slot');
      if (!instant) {
        for (let i = 1; i <= slotsT; i++) strip.markSlot(i, PALETTE.gold);
        if (!(await bag.wait(0.9))) return;
        for (let i = 1; i <= slotsT; i++) strip.markSlot(i, null);
      }
      strip.lightWindow(1, true, { stagger: instant ? 0 : 0.06 });
      tag(bag, up(strip.windowCenter(1), -0.62), F(ctx, '{{windowSlots}} slots = one window'), 'gold');
      tag(bag, up(strip.windowCenter(6), -0.62), F(ctx, '{{slotsT}} slots = {{windowCount}} windows'));
      return;
    }

    if (step === 1) {
      show3(ctx, ['strip', 'model']);
      const m = TRAYS.model;
      await fly(ctx, fitPose(ctx, [m.x - 0.8, 1.9, m.z - 1.1], 5.4, 2.3, 0, 24), instant, { duration: 2.6 });
      if (!ok()) return;
      strip.windowLabels(true);
      model.lightRoute([6, 5], PALETTE.mp);
      const note = up(model.link(6, 5).mid, 0.9);
      if (instant) {
        strip.lightWindow(2, true);
        model.showPairs(6, 5, DICE[1].filter(Boolean).length, { instant: true });
        tag(bag, note, `window 2: new tries, ${DICE[1].filter(Boolean).length} worked`, 'gold');
        return;
      }
      strip.lightWindow(1, true);
      const t1 = tag(bag, note, F(ctx, '{{attemptsM}} tries, each works with chance {{pct:qLow}}'), 'gold');
      const n1 = await model.flyTries(6, 5, DICE[0], { gap: 0.32 });
      if (!ok()) return;
      t1.set(escapeHtml(`window 1: ${n1} worked = ${n1} short pairs`));
      if (!(await bag.wait(1.6))) return;
      strip.setCursor(perW);
      t1.set(escapeHtml('window over: unused short pairs thrown away'));
      model.showPairs(6, 5, 0, { instant: true });
      strip.lightWindow(1, false);
      if (!(await bag.wait(1.4))) return;
      strip.setCursor(null);
      strip.lightWindow(2, true);
      t1.set(escapeHtml('window 2: fresh tries, new dice'));
      const n2 = await model.flyTries(6, 5, DICE[1], { gap: 0.32 });
      if (!ok()) return;
      t1.set(escapeHtml(`window 2: new tries, ${n2} worked`));
      return;
    }

    if (step === 2) {
      // Request 9 waits window after window; its priority climbs; the quick splitting planner serves it on its last chance.
      show3(ctx, ['strip']);
      const W = V(ctx, 'heroWindows');
      const served = h.fate['MP-Heu'].served_round;
      await fly(ctx, fitPose(ctx, [(strip.windowCenter(1).x + strip.windowCenter(W).x) / 2, STRIP.y - 0.2, STRIP.z], 6.6, 1.5, 0, 6), instant, { duration: 2.6 });
      if (!ok()) return;
      strip.windowLabels(true);
      for (let w = 1; w <= W; w++) strip.lightWindow(w, true, { hex: MUTED });
      strip.markSlot(V(ctx, 'heroDeadline'), PALETTE.fail);
      tag(bag, up(strip.slotPos(V(ctx, 'heroDeadline')), -0.62), F(ctx, 'deadline: slot {{heroDeadline}}'), 'bad');
      const a = anchor(bag, up(strip.windowCenter(instant ? served : 1), 0.95));
      const badge = bag.label(a, '', { cls: 'v3-plate v3-tag gold', anchor: 'above', priority: 6 });
      const say = (w) => badge.set(escapeHtml(w === served
        ? `Request ${h.id}, window ${w}: priority ${w}/${W}, served (split)`
        : `Request ${h.id}, window ${w}: priority ${w}/${W}, waits`));
      if (instant) {
        for (let w = 1; w <= served; w++) strip.lightWindow(w, true, { hex: w === served ? PALETTE.ext : PALETTE.gold });
        say(served);
        tag(bag, up(strip.windowCenter(Math.min(2, W)), -0.62), 'short pairs: thrown away. request: waits.');
        return;
      }
      for (let w = 1; w <= served; w++) {
        strip.lightWindow(w, true, { hex: w === served ? PALETTE.ext : PALETTE.gold, stagger: 0.03 });
        bag.to(a.position, { x: strip.windowCenter(w).x, duration: 0.8, ease: 'power2.inOut' });
        say(w);
        if (w === 1 && !(await bag.wait(1.2))) return;
        if (w === 1) tag(bag, up(strip.windowCenter(Math.min(2, W)), -0.62), 'short pairs: thrown away. request: waits.');
        if (!(await bag.wait(1.5))) return;
      }
      return;
    }

    // Step 3: runs, seeds and settings.
    show3(ctx, ['cards']);
    await fly(ctx, leftPose(ctx, [CARDS.x - 2.2, 1.35, CARDS.z - 0.2], 2.9, 1.3, -8, 32, 0.52), instant, { duration: 2.8 });
    if (!ok()) return;
    cards.fan(12, { instant });
    if (!instant && !(await bag.wait(1.0))) return;
    cards.highlight(0);
    for (let i = 0; i < 3; i++) tag(bag, up(cards.cardPos(i), 0.5), `seed ${i}`, i === 0 ? 'gold' : '');
    const seedsA = V(ctx, 'seedsA');
    showList(ctx, 'Runs, seeds, settings', [
      { text: F(ctx, 'One run: slot 1 to slot {{slotsT}}, its own requests and dice') },
      { text: `Model: ${seedsA} runs per setting, seeds 0 to ${seedsA - 1}` },
      { text: F(ctx, 'Simulator: {{pbSeeds}} runs per setting') },
      { text: 'Every planner gets the same seeds', cls: 'dim' },
      { text: F(ctx, 'We varied q ({{pct:qLow}} to {{pct:qHigh}}) and requests ({{loadLo}} to {{loadHi}})'), cls: 'dim' },
    ]);
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
