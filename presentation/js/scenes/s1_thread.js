/**
 * Scene 1, the thread of time. The camera travels along the double helix; each milestone ring
 * lights up and the editorial card on the right shows its year, a kid line, the fact and the
 * citation (all from story/sources.md). Drag sideways to scrub along the thread.
 */
import { makeBag, pieces } from './common.js';
import { createThread } from '../world/thread.js';
import { escapeHtml } from '../text.js';

let bag = null;
let scrub = null;

/**
 * Build the HTML card for one milestone.
 * @param {object} item History row.
 * @returns {string} HTML.
 */
function cardHtml(item) {
  return `<div class="mcard"><div class="year">${item.year}</div><p class="kidline">${escapeHtml(item.kid)}</p><p class="fact">${escapeHtml(item.fact)}</p><p class="cite">${escapeHtml(item.citation)}</p></div>`;
}

/**
 * Set a milestone's look: 0 ahead (faint), 1 active, 0.5 passed.
 * @param {object} m Milestone.
 * @param {number} state 0, 0.5 or 1.
 * @param {number} d Duration factor (0 for instant).
 */
function setState(m, state, d) {
  const glow = state === 1 ? 1.5 : state === 0.5 ? 0.35 : 0.15;
  const base = state === 1 ? 1.15 : state === 0.5 ? 0.5 : 0.3;
  bag.to(m.mu.glow, { value: glow, duration: 0.8 * d });
  bag.to(m.mu.base, { value: base, duration: 0.8 * d });
  bag.to(m.stem.alpha, { value: state === 1 ? 1 : 0, duration: 0.5 * d });
}

/**
 * Camera pose that frames a milestone: the thread runs diagonally, the ring sits left of center
 * so the card on the right does not cover it.
 * @param {object} thread Thread API.
 * @param {number} u Milestone position.
 * @returns {{pos: number[], look: number[]}} Pose.
 */
function framing(thread, u) {
  return thread.pose(u, { side: 15, height: 4.2, back: 9, ahead: -2.6, lookUp: 1.9 });
}

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    const thread = ctx.keep('thread', () => createThread(ctx));
    pieces(ctx, ['thread']);
    thread.milestones.forEach((m) => { m.mu.glow.value = 0.15; m.mu.base.value = 0.3; m.stem.alpha.value = 0; });

    let down = false; let lastX = 0; scrub = { u: null };
    const canvas = ctx.stage.renderer.domElement;
    const onDown = (e) => { down = true; lastX = e.clientX; };
    const onUp = () => { down = false; };
    const onMove = (e) => {
      if (!down) return;
      scrub.u = Math.min(0.97, Math.max(0.02, (scrub.u ?? 0.1) + (e.clientX - lastX) * 0.00035));
      lastX = e.clientX;
      const p = framing(thread, scrub.u);
      ctx.rails.cut(p.pos, p.look);
      thread.strands.forEach((s) => { s.u.progress.value = Math.max(s.u.progress.value, scrub.u + 0.02); });
    };
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointermove', onMove);
    bag.el({ remove() { canvas.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointermove', onMove); } });
  },

  async play(ctx, step, { instant }) {
    const thread = ctx.world.get('thread');
    const ids = ctx.script.scenes[1].steps[step].milestones;
    const list = ids.map((id) => thread.milestones.findIndex((m) => m.item.id === id));
    const d = instant ? 0 : 1;
    const current = bag.token();
    thread.milestones.forEach((m, i) => {
      if (i < list[0]) setState(m, 0.5, d);
      else if (i > list[list.length - 1]) setState(m, 0, 0);
    });
    const lastU = thread.milestones[list[list.length - 1]].u;
    thread.strands.forEach((s) => bag.to(s.u.progress, { value: Math.min(1, Math.max(s.u.progress.value, lastU + 0.03)), duration: 4 * d, ease: 'power1.inOut' }));
    // One milestone per click: the first shows now, each Next shows the next one in this step,
    // and the Next after the last one moves to the next step (director.next asks ctx.subNext first).
    let k = 0;
    const show = async (kk) => {
      const i = list[kk];
      const m = thread.milestones[i];
      if (kk > 0) setState(thread.milestones[list[kk - 1]], 0.5, d);
      const pose = framing(thread, m.u);
      scrub.u = m.u;
      if (!instant) ctx.audio.sfx('flight', null, { dur: 2.2 });
      await ctx.rails.fly(pose.pos, pose.look, { duration: 2.3 * d, lift: 1.5, drift: 0.1 });
      if (!current()) return;
      setState(m, 1, d);
      ctx.hud.panel(cardHtml(m.item));
      if (!instant) ctx.audio.sfx('milestone', m.pos, { deg: i, oct: 4 });
      if (step === 4 && kk === list.length - 1 && !instant) {
        // Into the grid: after the last card, follow the thread down to the study's network.
        if (!(await bag.wait(5))) return;
        ctx.hud.panel('');
        thread.strands.forEach((st) => bag.to(st.u.progress, { value: 1, duration: 3 }));
        ctx.audio.sfx('flight', null, { dur: 4.5 });
        ctx.rails.fly([12, 18, 26], [0, 3, 0], { duration: 4.5, lift: 3 });
      }
    };
    ctx.subNext = () => {
      if (!current() || k >= list.length - 1) return false;
      k += 1;
      show(k);
      return true;
    };
    if (instant) {
      // Back or a deep link: land on the last milestone of the step.
      k = list.length - 1;
      list.forEach((i, kk) => { if (kk < k) setState(thread.milestones[i], 0.5, 0); });
    }
    await show(k);
  },

  unmount(ctx) {
    ctx.subNext = null;
    ctx.hud.panel('');
    bag.dispose();
  },
};
