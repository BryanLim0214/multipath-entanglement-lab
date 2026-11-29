/**
 * Scene s0, "Why we did this". A slow push from the studio door to the bench: the paper on its
 * stand and the three trays (our model, the simulator, our change) that the talk walks through.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3, fitPose } from './world3.js';
import { begin, clearPanel, fly, card } from './kit3.js';
import { PAPER } from './layout.js';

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
    S.titles(false);
    if (!instant) {
      const far = fitPose(ctx, [0, 2.1, -1], 21, 8, -34, 13);
      ctx.rails.cut(far.pos, far.look);
    }
    await fly(ctx, SHOTS3.bench(ctx), instant, { duration: 5.2, lift: 0.4 });
    if (!ok()) return;
    S.titles(['model', 'sim', 'change']);
    card(bag, [PAPER.x, 3.3, PAPER.z], 'The paper', 'Halder, Matus and Fettweis, IEEE GLOBECOM');
    const who = ctx.script.authors.join(' and ');
    card(bag, [1.5, 3.9, -2.6], who, ctx.script.school, { cls: 'wide', anchor: 'center' });
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
