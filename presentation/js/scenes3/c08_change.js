/**
 * Scene s8, "Our one-rule change". The change tray: a route whose weakest link has 3 short pairs,
 * a request that needs 2, and the sharing limit gauge (half, rounded down: 1). On the request's last
 * chance the limit is lifted. Then the dates (prediction before the first result) and the results.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, PALETTE, fitPose, THREE } from './world3.js';
import { createBars } from './plates.js';
import { begin, clearPanel, fly, leftPose, tag, card, showCode, F, P, V } from './kit3.js';
import { TRAYS } from './layout.js';

let bag = null;
const up = (v, y) => v.clone().add(new THREE.Vector3(0, y, 0));
const WEAK = 3;
const OTHER = 5;

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
  },

  async play(ctx, step, { instant }) {
    const { change } = W3(ctx);
    const t = TRAYS.change;
    const need = V(ctx, 'pairsPer');
    const ok = bag.token();
    begin(ctx, instant);
    change.reset();

    if (step < 2) {
      show3(ctx, ['change']);
      showCode(ctx, step === 0 ? 'share' : 'delta', step === 0
        ? 'The limit in the code: each route gives at most its weakest link divided by delta, rounded down'
        : 'Our one rule: on the last chance, delta is 1, so nothing is halved');
      await fly(ctx, leftPose(ctx, [t.x, 1.35, t.z + 0.2], 2.6, 1.15, 0, 42, 0.54), instant, { duration: 2.8 });
      if (!ok()) return;
      change.labels(true);
      change.setPairs(0, OTHER, { instant });
      change.setPairs(1, WEAK, { instant });
      change.setDemand(need);
      const weak = up(change.pos(2).lerp(change.pos(3), 0.5), 0.9);
      tag(bag, up(change.pos(1).lerp(change.pos(2), 0.5), -0.55), `${OTHER} short pairs`);
      tag(bag, up(change.pos(2).lerp(change.pos(3), 0.5), -0.55), `${WEAK} short pairs (weakest)`);
      if (step === 0) {
        change.setLimit(Math.floor(WEAK / 2), { instant });
        tag(bag, weak, `weakest link ${WEAK}; half, rounded down, is ${Math.floor(WEAK / 2)}; needs ${need}`, 'bad');
        return;
      }
      change.setLimit(Math.floor(WEAK / 2), { instant: true });
      if (!instant && !(await bag.wait(0.8))) return;
      change.setLimit(WEAK, { instant });
      tag(bag, weak, `last chance: limit lifted, takes the ${need} it needs`, 'ok');
      if (!instant && !(await bag.wait(1.4))) return;
      card(bag, [t.x - 1.3, 1.2, t.z + 2.2], 'Prediction written', F(ctx, '{{hypothesisWhen}}'), { cls: 'gold', anchor: 'below' });
      card(bag, [t.x + 1.3, 1.2, t.z + 2.2], 'First result', F(ctx, '{{firstResultWhen}}'), { anchor: 'below' });
      return;
    }

    // Step 2: results at q = 0.5 (30 matched runs).
    show3(ctx, []);
    const AT = [0, 1.0, 1.3]; const GAP = 2.3;
    await fly(ctx, fitPose(ctx, [AT[0], AT[1] + 1.8, AT[2]], 5.6, 2.3, 0, 12), instant, { duration: 2.8 });
    if (!ok()) return;
    const items = [
      { label: 'old rule', value: V(ctx, 'brMPHeuqFive'), text: P(ctx, 'brMPHeuqFive'), color: PALETTE.mp, cls: 'mp' },
      { label: 'our change', value: V(ctx, 'brMPHeuDeadqFive'), text: P(ctx, 'brMPHeuDeadqFive'), color: PALETTE.ext, cls: 'ext' },
      { label: 'no limit', value: V(ctx, 'brMPHeuDoneqFive'), text: P(ctx, 'brMPHeuDoneqFive'), color: PALETTE.ext, cls: 'ext' },
      { label: 'best possible', value: V(ctx, 'brMPILPqFive'), text: P(ctx, 'brMPILPqFive'), color: 0x9aa3b5, cls: '' },
    ];
    const bars = bag.el(createBars(ctx, { position: AT, items, height: 3.0, spacing: GAP }));
    bars.show(instant ? 0 : 1.4);
    tag(bag, new THREE.Vector3(AT[0], AT[1] + 3.55, AT[2] - 0.5), F(ctx, 'share turned away, quick splitting planner, q = {{pct:qLow}}, {{seedsA}} matched runs'), 'gold');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
