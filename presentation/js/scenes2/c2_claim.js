/**
 * Chapter 2, the claim (s2). The camera cranes up into the dusk sky, where the thread of time arcs
 * over the basin, and glides to the next milestone on each click: each one lights up with its
 * museum object and a short label (years and facts cited in story/sources.md). Then a hologram table
 * rises and the paper's turned-away share drops out of one hundred requests per side.
 */
import { makeBag, N, pinNumber } from '../scenes/common.js';
import { fillHtml } from '../text.js';
import { show, W, THREE, makeBeads, PALETTE, TABLE, SHOTS } from './world2.js';

let bag = null;

/**
 * Set a stop's look: 0 ahead, 1 active, 0.5 passed.
 * @param {object} b Scene bag. @param {object} m Milestone. @param {number} state State. @param {number} d Duration factor.
 */
export function setStop(b, m, state, d) {
  b.to(m.mu.glow, { value: state === 1 ? 1.5 : state === 0.5 ? 0.35 : 0.12, duration: 0.8 * d });
  b.to(m.mu.base, { value: state === 1 ? 1.15 : state === 0.5 ? 0.5 : 0.28, duration: 0.8 * d });
  b.to(m.stem.alpha, { value: state === 1 ? 1 : 0, duration: 0.5 * d });
}

/**
 * One hundred request tokens in a 10 by 10 block on the table.
 * @param {number} cx Center x. @param {number} hex Color.
 * @returns {{beads: object, pos: THREE.Vector3[]}} Tokens.
 */
function tokens(cx, hex) {
  const beads = makeBeads(100, { radius: 0.17, glow: 1.1, color: hex });
  const pos = [];
  for (let i = 0; i < 100; i++) {
    const x = cx + ((i % 10) - 4.5) * 0.62; const z = TABLE.z + (Math.floor(i / 10) - 4.5) * 0.62;
    pos.push(new THREE.Vector3(x, TABLE.y + 0.35, z));
  }
  return { beads, pos };
}

/**
 * Walk the sky thread one milestone per click: the first click into the step shows the first
 * milestone; each next click glides on to the next one (the director asks ctx.subNext first).
 * Each milestone lights up, its museum object appears in focus, and a label gives the year and
 * one plain line. Passed milestones keep just their year, so a trail of years stays on screen.
 * @param {object} ctx Talk context.
 * @param {object} b Scene bag.
 * @param {string[]} ids Milestone ids.
 * @param {boolean} instant Jump to the last milestone (Back, or a jump).
 * @returns {Promise<void>} Resolves once the first milestone is shown.
 */
export async function threadWalk(ctx, b, ids, instant) {
  const { sky } = W(ctx);
  const list = ids.map((id) => sky.milestones.findIndex((m) => m.item.id === id));
  const current = b.token();
  sky.milestones.forEach((m, i) => setStop(b, m, i < list[0] ? 0.5 : 0, 0));
  const labels = [];
  const props = W(ctx).props;
  const side = (m) => new THREE.Vector3().crossVectors(m.tan, new THREE.Vector3(0, 1, 0)).normalize();
  const labelAt = (m) => m.stemTop.clone().addScaledVector(side(m), -0.3).add(new THREE.Vector3(0, 0.95 - 1.15, 0));
  const yearOnly = (m) => `<span class="yr">${m.item.year}</span>`;
  let seq = 0;
  const show = async (k, still) => {
    const mine = ++seq;
    const i = list[k];
    const m = sky.milestones[i];
    const d = still ? 0 : 1;
    const pose = sky.pose(m.u, { side: 8.5 + (k % 2) * 2, height: 3.0 + (k % 2) * 0.8, back: 5.5, ahead: -1.6, lookUp: 2.9 });
    sky.strands.forEach((st) => b.to(st.u.progress, { value: Math.min(1, Math.max(st.u.progress.value, m.u + 0.02)), duration: 2.6 * d, ease: 'power1.inOut' }));
    // Every milestone already passed keeps just its year, even one clicked past before it landed.
    for (let j = 0; j < k; j++) {
      const mj = sky.milestones[list[j]];
      setStop(b, mj, 0.5, d);
      if (labels[j]) labels[j].set(yearOnly(mj));
      else labels[j] = b.label(labelAt(mj), yearOnly(mj), { cls: 'mlabel', anchor: 'below', priority: 3 });
    }
    if (still) ctx.rails.cut(pose.pos, pose.look);
    else {
      ctx.audio.sfx('flight', null, { dur: 2.6 });
      await ctx.rails.fly(pose.pos, pose.look, { duration: k === 0 ? 3.2 : 2.6, lift: 0.8 });
      // A quicker click moved on while this glide ran: the newer stop takes over.
      if (!current() || mine !== seq) return;
    }
    setStop(b, m, 1, d);
    const objPos = m.stemTop.clone().addScaledVector(side(m), -0.3).add(new THREE.Vector3(0, 0.95, 0));
    if (props) props.showObject(m.item.id, objPos);
    ctx.look.set({ dof: true, focus: new THREE.Vector3(...pose.pos).distanceTo(objPos), bokeh: 0.7 }, { instant: still });
    const html = `<span class="yr">${m.item.year}</span><span class="kl">${fillHtml(m.item.kid || '', ctx.story.num)}</span>`;
    if (labels[k]) labels[k].set(html);
    else labels[k] = b.label(labelAt(m), html, { cls: 'mlabel', anchor: 'below', priority: 3 });
    if (!still) ctx.audio.sfx('milestone', m.pos, { deg: i, oct: 4 });
  };
  let k = 0;
  ctx.subNext = () => {
    if (!current() || k >= list.length - 1) return false;
    k += 1;
    show(k, false);
    return true;
  };
  if (instant) {
    // Land on the last milestone with the trail of years before it.
    for (k = 0; k < list.length; k++) await show(k, true);
    k = list.length - 1;
    return;
  }
  await show(0, false);
}

export default {
  async mount(ctx, { fromStep }) {
    bag = makeBag(ctx);
    const { grid, sky, table } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero', 'sky']);
    grid.reset(); grid.build(true);
    W(ctx).hero.raise(0);
    sky.group.visible = true;
    if (fromStep >= 1) table.setVisible(true);
  },

  async play(ctx, step, { instant }) {
    const { grid, table, hero } = W(ctx);
    const d = instant ? 0 : 1;
    const ids = ctx.script.scenes.find((s) => s.id === 's2').steps[0].milestones;
    grid.reset();
    W(ctx).sky.group.visible = step === 0 || !instant;
    if (step === 0) {
      await threadWalk(ctx, bag, ids, instant);
      return;
    }
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.showObject(null);
    hero.raise(0);
    // Step 1: the claim, as one hundred requests per side on the hologram table.
    table.group.visible = true;
    if (instant) table.setVisible(true); else table.rise(ctx.gsap, 1.8);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3.4 });
    const shot = SHOTS.table(ctx, 9.5);
    ctx.rails.fly(shot.pos, shot.look, { duration: 3.6 * d, lift: 5 });
    // The thread of time stays in the sky we leave; once down at the table it is put away.
    bag.wait(3.6 * d).then((ok) => { if (ok) W(ctx).sky.group.visible = false; });
    const L = tokens(TABLE.x - 3.6, PALETTE.sp); const R = tokens(TABLE.x + 3.6, PALETTE.mp);
    bag.add(L.beads.mesh); bag.add(R.beads.mesh);
    L.pos.forEach((p, i) => L.beads.set(i, p, 1)); R.pos.forEach((p, i) => R.beads.set(i, p, 1));
    const lost = [Math.round(N(ctx, 'paperBRSPILPqNine') * 100), Math.round(N(ctx, 'paperBRMPILPqNine') * 100)];
    const a = pinNumber(bag, new THREE.Vector3(TABLE.x - 3.6, TABLE.y + 3.0, TABLE.z - 3.0), { who: 'one route', value: '0%', unit: 'turned away (paper)', cls: 'sp' });
    const b = pinNumber(bag, new THREE.Vector3(TABLE.x + 3.6, TABLE.y + 3.0, TABLE.z - 3.0), { who: 'split', value: '0%', unit: 'turned away (paper)', cls: 'mp' });
    if (!(await bag.wait(instant ? 0 : 3.4))) return;
    [[L, lost[0], a, 'sp'], [R, lost[1], b, 'mp']].forEach(([set, n, pin, voice], side) => {
      const order = Array.from({ length: 100 }, (_, i) => i).sort((x, y) => ((x * 37 + side * 11) % 100) - ((y * 37 + side * 11) % 100));
      order.slice(0, n).forEach((i, k) => {
        const p = set.pos[i];
        if (instant) { set.beads.set(i, p, 0); return; }
        const s = { y: 0, k: 1 };
        bag.to(s, {
          y: -2.2, k: 0, duration: 0.9, delay: k * 0.045, ease: 'power2.in',
          onStart: () => { if (k % 4 === 0) ctx.audio.sfx('blocked', p, { voice }); },
          onUpdate: () => set.beads.set(i, p.clone().add(new THREE.Vector3(0, s.y, 0)), s.k, PALETTE.fail),
        });
      });
      const el = pin.el.querySelector('.bignum');
      const st = { v: 0 };
      bag.to(st, { v: n, duration: instant ? 0.01 : n * 0.045 + 0.9, ease: 'none', onUpdate: () => { el.textContent = `${Math.round(st.v)}%`; } });
    });
  },

  unmount(ctx) {
    ctx.subNext = null;
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.showObject(null);
    W(ctx).grid.reset();
    bag.dispose();
  },
};
