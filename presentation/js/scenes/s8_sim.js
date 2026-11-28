/**
 * Scene 8, inside the simulator (Part B). Pairs are built hop by hop the real way: a pair on each
 * road, a join at each middle city, a phone call, then both ends measure and match. Then the
 * two-route map where splitting wins, then the grid where lost messages make splitting lose.
 */
import { makeBag, readout, N, pieces } from './common.js';
import { createGraph } from '../world/graph.js';
import { mainGrid } from './s2_world.js';
import { makeBeads, PALETTE } from '../world/kit.js';

let bag = null;
const ORIGIN = [0, 0, 126];
const NODES = { 1: [-6, 0], 2: [-2, 2.4], 3: [2, 2.4], 4: [-2, -2.4], 5: [2, -2.4], 6: [6, 0] };
const LINKS = [{ a: 1, b: 2 }, { a: 2, b: 3 }, { a: 3, b: 6 }, { a: 1, b: 4 }, { a: 4, b: 5 }, { a: 5, b: 6 }];

/** @param {object} ctx Talk context. @returns {object} The two-route map. */
function branch(ctx) { return ctx.keep('branch', () => createGraph(ctx, { nodes: NODES, links: LINKS, origin: ORIGIN, scale: 1.35 })); }

/**
 * Build one long pair over a route, the real way, then measure both ends.
 * @param {object} ctx Talk context.
 * @param {object} g Graph.
 * @param {number[]} route City ids.
 * @param {number} speed Speed factor.
 * @param {number} hex Pair color.
 * @returns {Promise<boolean>} false if the scene was left.
 */
async function buildPair(ctx, g, route, speed, hex) {
  const hops = [];
  for (let i = 0; i + 1 < route.length; i++) {
    hops.push(g.arc([route[i], route[i + 1]], PALETTE.gold, { lift: 0.6, duration: 0.5 / speed }));
    ctx.audio.sfx('land', g.worldPos(route[i]), { deg: i });
    if (!(await bag.wait(0.25 / speed))) return false;
  }
  let joined = hops[0];
  for (let i = 1; i + 1 < route.length; i++) {
    if (!(await bag.wait(0.45 / speed))) return false;
    g.pulse(route[i], PALETTE.gold);
    ctx.audio.sfx('join', g.worldPos(route[i]));
    joined.fade(0.3); hops[i].fade(0.3);
    joined = g.arc(route.slice(0, i + 2), hex, { lift: 0.8 + i * 0.35, duration: 0.5 / speed });
  }
  if (!(await bag.wait(0.5 / speed))) return false;
  ctx.audio.sfx('chirp', g.worldPos(route[route.length - 2]));
  if (!(await bag.wait(0.35 / speed))) return false;
  g.pulse(route[0], hex); g.pulse(route[route.length - 1], hex);
  ctx.audio.sfx('match', null, { deg: Math.floor(Math.random() * 5) });
  if (!(await bag.wait(0.6 / speed))) return false;
  joined.fade(0.5);
  return true;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const g = branch(ctx);
    pieces(ctx, ['branch']);
    g.clearArcs();
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    ctx.rails.fly([ORIGIN[0] + 2, ORIGIN[1] + 11, ORIGIN[2] + 13], [ORIGIN[0], 0, ORIGIN[2] - 0.5], { duration: instant ? 0 : 3, lift: 4 });
    bag.label(g.worldPos(1).add(new ctx.THREE.Vector3(-0.2, 1.1, 0)), 'start', { cls: 'tag3d' });
    bag.label(g.worldPos(6).add(new ctx.THREE.Vector3(0.2, 1.1, 0)), 'end', { cls: 'tag3d' });
  },

  async play(ctx, step, { instant }) {
    const g = branch(ctx);
    const d = instant ? 0 : 1;
    g.clearArcs();
    if (step === 0) {
      ctx.hud.panel(readout([
        { label: 'pairs delivered', value: ctx.story.num.pbDelivered, cls: 'gold' },
        { label: 'pairs that matched', value: ctx.story.num.pbCorrelated, cls: 'gold' },
        { label: 'exact answer inside the band', value: `${ctx.story.num.pbAnalyticInside} of ${ctx.story.num.pbAnalyticTotal}`, cls: 'gold' },
      ], 'QuNetSim, hop by hop: measure, phone, correct'));
      if (instant) return;
      const routes = [[1, 2, 3, 6], [1, 4, 5, 6], [1, 2, 3, 6], [1, 4, 5, 6]];
      for (let k = 0; k < routes.length; k++) if (!(await buildPair(ctx, g, routes[k], 1 + k * 0.6, PALETTE.gold))) return;
      return;
    }
    if (step === 1) {
      ctx.hud.panel(readout([
        { label: 'one route: served', value: `${Math.round(N(ctx, 'pbTwoBranchSPnFourqNine') * 100)}%`, cls: 'sp' },
        { label: 'split: served', value: `${Math.round(N(ctx, 'pbTwoBranchMPnFourqNine') * 100)}%`, cls: 'mp' },
        { label: 'runs where splitting did better', value: `${ctx.story.num.pbBetterTwo} of ${ctx.story.num.pbRunsTwo}`, cls: 'mp' },
        { label: 'runs where it did worse', value: ctx.story.num.pbWorseTwo, cls: 'mp' },
      ], 'two-route map, large requests, q = 0.9'));
      const top = g.arc([1, 2, 3, 6], PALETTE.mp, { lift: 1.1, duration: 1.4 * d + 0.01, instant });
      g.arc([1, 4, 5, 6], PALETTE.mp, { lift: 1.1, duration: 1.4 * d + 0.01, instant });
      ctx.audio.sfx('served', g.worldPos(3), { voice: 'mp', deg: 2 });
      ctx.audio.sfx('served', g.worldPos(5), { voice: 'mp', deg: 4, delay: 0.2 });
      // One route: the same pairs must squeeze through the top route, which runs out of tries.
      const sp = g.arc([1, 2, 3, 6], PALETTE.sp, { lift: 2.2, duration: 2.2 * d + 0.01, instant });
      bag.to(sp.u.progress, { value: 0.55, duration: 1.6 * d + 0.01, overwrite: true, onComplete: () => { if (!instant) { ctx.audio.sfx('blocked', g.worldPos(3), { voice: 'sp' }); g.pulse(3, PALETTE.fail); } } });
      top.u.base.value = 0.9;
      return;
    }
    // Step 2: the grid with lost messages.
    ctx.audio.chord('dark');
    const grid = mainGrid(ctx);
    grid.reset(); grid.build(true);
    pieces(ctx, ['grid']);
    ctx.rails.fly([9, 12, 16], [0, 0, 0], { duration: 3 * d, lift: 6 });
    ctx.hud.panel(readout([
      { label: 'one route: served', value: `${Math.round(N(ctx, 'pbFourGridSPnVardOne') * 100)}%`, cls: 'sp' },
      { label: 'split: served', value: `${Math.round(N(ctx, 'pbFourGridMPnVardOne') * 100)}%`, cls: 'mp' },
      { label: 'runs where splitting did worse', value: `${ctx.story.num.pbWorseFourGrid} of ${ctx.story.num.pbRunsFourGrid}`, cls: 'fail' },
      { label: 'runs where it did better', value: ctx.story.num.pbBetterFourGrid, cls: 'mp' },
    ], 'grid, every try works, messages get lost'));
    if (!(await bag.wait(2.2 * d))) return;
    // A request from city 7 to city 9: one route is 2 roads; split adds a second route of 4 roads.
    grid.arc([7, 8, 9], PALETTE.sp, { lift: 0.8, instant: true });
    grid.arc([7, 8, 9], PALETTE.mp, { lift: 1.5, instant: true });
    grid.arc([7, 4, 5, 6, 9], PALETTE.mp, { lift: 1.2, instant: true });
    bag.label(grid.worldPos(8).add(new ctx.THREE.Vector3(0, 2.2, 0)), 'short route: 2 roads', { cls: 'tag3d' });
    bag.label(grid.worldPos(5).add(new ctx.THREE.Vector3(0, 2.0, 0)), 'second route: 4 roads', { cls: 'tag3d mp' });
    if (instant) return;
    // Messages travel both routes; each road is one more chance to lose one, so the long route loses more.
    const msgs = makeBeads(16, { radius: 0.1, glow: 2.2, color: 0xffffff });
    bag.add(msgs.mesh);
    const routes = [[7, 8, 9], [7, 4, 5, 6, 9]];
    for (let wave = 0; wave < 4; wave++) {
      routes.forEach((route, ri) => {
        const pts = route.map((id) => grid.worldPos(id).add(new ctx.THREE.Vector3(0, 0.35, 0)));
        const curve = new ctx.THREE.CatmullRomCurve3(pts);
        const lost = ri === 1 ? wave !== 2 : wave === 3;
        const s = { t: 0, y: 0 };
        const i = wave * 2 + ri;
        bag.to(s, {
          t: lost ? 0.55 + 0.1 * (wave % 2) : 1, duration: (lost ? 1.2 : 1.6) * (ri ? 1.6 : 1), ease: 'none',
          onUpdate: () => msgs.set(i, curve.getPointAt(s.t), 1),
          onComplete: () => {
            if (!lost) { msgs.set(i, pts[pts.length - 1], 0); grid.pulse(9, PALETTE.mp, { ring: false }); return; }
            const at = curve.getPointAt(s.t);
            ctx.audio.sfx('crackle', at);
            bag.to(s, { y: -4, duration: 0.9, ease: 'power2.in', onUpdate: () => msgs.set(i, at.clone().add(new ctx.THREE.Vector3(0, s.y, 0)), 1 + s.y / 5), onComplete: () => msgs.set(i, at, 0) });
          },
        });
      });
      if (!(await bag.wait(2.8))) return;
    }
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const g = ctx.world.get('branch');
    if (g) g.clearArcs();
    const grid = ctx.world.get('grid');
    if (grid) grid.reset();
    bag.dispose();
  },
};
