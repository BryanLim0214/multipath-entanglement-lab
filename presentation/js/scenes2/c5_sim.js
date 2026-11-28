/**
 * Chapter 5, Part B: inside the simulator (s5). On the hologram table a pair is built hop by hop
 * the real way: a pair on each road, a join at each middle node, a phone call, then both ends
 * measure and match. Then the two-route map where splitting wins. Then the first twist: letterbox,
 * a dolly zoom on the long second route, and messages falling out of the air.
 * Part B has its own maps and requests, so the hero does not appear here.
 */
import { makeBag, readout, N } from '../scenes/common.js';
import { show, W, THREE, makeBeads, PALETTE, TABLE, SHOTS } from './world2.js';

let bag = null;

/**
 * Build one long pair over a route, then measure both ends.
 * @param {object} ctx Talk context. @param {object} g Graph. @param {number[]} route Node ids.
 * @param {number} speed Speed factor. @param {number} hex Color.
 * @returns {Promise<boolean>} false if the step ended.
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
  ctx.audio.sfx('match', null, { deg: (route.length * 3 + Math.round(speed * 10)) % 5 });
  if (!(await bag.wait(0.6 / speed))) return false;
  joined.fade(0.5);
  return true;
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const { branch, table } = W(ctx);
    show(ctx, ['basin', 'table', 'branch']);
    table.setVisible(true);
    branch.clearArcs();
    if (!instant) ctx.audio.sfx('flight', null, { dur: 3 });
    const shot = SHOTS.table(ctx, 7.2);
    ctx.rails.fly(shot.pos, shot.look, { duration: instant ? 0 : 3, lift: 4 });
  },

  async play(ctx, step, { instant }) {
    const { branch: g, pbgrid: grid } = W(ctx);
    const d = instant ? 0 : 1;
    g.clearArcs();
    grid.reset();
    if (step < 2) {
      show(ctx, ['basin', 'table', 'branch']);
      const shot = SHOTS.table(ctx, 7.2);
      if (instant) ctx.rails.cut(shot.pos, shot.look); else ctx.rails.fly(shot.pos, shot.look, { duration: 1.6, lift: 1 });
      ctx.audio.chord('s8');
      bag.label(g.worldPos(1).add(new THREE.Vector3(-0.2, 1.1, 0)), 'start', { cls: 'tag3d' });
      bag.label(g.worldPos(6).add(new THREE.Vector3(0.2, 1.1, 0)), 'end', { cls: 'tag3d' });
    }
    if (step === 0) {
      ctx.look.set({ dof: true, focus: 16, bokeh: 1.0 }, { instant });
      ctx.hud.panel(readout([
        { label: 'pairs delivered', value: Number(ctx.story.num.pbDelivered).toLocaleString('en-US'), cls: 'gold' },
        { label: 'pairs that matched', value: Number(ctx.story.num.pbCorrelated).toLocaleString('en-US'), cls: 'gold' },
        { label: 'settings that matched the exact maths', value: `${ctx.story.num.pbAnalyticInside} of ${ctx.story.num.pbAnalyticTotal}`, cls: 'gold' },
      ], 'the simulator builds each pair hop by hop: measure, phone, fix'));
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
      ], 'map with two routes, big requests, good luck (q = 0.9); here we count requests served'));
      const top = g.arc([1, 2, 3, 6], PALETTE.mp, { lift: 1.1, duration: 1.4 * d + 0.01, instant });
      g.arc([1, 4, 5, 6], PALETTE.mp, { lift: 1.1, duration: 1.4 * d + 0.01, instant });
      ctx.audio.sfx('served', g.worldPos(3), { voice: 'mp', deg: 2 });
      ctx.audio.sfx('served', g.worldPos(5), { voice: 'mp', deg: 4, delay: 0.2 });
      const sp = g.arc([1, 2, 3, 6], PALETTE.sp, { lift: 2.2, duration: 2.2 * d + 0.01, instant });
      bag.to(sp.u.progress, { value: 0.55, duration: 1.6 * d + 0.01, overwrite: true, onComplete: () => { if (!instant) { ctx.audio.sfx('blocked', g.worldPos(3), { voice: 'sp' }); g.pulse(3, PALETTE.fail); } } });
      top.u.base.value = 0.9;
      bag.label(g.worldPos(3).add(new THREE.Vector3(0, 2.8, 0)), 'one route runs out of tries', { cls: 'tag3d sp' });
      return;
    }
    // Step 2, the first twist: lost messages on the grid.
    show(ctx, ['basin', 'table', 'pbgrid']);
    grid.build(true);
    ctx.audio.chord('dark');
    if (!instant) { ctx.audio.sfx('letterbox'); ctx.audio.hush(); }
    const longRoute = [7, 4, 5, 6, 9]; const shortRoute = [7, 8, 9];
    ctx.look.set({ letterbox: 0.1, fog: 0.008, exposure: 0.92 }, { instant, duration: 0.9 });
    ctx.hud.panel(readout([
      { label: 'one route: served', value: `${Math.round(N(ctx, 'pbFourGridSPnVardOne') * 100)}%`, cls: 'sp' },
      { label: 'split: served', value: `${Math.round(N(ctx, 'pbFourGridMPnVardOne') * 100)}%`, cls: 'mp' },
      { label: 'runs where splitting did worse', value: `${ctx.story.num.pbWorseFourGrid} of ${ctx.story.num.pbRunsFourGrid}`, cls: 'fail' },
      { label: 'runs where it did better', value: ctx.story.num.pbBetterFourGrid, cls: 'mp' },
    ], 'grid map: every try works, but some messages get lost'));
    grid.arc([7, 8, 9], PALETTE.sp, { lift: 0.8, instant: true });
    grid.arc([7, 8, 9], PALETTE.mp, { lift: 1.5, instant: true });
    grid.arc([7, 4, 5, 6, 9], PALETTE.mp, { lift: 1.2, instant: true });
    bag.label(grid.worldPos(8).add(new THREE.Vector3(0, 2.2, 0)), `short route: ${shortRoute.length - 1} roads`, { cls: 'tag3d' });
    bag.label(grid.worldPos(5).add(new THREE.Vector3(0, 2.0, 0)), `second route: ${longRoute.length - 1} roads`, { cls: 'tag3d mp' });
    const subject = grid.worldPos(5);
    const start = SHOTS.tableLow(ctx, 7.4);
    ctx.rails.cut(start.pos, subject.toArray());
    if (instant) return;
    // Dolly zoom on the long route: the table holds its size while the world behind it stretches.
    ctx.look.dollyZoom(ctx.rails, subject, 62, 5.5);
    const msgs = makeBeads(16, { radius: 0.11, glow: 2.2, color: 0xffffff });
    bag.add(msgs.mesh);
    const routes = [[7, 8, 9], [7, 4, 5, 6, 9]];
    for (let wave = 0; wave < 4; wave++) {
      routes.forEach((route, ri) => {
        const pts = route.map((id) => grid.worldPos(id).add(new THREE.Vector3(0, 0.35, 0)));
        const curve = new THREE.CatmullRomCurve3(pts);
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
            // The lost message drops onto the table's face and fades there (no falling through it).
            const drop = TABLE.y + 0.06 - at.y;
            bag.to(s, { y: drop, duration: 0.7, ease: 'power2.in', onUpdate: () => msgs.set(i, at.clone().add(new THREE.Vector3(0, s.y, 0)), 1), onComplete: () => bag.to({ k: 1 }, { k: 0, duration: 0.6, onUpdate() { msgs.set(i, at.clone().add(new THREE.Vector3(0, drop, 0)), this.targets()[0].k); } }) });
          },
        });
      });
      if (!(await bag.wait(2.8))) return;
    }
  },

  unmount(ctx) {
    ctx.hud.panel('');
    const { branch, pbgrid } = W(ctx);
    if (branch) branch.clearArcs();
    if (pbgrid) pbgrid.reset();
    bag.dispose();
  },
};
