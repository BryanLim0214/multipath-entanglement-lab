/**
 * Chapter 7, your turn: the weather of luck (s7). The presenter or a volunteer sets q from 0.5 to
 * 0.9 with the dial or keys 1 to 5. Over the basin, luck is the weather: at bad luck a storm
 * rolls in (thick fog, dimmer light, louder gusts) and many planes fall; at good luck the night
 * clears. The panel shows the measured share turned away at that q. S switches the spare seat.
 */
import { makeBag, readout, N, pct } from '../scenes/common.js';
import { rng } from '../world/grid.js';
import { show, W } from './world2.js';

let bag = null;
const SUFFIX = { 0.5: 'Five', 0.6: 'Six', 0.7: 'Seven', 0.8: 'Eight', 0.9: 'Nine' };

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { grid, hero } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero']);
    grid.reset(); grid.build(true);
    hero.raise(0);
    const h = ctx.story.hero;
    const a = W(ctx).basin.townPos(h.from); const b = W(ctx).basin.townPos(h.to);
    const shot = ctx.rails.frame([(a.x + b.x) / 2, 1.5, (a.z + b.z) / 2], 13, 150, 28);
    ctx.rails.fly(shot.pos, shot.look, { duration: instant ? 0 : 3.4, lift: 6 });
  },

  async play(ctx, step) {
    const { grid } = W(ctx);
    const state = { q: 0.5, spare: true, step };
    const hud = document.getElementById('hud');
    hud.querySelectorAll('.dial').forEach((e) => e.remove());
    const dial = document.createElement('div');
    dial.className = 'dial';
    dial.innerHTML = `<label for="luck"><span>the chance a plane lands</span><span id="qv">luck 0.5</span></label>
      <input id="luck" type="range" min="0.5" max="0.9" step="0.1" value="0.5" aria-label="Link luck q">
      <div class="ticks"><span>storm 0.5</span><span>0.6</span><span>0.7</span><span>0.8</span><span>clear 0.9</span></div>
      ${step === 1 ? '<button class="switch" type="button" aria-pressed="false" id="spare">spare seat rule: on (S)</button>' : ''}`;
    hud.appendChild(dial);
    bag.el(dial);
    const input = dial.querySelector('#luck');

    /** Weather and music for the current q: 0 is a storm, 1 a clear night. */
    const weather = () => {
      const k = (state.q - 0.5) / 0.4;
      ctx.look.set({ fog: 0.005 + (1 - k) * 0.009, exposure: 0.82 + 0.26 * k }, { duration: 1.2 });
      bag.to(W(ctx).basin.storm, { value: 1 - k, duration: 1.2 });
      ctx.audio.storm(1 - k);
      ctx.audio.brightness(k);
    };
    const render = () => {
      const s = SUFFIX[state.q];
      dial.querySelector('#qv').textContent = `luck ${state.q}`;
      if (state.step === 0) {
        ctx.hud.panel(readout([
          { label: 'one route, quick planner', value: pct(N(ctx, `brSPHeuq${s}`)), cls: 'sp' },
          { label: 'split, quick planner', value: pct(N(ctx, `brMPHeuq${s}`)), cls: 'mp' },
        ], `turned away at luck ${state.q}, over ${ctx.story.num.seedsPartA} nights`));
      } else {
        ctx.hud.panel(readout([
          { label: state.spare ? 'quick split, spare seat on' : 'quick split, spare seat off', value: pct(N(ctx, state.spare ? `brMPHeuq${s}` : `brMPHeuDoneq${s}`)), cls: state.spare ? 'mp' : 'ext' },
          { label: 'best-possible, split', value: pct(N(ctx, `brMPILPq${s}`)), cls: 'mp' },
        ], `turned away at luck ${state.q}, over ${ctx.story.num.seedsPartA} nights`));
        const btn = dial.querySelector('#spare');
        btn.setAttribute('aria-pressed', String(!state.spare));
        btn.textContent = `spare seat rule: ${state.spare ? 'on' : 'off'} (S)`;
      }
    };
    const setQ = (q) => { state.q = Math.round(q * 10) / 10; input.value = String(state.q); render(); weather(); };
    const flip = () => { state.spare = !state.spare; render(); ctx.audio.chord(state.spare ? 'question' : 'resolve'); };
    input.addEventListener('input', () => setQ(Number(input.value)));
    if (step === 1) dial.querySelector('#spare').addEventListener('click', flip);
    ctx.onKey = (k) => {
      if (k >= '1' && k <= '5') setQ(0.5 + (Number(k) - 1) * 0.1);
      else if (k.toLowerCase() === 's' && step === 1) flip();
    };
    render();
    weather();

    // Lightning at bad luck: a double flash and distant thunder every few seconds.
    let nextFlash = 3;
    let flashes = 0;
    bag.tick((dt) => {
      if (state.q > 0.6 || ctx.reduced) return;
      nextFlash -= dt;
      if (nextFlash > 0) return;
      flashes += 1;
      nextFlash = 4 + ((flashes * 0.618) % 1) * 5;
      const ex = ctx.stage.uniforms.exposure;
      const base = ex.value;
      ctx.gsap.timeline().to(ex, { value: base + 0.9, duration: 0.05 }).to(ex, { value: base, duration: 0.18 })
        .to(ex, { value: base + 0.6, duration: 0.04 }, '+=0.08').to(ex, { value: base, duration: 0.5 });
      ctx.audio.sfx('letterbox', null, { delay: 0.6 });
    });

    // Live rounds at the current q until the step ends.
    const rand = rng(31 + step);
    const current = bag.token();
    while (current()) {
      await grid.throwRound(state.q, rand, { speed: 1.25 });
      if (!current()) return;
      if (!(await bag.wait(1.3))) return;
      grid.clearSeats({ dust: true });
      if (!(await bag.wait(0.5))) return;
    }
  },

  unmount(ctx) {
    ctx.onKey = null;
    ctx.hud.panel('');
    ctx.audio.brightness(0.5);
    ctx.audio.storm(0);
    ctx.gsap.killTweensOf(W(ctx).basin.storm);
    W(ctx).basin.storm.value = 0;
    W(ctx).grid.reset();
    bag.dispose();
  },
};
