/**
 * Scene s1, "One request, two pairs". The model tray seen from above: the nine stations and their
 * links, then request 9 (a real request from our run q = 0.5, seed 0), its route made of short
 * pairs joined into an endpoint pair, and a small worked example of splitting a request.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, PALETTE, SHOTS3, THREE } from './world3.js';
import { begin, clearPanel, fly, leftPose, tag, card, P } from './kit3.js';
import { TRAYS } from './layout.js';

let bag = null;
const up = (v, y = 0.55) => v.clone().add(new THREE.Vector3(0, y, 0));

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
    show3(ctx, ['model']);
  },

  async play(ctx, step, { instant }) {
    const { model } = W3(ctx);
    const h = ctx.story.hero;
    const route = h.fate['MP-Heu'].paths[0].nodes;
    const ok = bag.token();
    begin(ctx, instant);
    model.reset();
    model.labels(true);

    if (step === 0) {
      await fly(ctx, SHOTS3.modelTop(ctx), instant, { duration: 3.0 });
      if (!ok()) return;
      model.pulse(h.from, PALETTE.gold);
      model.pulse(h.to, PALETTE.gold);
      tag(bag, up(model.station(h.from)), `Request ${h.id}: needs ${h.pairs} pairs`, 'gold');
      tag(bag, up(model.station(h.to)), `with station ${h.to}`, 'gold');
      return;
    }

    if (step === 1) {
      fly(ctx, SHOTS3.modelTop(ctx), instant);
      model.lightRoute(route, PALETTE.mp);
      tag(bag, up(model.station(h.from)), `Request ${h.id}`, 'gold');
      for (let i = 0; i + 1 < route.length; i++) {
        model.showPairs(route[i], route[i + 1], 1, { instant });
        tag(bag, up(model.link(route[i], route[i + 1]).mid, 0.45), '1 short pair');
      }
      if (!instant && !(await bag.wait(1.6))) return;
      model.arc(route, PALETTE.gold, { instant });
      tag(bag, up(model.station(h.to), 0.9), '1 endpoint pair', 'gold');
      return;
    }

    // Step 2: a worked example from the study guide. A request for 3 pairs from station 4 to station 2;
    // the top route (4-1-2) has 2 short pairs on each link, the bottom route (4-5-2) has 1 and 3.
    const t = TRAYS.model;
    fly(ctx, leftPose(ctx, [t.x, 1.2, t.z - 0.7], 3.3, 2.7, 0, 50, 0.62), instant);
    const top = [4, 1, 2]; const low = [4, 5, 2];
    model.lightRoute(top, PALETTE.mp);
    model.lightRoute(low, PALETTE.mp);
    model.showPairs(4, 1, 2, { instant }); model.showPairs(1, 2, 2, { instant });
    model.showPairs(4, 5, 1, { instant }); model.showPairs(5, 2, 3, { instant });
    tag(bag, up(model.station(4)), 'a teaching example: 4 to 2 needs 3 pairs', 'gold');
    if (!instant && !(await bag.wait(1.4))) return;
    model.arc(top, PALETTE.gold, { instant, lift: 0.55, glow: 0.55, radius: 0.035 });
    model.arc(top, PALETTE.gold, { instant, lift: 1.05, glow: 0.55, radius: 0.035 });
    model.arc(low, PALETTE.gold, { instant, lift: 0.55, glow: 0.55, radius: 0.035 });
    tag(bag, up(model.link(1, 2).mid, 1.35), 'top route: 2 endpoint pairs');
    tag(bag, up(model.link(4, 5).mid, -0.05), 'bottom route: 1');
    if (!instant && !(await bag.wait(1.2))) return;
    tag(bag, up(model.station(8), 0.2), 'short pairs used: 2 + 2 + 1 + 1 = 6', 'gold');
    if (!instant && !(await bag.wait(1.0))) return;
    card(bag, [t.x + 3.9, 1.6, t.z - 0.6], "The paper's claim",
      `splitting turns fewer away: ${P(ctx, 'paperBRSPILPqNine')} on one route, ${P(ctx, 'paperBRMPILPqNine')} split (best-possible planner, q = ${P(ctx, 'qHigh')})`, { anchor: 'left' });
    if (!ok()) return;
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
