/**
 * Scene s5, "Five planners, one fair test". The five planners named on a board, then their bars
 * (share of requests turned away at q = 0.5, average of 30 runs each), then the split share and how
 * we chose the number of pairs per request.
 */
import { makeBag } from '../scenes/common.js';
import { makeBeads } from '../world/kit.js';
import { show3, W3, PALETTE, fitPose, THREE } from './world3.js';
import { createBars } from './plates.js';
import { begin, clearPanel, fly, leftPose, tag, card, showList, F, P } from './kit3.js';

let bag = null;
const GAP = 2.2;
const AT = [0, 1.0, 1.3];
const GREY = 0x9aa3b5;
const PLANNERS = [
  ['shortest route', 'baseline', 'SP-SPF', GREY, ''],
  ['quick planner', 'one route', 'SP-Heu', PALETTE.sp, 'sp'],
  ['quick planner', 'split', 'MP-Heu', PALETTE.mp, 'mp'],
  ['best-possible planner', 'one route', 'SP-ILP', PALETTE.sp, 'sp'],
  ['best-possible planner', 'split', 'MP-ILP', PALETTE.mp, 'mp'],
];
const xAt = (i) => AT[0] + (i - 2) * GAP;
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Group headers over the bars: one per planner family. */
function headers(bag, y) {
  tag(bag, v(xAt(0), y, AT[2]), 'shortest route');
  tag(bag, v((xAt(1) + xAt(2)) / 2, y, AT[2]), 'quick planner');
  tag(bag, v((xAt(3) + xAt(4)) / 2, y, AT[2]), 'best-possible planner');
}

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, []);
  },

  async play(ctx, step, { instant }) {
    const ok = bag.token();
    begin(ctx, instant);
    const pose = fitPose(ctx, [AT[0], AT[1] + 1.8, AT[2]], 6.4, 2.3, 0, 12);

    if (step < 2) {
      await fly(ctx, pose, instant, { duration: 2.6 });
      if (!ok()) return;
      const q = 'qFive';
      const items = PLANNERS.map(([, name, code, color, cls]) => ({
        label: name, value: step === 0 ? 0.002 : Number(ctx.story.num[`br${code.replace('-', '')}${q}`]),
        text: step === 0 ? code : P(ctx, `br${code.replace('-', '')}${q}`), color, cls,
      }));
      const bars = bag.el(createBars(ctx, { position: AT, items, height: 3.0, spacing: GAP }));
      bars.show(instant || step === 0 ? 0 : 1.4);
      headers(bag, AT[1] + 3.0);
      if (step === 0) {
        card(bag, v(AT[0], AT[1] + 2.2, AT[2] - 0.5), 'Same requests, same dice', F(ctx, 'every planner, the same {{seedsA}} seeds'), { anchor: 'center' });
        return;
      }
      tag(bag, v(AT[0], AT[1] + 3.55, AT[2] - 0.5), F(ctx, 'share turned away (lower is better), q = {{pct:qLow}}, {{seedsA}} runs'), 'gold');
      return;
    }

    // Step 2: the split share, with ten requests as tokens (three used two routes), then the calibration.
    const row = makeBeads(10, { radius: 0.22, glow: 1.2, color: PALETTE.gold });
    bag.add(row.mesh);
    const at = (i) => v(-3.4 + i * 0.75, 1.32, 1.6);
    await fly(ctx, leftPose(ctx, [0, 1.6, 1.6], 4.2, 1.4, 0, 28, 0.52), instant, { duration: 2.4 });
    if (!ok()) return;
    for (let i = 0; i < 10; i++) {
      row.set(i, at(i), 1, i < 3 ? PALETTE.mp : PALETTE.gold);
      if (!instant && !(await bag.wait(0.1))) return;
    }
    tag(bag, at(1).add(v(0, 0.5, 0)), '3 used two routes', 'mp');
    tag(bag, at(7).add(v(0, 0.5, 0)), '10 served', 'gold');
    tag(bag, at(4.5).add(v(0, -0.75, 0)), 'split share: 3 of 10 = 30%');
    showList(ctx, F(ctx, 'Why each request needs {{pairsPer}} pairs'), [
      { text: 'The paper never said how many pairs a request needs.' },
      { text: F(ctx, 'We kept the choice whose split share matched the paper best: {{pairsPer}}.') },
      { text: `Ours: ${P(ctx, 'gammaMPHeuqFive')} falling to ${P(ctx, 'gammaMPHeuqNine')} as q rises`, cls: 'dim' },
      { text: `Paper: ${P(ctx, 'paperGammaMPHeuqFive')} falling to ${P(ctx, 'paperGammaMPHeuqNine')}`, cls: 'dim' },
      { text: 'We never tuned it on the turned-away numbers.', mark: 'ok' },
    ]);
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
