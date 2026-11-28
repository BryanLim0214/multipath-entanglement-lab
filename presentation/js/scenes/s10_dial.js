/**
 * Scene 10, the luck dial (live). The presenter or a volunteer sets q from 0.5 to 0.9 with the
 * dial or keys 1 to 5. Planes fly live at that q, the harmony brightens with luck, and the panel
 * shows the measured 30-run share turned away at that q. S switches the spare-seat rule.
 */
import { makeBag, readout, N, pct, pieces } from './common.js';
import { mainGrid } from './s2_world.js';
import { rng } from '../world/grid.js';

let bag = null;
const SUFFIX = { 0.5: 'Five', 0.6: 'Six', 0.7: 'Seven', 0.8: 'Eight', 0.9: 'Nine' };

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const grid = mainGrid(ctx);
    grid.reset(); grid.build(true);
    pieces(ctx, ['grid']);
    ctx.rails.fly([12, 14, 19], [2.5, 0, 1.5], { duration: instant ? 0 : 3, lift: 4 });
  },

  async play(ctx, step) {
    const grid = mainGrid(ctx);
    const state = { q: 0.5, spare: true, step };
    const hud = document.getElementById('hud');
    hud.querySelectorAll('.dial').forEach((e) => e.remove());
    const dial = document.createElement('div');
    dial.className = 'dial';
    dial.innerHTML = `<label for="luck"><span>luck: the chance a plane lands</span><span id="qv">q = 0.5</span></label>
      <input id="luck" type="range" min="0.5" max="0.9" step="0.1" value="0.5" aria-label="Link luck q">
      <div class="ticks"><span>0.5</span><span>0.6</span><span>0.7</span><span>0.8</span><span>0.9</span></div>
      ${step === 1 ? '<button class="switch" type="button" aria-pressed="false" id="spare">spare seat rule: on (S)</button>' : ''}`;
    hud.appendChild(dial);
    bag.el(dial);
    const input = dial.querySelector('#luck');

    /** Update the panel and the music for the current q. */
    const render = () => {
      const s = SUFFIX[state.q];
      dial.querySelector('#qv').textContent = `q = ${state.q}`;
      ctx.audio.brightness((state.q - 0.5) / 0.4);
      if (state.step === 0) {
        ctx.hud.panel(readout([
          { label: 'one route, quick planner', value: pct(N(ctx, `brSPHeuq${s}`)), cls: 'sp' },
          { label: 'split, quick planner', value: pct(N(ctx, `brMPHeuq${s}`)), cls: 'mp' },
        ], `share turned away at q = ${state.q}, ${ctx.story.num.seedsPartA} runs`));
      } else {
        ctx.hud.panel(readout([
          { label: state.spare ? 'quick split, spare seat on' : 'quick split, spare seat off', value: pct(N(ctx, state.spare ? `brMPHeuq${s}` : `brMPHeuDoneq${s}`)), cls: state.spare ? 'mp' : 'ext' },
          { label: 'best-possible, split', value: pct(N(ctx, `brMPILPq${s}`)), cls: 'mp' },
        ], `share turned away at q = ${state.q}, ${ctx.story.num.seedsPartA} runs`));
        const btn = dial.querySelector('#spare');
        btn.setAttribute('aria-pressed', String(!state.spare));
        btn.textContent = `spare seat rule: ${state.spare ? 'on' : 'off'} (S)`;
      }
    };
    const setQ = (q) => { state.q = Math.round(q * 10) / 10; input.value = String(state.q); render(); };
    input.addEventListener('input', () => setQ(Number(input.value)));
    if (step === 1) dial.querySelector('#spare').addEventListener('click', () => { state.spare = !state.spare; render(); ctx.audio.chord(state.spare ? 'question' : 'resolve'); });
    ctx.onKey = (k) => {
      if (k >= '1' && k <= '5') setQ(0.5 + (Number(k) - 1) * 0.1);
      else if (k.toLowerCase() === 's' && step === 1) { state.spare = !state.spare; render(); ctx.audio.chord(state.spare ? 'question' : 'resolve'); }
    };
    render();

    // Live rounds at the current q, until the scene ends.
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
    mainGrid(ctx).reset();
    bag.dispose();
  },
};
