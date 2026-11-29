/**
 * Scene s11, "What held up". A gentle pullback over the bench: three findings over the three trays,
 * the repository address and the one command that reruns a quick check.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3 } from './world3.js';
import { begin, clearPanel, fly, card, showTerminal, F } from './kit3.js';
import { TRAYS } from './layout.js';

let bag = null;

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['paper', 'model', 'sim', 'change']);
  },

  async play(ctx, step, { instant }) {
    const S = W3(ctx);
    const ok = bag.token();
    begin(ctx, instant);
    await fly(ctx, SHOTS3.final(ctx), instant, { duration: 4.0, lift: 0.5 });
    if (!ok()) return;
    const at = (k) => [TRAYS[k].x, 3.3, TRAYS[k].z - 1.4];
    const finds = [
      ['model', 'Splitting helped', 'in our model, and in the simulator when tries were scarce', 'mp'],
      ['sim', 'Except lost messages', 'on the grid, splitting did worse when messages were lost', 'sp'],
      ['change', 'Our change helped', 'and lifting the limit everywhere helped more', 'ext'],
    ];
    for (const [k, name, job, cls] of finds) {
      card(bag, at(k), name, job, { cls, anchor: 'center' });
      if (!instant && !(await bag.wait(0.8))) return;
    }
    const repo = ctx.story.v3.setup.repo.replace(/^https:\/\//, '').replace(/\.git$/, '');
    const quick = ctx.story.v3.setup.commands.find((c) => /--quick/.test(c));
    showTerminal(ctx, [`${repo}`, `> ${quick}`, F(ctx, 'a quick check with {{quickSeeds}} seeds')], 'Everything is on GitHub. Thank you.');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
