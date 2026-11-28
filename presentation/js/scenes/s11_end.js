/**
 * Scenes 11 and 12. The verdict: the camera pulls back over the whole journey (the thread of time
 * running into the network, the twin worlds, the landscape) while the findings settle. Then the
 * credits with the QR code to the live site.
 */
import { makeBag, overlay, pieces } from './common.js';
import { gsap } from 'gsap';
import { PALETTE } from '../world/kit.js';
import { createThread } from '../world/thread.js';
import { mainGrid } from './s2_world.js';

let bag = null;
let fogBefore = 0.018;

/**
 * The closing image: the network alive with split pairs in the foreground, the thread of time
 * rising behind it all the way back to 1935.
 * @param {object} ctx Talk context.
 */
function showWorld(ctx) {
  const th = ctx.keep('thread', () => createThread(ctx));
  const grid = mainGrid(ctx);
  pieces(ctx, ['thread', 'grid']);
  th.strands.forEach((s) => { s.u.progress.value = 1; });
  grid.reset();
  grid.build(true);
  const routes = [[7, 8, 9, 6, 3], [7, 4, 5, 2, 3], [1, 2, 3], [4, 5, 6], [1, 4, 7], [9, 8, 5]];
  routes.forEach((r, i) => bag.wait(0.6 + i * 0.5).then((ok) => { if (ok) { grid.arc(r, PALETTE.mp, { lift: 1.0 + (i % 3) * 0.35, duration: 1.4 }); ctx.audio.sfx('served', grid.worldPos(r[1]), { voice: 'mp', deg: i * 2, vel: 0.5 }); } }));
}

export const verdictScene = {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    fogBefore = ctx.scene.fog.density;
    bag.to(ctx.scene.fog, { density: 0.0075, duration: instant ? 0 : 4 });
    if (!instant) ctx.audio.sfx('flight', null, { dur: 5 });
    ctx.rails.fly([3, 4.6, 33], [-9, 4.6, -60], { duration: instant ? 0 : 5, lift: 6 });
  },

  async play(ctx, step, { instant }) {
    if (step === 0 || instant) showWorld(ctx);
    if (step === 0) {
      ctx.audio.chord('s11');
      if (!instant) ctx.audio.sfx('pairBorn');
      ctx.hud.panel(`<ul class="verdict">
        <li><span class="k held">held up</span><span class="v">Splitting turns away fewer requests, in our model and in the simulator when seats are scarce.</span></li>
        <li><span class="k not">exception</span><span class="v">When messages get lost on the way, splitting can do worse: on the grid it did worse in ${ctx.story.num.pbWorseFourGrid} of ${ctx.story.num.pbRunsFourGrid} runs.</span></li>
        <li><span class="k not">did not hold</span><span class="v">The paper's levels, and its quick planner matching the best-possible one.</span></li>
        <li><span class="k new">new</span><span class="v">The spare-seat rule explains most of the quick planner's gap.</span></li></ul>`);
    } else {
      ctx.audio.chord('s12');
      ctx.hud.panel(`<ul class="verdict">
        <li><span class="k">simplification</span><span class="v">Joins always work, and pairs do not fade inside a round.</span></li>
        <li><span class="k">qualitative check</span><span class="v">The simulator is not real hardware.</span></li>
        <li><span class="k">our parameters</span><span class="v">The results depend on the ${ctx.story.num.assumptionCount} choices we wrote down.</span></li></ul>`);
    }
  },

  unmount(ctx) {
    ctx.hud.panel('');
    gsap.to(ctx.scene.fog, { density: fogBefore, duration: 1.5 });
    const g = ctx.world.get('grid');
    if (g) g.reset();
    bag.dispose();
  },
};

export const creditsScene = {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const th = ctx.keep('thread', () => createThread(ctx));
    th.strands.forEach((s) => { s.u.progress.value = 1; });
    mainGrid(ctx).build(true);
    pieces(ctx, ['thread', 'grid']);
    ctx.rails.fly([15, 7, 21], [-2.5, 5.5, 0], { duration: instant ? 0 : 4, lift: 10 });
  },

  async play(ctx, step, { instant }) {
    ctx.hud.hideTitle(true);
    const el = overlay(bag, `<div class="qr" style="position:absolute; right:4.2vw; top:12vh;">
      <img src="assets/qr.svg" alt="QR code to the live site">
      <div><p>Scan to play with the network yourself</p><p style="color:var(--porcelain); font-size:clamp(15px,1.1vw,20px)">bryanlim0214.github.io/<br>multipath-entanglement-lab/<br>quantumlab</p><p style="margin-top:2vh">${ctx.script.authors}<br>${ctx.script.school}</p></div></div>
      <div style="position:absolute; left:4.2vw; top:8vh;"><h1 class="hero">Thank <em>you.</em></h1></div>`);
    if (!instant) {
      gsap.fromTo(el.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, stagger: 0.3, ease: 'power3.out' });
      ctx.audio.sfx('pairSplit');
    }
  },

  unmount(ctx) {
    ctx.hud.hideTitle(false);
    bag.dispose();
  },
};
