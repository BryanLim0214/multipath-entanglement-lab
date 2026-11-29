/**
 * Scene s7, "What the simulator tested". First the two-route map with a try counter on every link
 * (the knobs we set, what the dice decide, what we count), then the separate lost-messages test on
 * the grid, where splitting did worse. Every percentage comes from results/partB via story.json.
 */
import { makeBag } from '../scenes/common.js';
import { show3, W3, PALETTE, THREE } from './world3.js';
import { begin, clearPanel, fly, leftPose, tag, card, showCode, showList, F, P, V } from './kit3.js';
import { TRAYS } from './layout.js';

let bag = null;
const up = (v, y) => v.clone().add(new THREE.Vector3(0, y, 0));
const TOP = [1, 2, 3, 6];
const LOW = [1, 4, 5, 6];

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    W3(ctx).resetAll();
  },

  async play(ctx, step, { instant }) {
    const { sim, model } = W3(ctx);
    const { map } = sim;
    const ok = bag.token();
    begin(ctx, instant);
    map.reset(); model.reset();

    if (step === 0) {
      show3(ctx, ['sim']);
      sim.parts({ map: true });
      showCode(ctx, 'try', 'Each try uses up one try on that link and works with chance q');
      const c = map.pos(1).lerp(map.pos(6), 0.5);
      await fly(ctx, leftPose(ctx, [c.x, c.y + 0.1, c.z + 0.2], 3.4, 1.3, 0, 52, 0.47), instant, { duration: 2.8 });
      if (!ok()) return;
      map.labels(true);
      const M = V(ctx, 'pbTwoM');
      map.setTries(TOP[1], TOP[2], `${M} tries per link`);
      card(bag, up(map.pos(1), 1.1), 'What we set', F(ctx, '{{pbTwoM}} tries per link, q = {{pct:pbTwoQ}}, {{pbTwoN}} pairs, {{pbSeeds}} runs'), { anchor: 'above' });
      if (!instant && !(await bag.wait(2.2))) return;
      map.lightRoute(TOP, PALETTE.sp);
      const one = tag(bag, up(map.pos(2).lerp(map.pos(3), 0.5), 0.6), F(ctx, 'one route: every one of its tries must work'), 'sp');
      if (!instant && !(await bag.wait(2.4))) return;
      one.remove();
      map.lightRoute(LOW, PALETTE.mp);
      map.lightRoute(TOP, PALETTE.mp);
      tag(bag, up(map.pos(6), 0.6), 'split: half the pairs on each route', 'mp');
      if (!instant && !(await bag.wait(1.6))) return;
      tag(bag, up(map.pos(4).lerp(map.pos(5), 0.5), -0.75), `served: one route ${P(ctx, 'pbTwoBranchSPnFourqNine')}, split ${P(ctx, 'pbTwoBranchMPnFourqNine')}`, 'gold');
      return;
    }

    // Step 1: the separate lost-messages test on the grid (tries plentiful and always working).
    show3(ctx, ['model']);
    const m = TRAYS.model;
    showList(ctx, 'A separate test: lost messages', [
      { text: 'Tries: plenty, and every one works' },
      { text: F(ctx, 'Messages lost at random: {{pct:pbDrop}}') },
      { text: `Served, one route: ${P(ctx, 'pbFourGridSPnVardOne')}`, mark: 'dot', cls: '' },
      { text: `Served, split: ${P(ctx, 'pbFourGridMPnVardOne')}`, mark: 'dot', cls: 'no' },
      { text: 'Our best guess: the second route is often longer, so more of its messages get lost.', cls: 'dim' },
    ]);
    await fly(ctx, leftPose(ctx, [m.x, 1.25, m.z], 3.1, 3.0, 0, 60, 0.52), instant, { duration: 2.8 });
    if (!ok()) return;
    model.labels(true);
    const short = [4, 5, 6]; const long = [4, 1, 2, 3, 6];
    model.lightRoute(short, PALETTE.mp);
    model.lightRoute(long, PALETTE.mp);
    tag(bag, up(model.station(4), 0.55), 'a request from 4 to 6', 'gold');
    model.arc(short, PALETTE.gold, { instant });
    if (!instant && !(await bag.wait(1.4))) return;
    model.pulse(2, PALETTE.fail);
    tag(bag, up(model.station(2), 0.55), 'longer route: a message is lost', 'bad');
  },

  unmount(ctx) { clearPanel(ctx); W3(ctx).resetAll(); bag.dispose(); },
};
