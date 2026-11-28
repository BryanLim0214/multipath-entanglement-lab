/**
 * Chapter 2, the claim (s2). The camera cranes up into the dusk sky, where the thread of time arcs
 * over the basin, and glides along it without a click: each milestone lights up with its museum
 * object and a short label (years and facts cited in story/sources.md). Then a hologram table
 * rises and the paper's turned-away share drops out of one hundred requests per side.
 */
import { makeBag, N, pinNumber } from '../scenes/common.js';
import { escapeHtml, fillHtml } from '../text.js';
import { show, W, THREE, makeBeads, PALETTE, TABLE, SHOTS } from './world2.js';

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

/**
 * Glide along the sky thread through a list of stops in one continuous move (no clicks): each stop
 * lights up as the camera arrives, its museum object appears in focus, and a label gives the year
 * and one plain line. Passed stops keep just their year, so a trail of years stays on screen.
 * @param {object} ctx Talk context.
 * @param {object} b Scene bag.
 * @param {string[]} ids Stop ids.
 * @param {boolean} instant Jump to the end state.
 * @returns {Promise<void>} Resolves when the sweep ends.
 */
export async function threadSweep(ctx, b, ids, instant) {
  const { sky } = W(ctx);
  const list = ids.map((id) => sky.milestones.findIndex((m) => m.item.id === id));
  const d = instant ? 0 : 1;
  const current = b.token();
  sky.milestones.forEach((m, i) => { if (i < list[0]) setStop(b, m, 0.5, 0); else setStop(b, m, 0, 0); });
  const lastU = sky.milestones[list[list.length - 1]].u;
  sky.strands.forEach((s) => b.to(s.u.progress, { value: Math.min(1, Math.max(s.u.progress.value, lastU + 0.02)), duration: (instant ? 0 : 3 + list.length * 3.4), ease: 'none' }));
  const labels = [];
  const props = W(ctx).props;
  for (let k = 0; k < list.length; k++) {
    const i = list[k];
    const m = sky.milestones[i];
    const pose = sky.pose(m.u, { side: 8.5 + (k % 2) * 2, height: 3.0 + (k % 2) * 0.8, back: 5.5, ahead: -1.6, lookUp: 2.9 });
    const last = k === list.length - 1;
    if (!instant) {
      ctx.audio.sfx('flight', null, { dur: 2.6 });
      await ctx.rails.fly(pose.pos, pose.look, { duration: k === 0 ? 3.2 : 2.6, lift: 0.8, drift: 0.12 });
      if (!current()) return;
    } else if (last) {
      ctx.rails.cut(pose.pos, pose.look);
    }
    if (k > 0) setStop(b, sky.milestones[list[k - 1]], 0.5, d);
    setStop(b, m, 1, d);
    const side = new THREE.Vector3().crossVectors(m.tan, new THREE.Vector3(0, 1, 0)).normalize();
    const objPos = m.stemTop.clone().addScaledVector(side, -0.3).add(new THREE.Vector3(0, 0.95, 0));
    if (props && (last || !instant)) props.showObject(m.item.id, objPos);
    ctx.look.set({ dof: true, focus: new THREE.Vector3(...pose.pos).distanceTo(objPos), bokeh: 0.7 }, { instant });
    if (k > 0) labels[k - 1].set(`<span class="yr">${sky.milestones[list[k - 1]].item.year}</span>`);
    const html = `<span class="yr">${m.item.year}</span><span class="kl">${fillHtml(m.item.kid || '', ctx.story.num)}</span>`;
    labels.push(b.label(objPos.clone().addScaledVector(m.tan, 1.9).add(new THREE.Vector3(0, -0.5, 0)), html, { cls: 'mlabel', anchor: 'left', priority: 3 }));
    if (!instant) ctx.audio.sfx('milestone', m.pos, { deg: i, oct: 4 });
    if (!last && !(await b.wait(1.5 * d))) return;
  }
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
    if (step === 0) {
      await threadSweep(ctx, bag, ids, instant);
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
