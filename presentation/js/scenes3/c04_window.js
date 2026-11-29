/**
 * Scene s4, "One window, in our code". Real lines from our repository in the side panel, each acted
 * out in the studio: every link rolls its tries; who may go and in what order (priority on the
 * time strip); the planner proposes and the checker rejects an illegal plan, then accepts a legal one.
 */
import { makeBag } from '../scenes/common.js';
import { rng } from '../world/grid.js';
import { show3, W3, PALETTE, THREE } from './world3.js';
import { begin, clearPanel, fly, leftPose, tag, showCode, F, V } from './kit3.js';
import { TRAYS, STRIP } from './layout.js';

let bag = null;
const up = (v, y) => v.clone().add(new THREE.Vector3(0, y, 0));
const LINKS = [[1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [1, 4], [4, 7], [2, 5], [5, 8], [3, 6], [6, 9]];

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
  },

  async play(ctx, step, { instant }) {
    const { model, strip } = W3(ctx);
    const h = ctx.story.hero;
    const m = TRAYS.model;
    const ok = bag.token();
    begin(ctx, instant);
    model.reset(); strip.reset();

    if (step === 0) {
      show3(ctx, ['model']);
      showCode(ctx, 'capacity', F(ctx, 'Step one: every link rolls {{attemptsM}} tries at chance q and counts what worked'));
      await fly(ctx, leftPose(ctx, [m.x, 1.25, m.z], 3.1, 3.0, 0, 60, 0.52), instant, { duration: 2.8 });
      if (!ok()) return;
      model.labels(true);
      // Example dice (seeded, so every rehearsal shows the same picture): M tries at chance q per link.
      const rand = rng(11); const M = V(ctx, 'attemptsM'); const q = V(ctx, 'qLow');
      for (const [a, b] of LINKS) {
        let n = 0;
        for (let k = 0; k < M; k++) if (rand() < q) n += 1;
        model.showPairs(a, b, n, { instant });
        if (!instant && !(await bag.wait(0.12))) return;
      }
      tag(bag, up(model.station(8), -0.15), 'example dice: each gold bead is one short pair');
      return;
    }

    if (step === 1) {
      show3(ctx, ['strip']);
      showCode(ctx, 'priority', 'Step two: priority is how far a request is through its chances');
      const W = V(ctx, 'heroWindows');
      const c = [(strip.windowCenter(1).x + strip.windowCenter(W).x) / 2, STRIP.y - 0.15, STRIP.z];
      await fly(ctx, leftPose(ctx, c, 5.9, 1.3, 0, 6, 0.56), instant, { duration: 2.8 });
      if (!ok()) return;
      strip.windowLabels(true);
      strip.markSlot(V(ctx, 'heroDeadline'), PALETTE.fail);
      for (let w = 1; w <= W; w++) {
        strip.lightWindow(w, true, { hex: w === W ? PALETTE.gold : 0x6b5a3a });
        tag(bag, up(strip.windowCenter(w), 0.62), `${w}/${W}`, w === W ? 'gold' : '');
        if (!instant && !(await bag.wait(0.45))) return;
      }
      tag(bag, up(strip.windowCenter(W), -0.65), 'last chance: goes first', 'gold');
      tag(bag, up(strip.windowCenter(1), -0.65), `request ${h.id}: ${W} windows fit before its deadline`);
      return;
    }

    // Step 2: the planner proposes, the checker checks. Example supply on request 9's two routes.
    show3(ctx, ['model']);
    showCode(ctx, 'window', 'Step three: the planner proposes; the checker re-checks every plan');
    await fly(ctx, leftPose(ctx, [m.x, 1.25, m.z], 3.1, 3.0, 0, 60, 0.52), instant, { duration: 2.6 });
    if (!ok()) return;
    model.labels(true);
    const [ra, rb] = h.fate['MP-Heu'].paths.map((p) => p.nodes);
    const supply = [[ra[0], ra[1], 1], [ra[1], ra[2], 3], [rb[0], rb[1], 2], [rb[1], rb[2], 2]];
    for (const [a, b, n] of supply) model.showPairs(a, b, n, { instant: true });
    if (!instant) {
      model.lightRoute(ra, PALETTE.fail);
      const bad = tag(bag, up(model.link(ra[0], ra[1]).mid, 0.6), `plan: ${h.pairs} pairs here, the link has 1. Rejected.`, 'bad');
      if (!(await bag.wait(3.0))) return;
      bad.remove();
      model.dimRoutes();
    }
    model.lightRoute(ra, PALETTE.mp);
    model.lightRoute(rb, PALETTE.mp);
    model.arc(ra, PALETTE.gold, { instant });
    model.arc(rb, PALETTE.gold, { instant });
    tag(bag, up(model.station(h.to), 0.9), 'one pair per route: checked, OK', 'ok');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
