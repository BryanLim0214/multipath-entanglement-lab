/**
 * Scene s2, "What we installed". The paper on its stand and the real setup commands from our
 * README (read by the exporter), then the tools we connected, each with its one job and its pinned
 * version (from requirements.lock.txt).
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, SHOTS3 } from './world3.js';
import { begin, clearPanel, fly, leftPose, showTerminal, card, F } from './kit3.js';
import { PAPER, TRAYS } from './layout.js';

let bag = null;

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['paper', 'model', 'sim', 'change']);
  },

  async play(ctx, step, { instant }) {
    const S = W3(ctx);
    const v3 = ctx.story.v3;
    const ver = v3.versions;
    const ok = bag.token();
    begin(ctx, instant);
    S.titles(false);

    if (step === 0) {
      await fly(ctx, leftPose(ctx, [PAPER.x + 1.6, 1.9, PAPER.z], 2.9, 1.9, -6, 16, 0.5), instant, { duration: 2.8 });
      if (!ok()) return;
      card(bag, [PAPER.x, 3.15, PAPER.z], 'The paper', 'downloaded from IEEE Xplore through the UTPB library; kept off GitHub');
      const repo = v3.setup.repo.replace(/\.git$/, '');
      const [venv, pip] = v3.setup.commands;
      showTerminal(ctx, [
        `> git clone ${repo}`,
        `> ${venv}`,
        `> ${pip}`,
        `Python ${ver.python}, QuNetSim ${ver.qunetsim}`,
        `NetworkX ${ver.networkx}, NumPy ${ver.numpy}, PuLP ${ver.pulp}, HiGHS ${ver.highspy}`,
      ], F(ctx, 'Get our code, then Python {{pythonVersion}} and the exact library versions'));
      return;
    }

    // Step 1: one job per tool, placed over the tray where that job happens.
    await fly(ctx, SHOTS3.bench(ctx), instant, { duration: 2.6 });
    if (!ok()) return;
    S.titles(['model', 'sim']);
    const m = TRAYS.model; const s = TRAYS.sim;
    const cards = [
      [[m.x - 1.6, 3.35, m.z - 1.6], `NetworkX ${ver.networkx}`, 'draws the map of stations and links', 'mp'],
      [[m.x + 1.8, 3.35, m.z - 1.6], `NumPy ${ver.numpy}`, 'rolls the dice for every try', 'mp'],
      [[m.x + 0.1, 4.55, m.z - 1.8], `PuLP ${ver.pulp} + HiGHS ${ver.highspy}`, 'write and solve the best-possible plan', 'mp'],
      [[s.x + 0.4, 3.35, s.z - 1.6], `QuNetSim ${ver.qunetsim}`, 'simulates the real quantum steps', 'ext'],
      [[TRAYS.change.x, 3.35, TRAYS.change.z - 1.6], 'Code our AI agents wrote', 'the model, the planners and every check, to our instructions', ''],
    ];
    for (const [at, name, job, cls] of cards) {
      card(bag, at, name, job, { cls, anchor: 'center' });
      if (!instant && !(await bag.wait(0.55))) return;
    }
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
