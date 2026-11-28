/**
 * Chapter 3, how we checked it (s3). "To check the study, we built a model of this world": the
 * hologram table rises out of the basin, and the thread of time comes down out of the sky onto it.
 * The camera follows our own project along the thread, one stop per click, with the real commit
 * time, hash and checklist items of each stop. The last step lights every lab check.
 */
import { makeBag } from '../scenes/common.js';
import { show, W, SHOTS } from './world2.js';
import { threadStops } from './c2_claim.js';

let bag = null;

/**
 * The checklist as a grid of ticks: one square per lab check, lit when it passes.
 * @param {number} pass Passing checks. @param {number} total All checks.
 * @returns {string} HTML.
 */
function tickGrid(pass, total) {
  const cells = Array.from({ length: total }, (_, i) => `<span class="${i < pass ? 'on' : 'off'}" style="--i:${i}"></span>`).join('');
  return `<div class="readout checkwall"><p class="label">lab checks with evidence</p><div class="tickgrid">${cells}</div>
    <p class="bignum ext">${pass}<span class="of"> of ${total}</span></p><p class="caption">The open one: a classmate reruns our code from the instructions (D-rerun-human).</p></div>`;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { sky, table } = W(ctx);
    show(ctx, ['basin', 'sky', 'table']);
    sky.group.visible = true;
    // The table already stands if we came from the claim; it only rises when it is not there yet.
    if (instant || (table.group.visible && table.reveal.value > 0.9)) table.setVisible(true);
    else table.rise(ctx.gsap, 2.2);
  },

  async play(ctx, step, { instant }) {
    const scene = ctx.script.scenes.find((s) => s.id === 's3');
    const ids = scene.steps[step].milestones;
    if (step < 3) {
      ctx.look.set({ dof: true, focus: 15, bokeh: 1.3 }, { instant });
      await threadStops(ctx, bag, ids, instant);
      return;
    }
    // Step 3: land on the table, where the thread ends, and light the checklist.
    await threadStops(ctx, bag, ids, instant);
    const current = bag.token();
    if (!(await bag.wait(instant ? 0 : 3.5))) return;
    if (!current()) return;
    const shot = SHOTS.table(ctx, 10);
    ctx.rails.fly(shot.pos, shot.look, { duration: 3 * (instant ? 0 : 1), lift: 3 });
    const panel = ctx.hud.panel(tickGrid(Number(ctx.story.num.checklistPass), Number(ctx.story.num.checklistTotal)));
    if (!instant) {
      const cells = panel.querySelectorAll('.tickgrid span.on');
      ctx.gsap.fromTo(cells, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.035, ease: 'power3.out' });
      cells.forEach((c, i) => { if (i % 6 === 0) ctx.audio.sfx('land', null, { deg: i % 12, delay: i * 0.035 }); });
      ctx.audio.chord('question');
    }
  },

  unmount(ctx) {
    ctx.subNext = null;
    ctx.hud.panel('');
    bag.dispose();
  },
};
