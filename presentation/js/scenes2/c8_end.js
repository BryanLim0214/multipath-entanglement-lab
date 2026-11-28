/**
 * Chapter 8, the verdict (s8), and the epilogue (s9). The hero's towns at night with the request
 * served on its two split routes; a slow pull back over the whole basin with every town lit while
 * the findings settle; then the limits. The epilogue holds a designed poster frame: the basin, the
 * hero's towns joined by a gold arc, the credits and the QR code.
 */
import { makeBag, overlay } from '../scenes/common.js';
import { show, W, THREE, PALETTE, HERO_GOLD, SHOTS, heroRoutes } from './world2.js';

let bag = null;

/**
 * The hero served on its split routes, plus a few other split pairs across the basin.
 * @param {object} ctx Talk context. @param {boolean} instant Skip motion.
 */
function served(ctx, instant) {
  const { grid } = W(ctx);
  const r = heroRoutes(ctx);
  r.split.forEach((nodes, j) => grid.arc(nodes, HERO_GOLD, { lift: 0.55 + j * 0.25, radius: 0.09, duration: 1.6, instant, glow: 1.6 }));
  // The other pairs are real: the split quick planner's allocations in the hero's round.
  const h = ctx.story.hero;
  const run = ctx.arenaCache && ctx.arenaCache.runs[h.run];
  const win = run ? run.traces['MP-Heu'].windows[h.fate['MP-Heu'].served_round - 1] : null;
  const others = win ? win.allocations.filter((a) => a.request !== h.id).flatMap((a) => a.paths.map((p) => p.nodes)) : [];
  others.forEach((nodes, i) => {
    if (instant) { grid.arc(nodes, PALETTE.mp, { lift: 0.35 + (i % 3) * 0.12, radius: 0.04, instant: true, glow: 0.45 }); return; }
    bag.wait(2 + i * 0.7).then((ok) => { if (!ok) return; grid.arc(nodes, PALETTE.mp, { lift: 0.35 + (i % 3) * 0.12, radius: 0.04, duration: 1.4, glow: 0.45 }); ctx.audio.sfx('served', grid.worldPos(nodes[1]), { voice: 'mp', deg: i * 2, vel: 0.45 }); });
  });
}

export const verdictScene = {
  async mount(ctx) {
    bag = makeBag(ctx);
    const { grid, hero } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero']);
    grid.reset(); grid.build(true);
    hero.raise(0);
    ctx.audio.night(true);
  },

  async play(ctx, step, { instant }) {
    const { grid } = W(ctx);
    const d = instant ? 0 : 1;
    grid.reset();
    try { ctx.arenaCache = await ctx.arena(); } catch (e) { ctx.arenaCache = null; }
    if (W(ctx).props) W(ctx).props.receiver.wave(false);
    served(ctx, instant || step > 0);
    if (step === 0) {
      const props = W(ctx).props;
      let close = SHOTS.heroTowns(ctx);
      if (props && !instant) {
        const c = props.receiver.chest();
        const dir = new THREE.Vector3(-Math.sin(props.receiver.node.rotation.y), 0, -Math.cos(props.receiver.node.rotation.y));
        close = { pos: c.clone().addScaledVector(dir, 2.8).add(new THREE.Vector3(0.5, 0.6, 0)).toArray(), look: c.toArray() };
        props.receiver.wave(true);
        bag.wait(5).then((ok) => { if (ok) props.receiver.wave(false); });
      }
      ctx.rails.cut(close.pos, close.look);
      ctx.look.set({ fog: 0.0042 }, { instant, duration: 6 });
      const wide = ctx.rails.frame([0, 2, 0], 30, 30, 34);
      ctx.rails.fly(wide.pos, wide.look, { duration: 14 * d, lift: 6, ease: 'power1.inOut' });
      ctx.audio.chord('s11');
      if (!instant) ctx.audio.sfx('pairBorn');
      ctx.hud.panel(`<ul class="verdict">
        <li><span class="k held">held up</span><span class="v">In our model, splitting turns away fewer requests at every amount of luck, and in the simulator when seats are scarce.</span></li>
        <li><span class="k not">exception</span><span class="v">When messages get lost on the way, splitting can do worse: on the grid it did worse in ${ctx.story.num.pbWorseFourGrid} of ${ctx.story.num.pbRunsFourGrid} runs.</span></li>
        <li><span class="k not">did not hold</span><span class="v">The paper's levels, and its quick planner matching the best-possible one.</span></li>
        <li><span class="k new">new</span><span class="v">The spare-seat rule explains most of the quick planner's gap.</span></li></ul>`);
      return;
    }
    ctx.look.set({ fog: 0.0042 }, { instant: true });
    const high = ctx.rails.frame([0, 0, 4], 34, 10, 62);
    ctx.rails.fly(high.pos, high.look, { duration: 6 * d, lift: 4 });
    ctx.audio.chord('s12');
    ctx.hud.panel(`<ul class="verdict">
      <li><span class="k">simpler than real</span><span class="v">Joins always work, and pairs do not fade inside a round.</span></li>
      <li><span class="k">not hardware</span><span class="v">The simulator is a check, not a real network.</span></li>
      <li><span class="k">our choices</span><span class="v">The results depend on the ${ctx.story.num.assumptionCount} choices we wrote down.</span></li>
      <li><span class="k held">checked</span><span class="v">${ctx.story.num.checklistPass} of ${ctx.story.num.checklistTotal} lab checks pass, and every number comes from our results.</span></li></ul>`);
  },

  unmount(ctx) {
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.receiver.wave(false);
    W(ctx).grid.reset();
    bag.dispose();
  },
};

export const epilogueScene = {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { grid, hero, basin } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero']);
    grid.reset(); grid.build(true);
    hero.raise(0);
    const h = ctx.story.hero;
    const a = basin.townPos(h.from); const b = basin.townPos(h.to);
    const c = a.clone().lerp(b, 0.5);
    ctx.look.set({ fog: 0.0042 }, { instant: true });
    ctx.rails.fly([c.x - 30, 14, c.z + 34], [c.x + 6, 4, c.z - 4], { duration: instant ? 0 : 5, lift: 6 });
  },

  async play(ctx, step, { instant }) {
    const { grid } = W(ctx);
    const h = ctx.story.hero;
    grid.reset();
    grid.arc([h.from, h.to], HERO_GOLD, { lift: 3.2, radius: 0.1, duration: 2.2, instant, glow: 1.8 });
    grid.pulse(h.from, HERO_GOLD); grid.pulse(h.to, HERO_GOLD);
    ctx.hud.hideTitle(true);
    const el = overlay(bag, `<div class="qr poster-qr">
      <img src="assets/qr.svg" alt="QR code to QuantumLab, our interactive network">
      <div><p>Scan to play with the network yourself</p><p class="url">bryanlim0214.github.io/<br>multipath-entanglement-lab/<br>quantumlab</p><p class="names">${ctx.script.authors}<br>${ctx.script.school}</p></div></div>
      <div class="poster-title"><h1 class="hero">Thank <em>you.</em></h1><p class="ai-note">We used Claude (Anthropic) through Claude Code as a coding and writing assistant, and Codex (OpenAI) for an outside critique of this talk. Every result was checked against tests or hand-worked answers; AI_LOG.md lists what we kept, changed or rejected.</p></div>`);
    if (!instant) {
      ctx.gsap.fromTo(el.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, stagger: 0.3, ease: 'power3.out' });
      ctx.audio.sfx('pairSplit');
    }
  },

  unmount(ctx) {
    ctx.hud.hideTitle(false);
    W(ctx).grid.reset();
    bag.dispose();
  },
};
