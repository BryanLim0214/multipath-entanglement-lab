/**
 * Chapter 2, the claim (s2). The camera cranes up into the night sky, where the thread of time arcs
 * over the basin: one stop per click (years and facts cited in story/sources.md). Back down at the
 * hero's towns: one route against two routes that share no road. Then a hologram table rises and
 * the paper's turned-away share drops out of one hundred requests per side.
 */
import { makeBag, N, pinNumber } from '../scenes/common.js';
import { escapeHtml, fillHtml } from '../text.js';
import { show, W, THREE, makeBeads, PALETTE, TABLE, SHOTS, heroRoutes } from './world2.js';
import { townTags } from './c1_world.js';

let bag = null;

/**
 * Card for one stop on the thread (history or our project).
 * @param {object} item Timeline row.
 * @param {object} num Story numbers (for {{key}} placeholders).
 * @returns {string} HTML.
 */
export function stopCard(item, num) {
  const F = (t) => fillHtml(t || '', num);
  if (item.kind === 'history') {
    return `<div class="mcard"><div class="year">${item.year}</div><p class="kidline">${F(item.kid)}</p><p class="fact">${F(item.fact)}</p><p class="cite">${escapeHtml(item.citation)}</p></div>`;
  }
  const items = (item.items || []).map((it) => `<li class="${it.status === 'PASS' ? 'pass' : 'open'}"><span class="tick" aria-hidden="true">${it.status === 'PASS' ? '&#10003;' : '&#9675;'}</span><span>${escapeHtml(it.req)}</span><span class="st">${escapeHtml(it.status)}</span></li>`).join('');
  return `<div class="mcard jcard"><p class="jwhen"><span>${escapeHtml(item.label)}</span><code>${escapeHtml(item.hash || '')}</code><span class="dim">${escapeHtml(item.dated_by || '')}</span></p>
    <h3 class="jtitle">${escapeHtml(item.title)}</h3><p class="kidline">${F(item.kid)}</p><p class="fact">${F(item.fact)}</p>
    ${items ? `<ul class="jitems">${items}</ul>` : ''}<p class="cite">evidence: ${escapeHtml(item.evidence || '')}</p></div>`;
}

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
 * Fly along the sky thread through a list of stops, one per click (the director asks ctx.subNext
 * before moving on). Used by chapters 2 and 3.
 * @param {object} ctx Talk context.
 * @param {object} b Scene bag.
 * @param {string[]} ids Stop ids for this step.
 * @param {boolean} instant Skip motion.
 * @returns {Promise<void>} Resolves once the first stop is shown.
 */
export async function threadStops(ctx, b, ids, instant) {
  const { sky } = W(ctx);
  const list = ids.map((id) => sky.milestones.findIndex((m) => m.item.id === id));
  const d = instant ? 0 : 1;
  const current = b.token();
  sky.milestones.forEach((m, i) => { if (i < list[0]) setStop(b, m, 0.5, 0); else if (i > list[list.length - 1]) setStop(b, m, 0, 0); });
  const lastU = sky.milestones[list[list.length - 1]].u;
  sky.strands.forEach((s) => b.to(s.u.progress, { value: Math.min(1, Math.max(s.u.progress.value, lastU + 0.02)), duration: 4 * d, ease: 'power1.inOut' }));
  let k = 0;
  const showStop = async (kk) => {
    const i = list[kk];
    const m = sky.milestones[i];
    if (kk > 0) setStop(b, sky.milestones[list[kk - 1]], 0.5, d);
    const pose = sky.pose(m.u, { side: 13, height: 3.2, back: 8, ahead: -2.4, lookUp: 1.6 });
    if (!instant) ctx.audio.sfx('flight', null, { dur: 2.2 });
    await ctx.rails.fly(pose.pos, pose.look, { duration: 2.4 * d, lift: 1.5, drift: 0.1 });
    if (!current()) return;
    setStop(b, m, 1, d);
    ctx.hud.panel(stopCard(m.item, ctx.story.num));
    const props = W(ctx).props;
    if (props) {
      const side = new THREE.Vector3().crossVectors(m.tan, new THREE.Vector3(0, 1, 0)).normalize();
      // The object floats on the milestone's stem of light, just above the ring.
      props.showObject(m.item.id, m.stemTop.clone().addScaledVector(side, -0.3).add(new THREE.Vector3(0, 0.95, 0)));
    }
    if (!instant) ctx.audio.sfx('milestone', m.pos, { deg: i, oct: 4 });
  };
  ctx.subNext = () => {
    if (!current() || k >= list.length - 1) return false;
    k += 1;
    showStop(k);
    return true;
  };
  if (instant) { k = list.length - 1; list.forEach((i, kk) => { if (kk < k) setStop(b, sky.milestones[i], 0.5, 0); }); }
  await showStop(k);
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

export default {
  async mount(ctx, { fromStep }) {
    bag = makeBag(ctx);
    const { grid, sky, table } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero', 'sky']);
    grid.reset(); grid.build(true);
    W(ctx).hero.raise(0);
    sky.group.visible = true;
    if (fromStep >= 2) table.setVisible(true);
  },

  async play(ctx, step, { instant }) {
    const { grid, table, hero } = W(ctx);
    const d = instant ? 0 : 1;
    const ids = ctx.script.scenes.find((s) => s.id === 's2').steps[0].milestones;
    grid.reset();
    if (step === 0) {
      ctx.look.set({ dof: true, focus: 15, bokeh: 1.4 }, { instant });
      await threadStops(ctx, bag, ids, instant);
      return;
    }
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.showObject(null);
    hero.raise(0);
    if (step === 1) {
      townTags(ctx, bag);
      const shot = SHOTS.heroTowns(ctx);
      ctx.rails.fly(shot.pos, shot.look, { duration: 4 * d, lift: 6 });
      const r = heroRoutes(ctx);
      if (!(await bag.wait(3 * d))) return;
      const one = grid.arc(r.bestOne, PALETTE.sp, { lift: 1.0, duration: 1.4 * d + 0.01, instant, glow: 1.3 });
      ctx.audio.sfx('served', grid.worldPos(r.bestOne[1]), { voice: 'sp', deg: 0 });
      bag.label(grid.worldPos(r.bestOne[1]).add(new THREE.Vector3(0, 4.4, 0)), 'one route', { cls: 'tag3d sp big' });
      if (!(await bag.wait(2.4 * d))) return;
      one.fade(0.6 * d + 0.01);
      r.split.forEach((nodes, j) => {
        grid.arc(nodes, PALETTE.mp, { lift: 1.0 + j * 0.25, duration: 1.4 * d + 0.01, instant });
        ctx.audio.sfx('served', grid.worldPos(nodes[1]), { voice: 'mp', deg: 2 + j * 2, delay: j * 0.25 });
      });
      bag.label(grid.worldPos(r.split[0][1]).add(new THREE.Vector3(0, 4.4, 0)), 'split: no shared road', { cls: 'tag3d mp big' });
      return;
    }
    // Step 2: the claim, as one hundred requests per side on the hologram table.
    table.group.visible = true;
    if (instant) table.setVisible(true); else table.rise(ctx.gsap, 1.8);
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3.4 });
    const shot = SHOTS.table(ctx, 9.5);
    ctx.rails.fly(shot.pos, shot.look, { duration: 3.6 * d, lift: 5 });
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
