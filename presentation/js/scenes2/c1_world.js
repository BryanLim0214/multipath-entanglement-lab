/**
 * Chapter 1, a network made of light (s1). The basin's towns join into the study's 3 by 3 network;
 * the hero request appears in its start town; planes fill a highway's seats and the buzzer empties
 * them; a tower joins two short pairs into one long pair; grey paint limits a route's length.
 */
import { makeBag, readout } from '../scenes/common.js';
import { rng } from '../world/grid.js';
import { makeArc } from '../world/kit.js';
import { show, W, THREE, makeBeads, PALETTE, HERO_GOLD, SHOTS, awayPose } from './world2.js';

let bag = null;
const SNAKE = [1, 2, 3, 6, 5, 4, 7, 8, 9];

/**
 * Color of a pair of a given quality: gold when fresh, grey at the limit, red below it.
 * @param {number} F Fidelity. @param {number} f Minimum. @param {number} F1 Link fidelity.
 * @returns {number} Hex color.
 */
function paintColor(F, f, F1) {
  if (F < f) return PALETTE.fail;
  const k = Math.min(1, Math.max(0, (F1 - F) / (F1 - f)));
  return new THREE.Color(PALETTE.gold).lerp(new THREE.Color(0x8c857b), k).getHex();
}

/**
 * Town number tags on the towers (kept for the whole chapter).
 * @param {object} ctx Talk context.
 */
export function townTags(ctx, b = bag) {
  const { basin } = W(ctx);
  for (let id = 1; id <= 9; id++) b.label(basin.towerTop(id).add(new THREE.Vector3(0, 1.0, 0)), String(id), { cls: 'tag3d small town-no' });
}

/**
 * Orbit the camera slowly around a point.
 * @param {object} ctx Talk context.
 * @param {THREE.Vector3} c Center.
 * @param {number} r Radius.
 * @param {number} h Height above the center.
 * @param {number} a0 Start angle (radians).
 * @param {number} speed Radians per second.
 */
function orbit(ctx, c, r, h, a0, speed) {
  let a = a0;
  bag.tick((dt) => {
    a += dt * speed;
    ctx.rails.cut([c.x + Math.sin(a) * r, c.y + h, c.z + Math.cos(a) * r], [c.x, c.y + 0.4, c.z]);
  });
}

export default {
  async mount(ctx, { instant, fromStep }) {
    bag = makeBag(ctx);
    const { grid } = W(ctx);
    show(ctx, ['basin', 'wgrid', 'hero']);
    ctx.audio.night(true);
    grid.reset();
    if (instant || fromStep > 0) grid.build(true);
    else grid.group.visible = false;
    W(ctx).hero.group.visible = fromStep >= 1;
    if (fromStep >= 1) W(ctx).hero.raise(0);
  },

  async play(ctx, step, { instant }) {
    const { grid, basin, hero } = W(ctx);
    const h = ctx.story.hero;
    const d = instant ? 0 : 1;
    const current = bag.token();
    grid.reset();
    if (W(ctx).props) W(ctx).props.sender.wave(false);
    if (step === 0) {
      const shot = SHOTS.establish(ctx);
      ctx.rails.fly(shot.pos, shot.look, { duration: 4.5 * d, lift: 3 });
      hero.group.visible = false;
      await grid.build(instant);
      if (!current()) return;
      townTags(ctx);
      bag.label(basin.towerTop(1).add(new THREE.Vector3(0, 2.0, 0)), 'tower', { cls: 'tag3d gold' });
      bag.label(grid.road('1-2').curve.getPointAt(0.5).add(new THREE.Vector3(0, 1.2, 0)), 'road', { cls: 'tag3d gold' });
      return;
    }
    grid.build(true);
    townTags(ctx);
    if (step === 1) {
      const from = basin.townPos(h.from); const to = basin.townPos(h.to);
      // Both of the hero's towns and the full column of light stay in frame.
      const mid = from.clone().lerp(to, 0.5);
      const wide = ctx.rails.frame([mid.x, 4.5, mid.z], 15.5, 125, 24);
      // Focus on the two towns themselves, so the wide shot is sharp where the story is.
      const wideFocus = new THREE.Vector3(...wide.pos).distanceTo(new THREE.Vector3(mid.x, 4.5, mid.z));
      const props = W(ctx).props;
      if (props && !instant) {
        // A close shot of the person who sent the request, then a pull back to both towns.
        const c = props.sender.chest();
        const dir = new THREE.Vector3(-Math.sin(props.sender.node.rotation.y), 0, -Math.cos(props.sender.node.rotation.y));
        ctx.rails.cut(c.clone().addScaledVector(dir, 2.6).add(new THREE.Vector3(0.4, 0.5, 0)).toArray(), c.toArray());
        ctx.look.set({ dof: true, focus: 2.7, bokeh: 1.6 }, { instant: true });
        props.sender.wave(true);
        bag.wait(4.2).then((ok) => {
          if (!ok) return;
          props.sender.wave(false);
          ctx.rails.fly(wide.pos, wide.look, { duration: 4.2, lift: 1, ease: 'power2.inOut' });
          ctx.look.set({ dof: true, focus: wideFocus, bokeh: 0.8 }, { duration: 3 });
        });
      } else {
        ctx.rails.fly(wide.pos, wide.look, { duration: 3.6 * d, lift: 2 });
        ctx.look.set({ dof: true, focus: wideFocus, bokeh: 0.8 }, { instant });
      }
      hero.group.visible = true;
      hero.raise(instant ? 0 : 1.8);
      if (!instant) ctx.audio.sfx('hero', from);
      const hint = makeArc([basin.towerTop(h.from), basin.towerTop(h.to)], HERO_GOLD, { lift: 5, radius: 0.04, glow: 0.7 });
      hint.u.base.value = 0.35;
      hint.u.progress.value = 0;
      bag.add(hint.mesh);
      bag.to(hint.u.progress, { value: 1, duration: 2.2 * d + 0.01, delay: 5.2 * d });
      bag.label(from.clone().add(new THREE.Vector3(-2.5, 7.5, 0)), `<div class="pin hero-pin"><p class="who gold">request ${h.id}</p><p class="small">town ${h.from} to town ${h.to}<br>${h.pairs} pairs, before its deadline</p></div>`, { cls: 'pinwrap', anchor: 'right' });
      bag.label(to.clone().add(new THREE.Vector3(0, 1.8, 0)), `town ${h.to}`, { cls: 'tag3d gold' });
      return;
    }
    hero.raise(0);
    if (step === 2) {
      // Low tracking shot along the highway from the hero's town toward its neighbour.
      const road = grid.road('5-6');
      const a = road.curve.getPointAt(0.95); const b = road.curve.getPointAt(0.1);
      ctx.rails.fly([a.x + 1.5, a.y + 2.6, a.z + 6.5], [b.x, b.y + 0.8, b.z], { duration: 3.2 * d, lift: 3 });
      const q = Number(h.run.split('/')[0]);
      const panel = ctx.hud.panel(readout([
        { label: 'chance a plane lands', value: String(q), cls: 'gold' },
        { label: 'seats this round', value: '0', cls: 'gold', key: 'seats' },
      ], `planes per road per round: ${ctx.story.num.attemptsM}`));
      const seatsEl = panel.querySelector('[data-key="seats"]');
      const rand = rng(7);
      const M = Number(ctx.story.num.attemptsM);
      if (!(await bag.wait(instant ? 0 : 2.4))) return;
      for (let round = 0; round < (instant ? 1 : 3); round++) {
        if (!current()) return;
        seatsEl.textContent = '0';
        const got = await grid.throwRound(q, rand, { speed: instant ? 50 : 1 });
        if (!current()) return;
        const total = Object.values(got).reduce((x, y) => x + y, 0);
        seatsEl.textContent = `${total} of ${grid.keys.length * M}`;
        if (instant) return;
        if (!(await bag.wait(2.2))) return;
        ctx.audio.sfx('buzzer');
        grid.clearSeats();
        if (!(await bag.wait(1.6))) return;
      }
      return;
    }
    if (step === 3) {
      // The join, in the middle town of the hero's first split route.
      const route = h.fate['MP-Heu'].paths[0].nodes;
      const [p, m, q] = route;
      const c = basin.towerTop(m);
      ctx.look.set({ dof: true, focus: 26, bokeh: 0.8 }, { instant });
      const pose = awayPose(ctx, route, 25, 7.5);
      await ctx.rails.fly(pose.pos, pose.look, { duration: 3 * d, lift: 2 });
      if (!current()) return;
      if (!instant && !ctx.reduced) orbit(ctx, c, 25, 7.5, pose.angle, 0.018);
      const k1 = `${Math.min(p, m)}-${Math.max(p, m)}`; const k2 = `${Math.min(m, q)}-${Math.max(m, q)}`;
      grid.setSeats({ [k1]: 1, [k2]: 1 });
      const left = grid.arc([p, m], PALETTE.gold, { lift: 0.9, duration: 0.9 * d + 0.01, instant });
      const right = grid.arc([m, q], PALETTE.gold, { lift: 0.9, duration: 0.9 * d + 0.01, instant });
      if (!(await bag.wait(instant ? 0 : 1.8))) return;
      grid.pulse(m, PALETTE.gold);
      basin.join(m);
      ctx.audio.sfx('join', grid.worldPos(m));
      grid.takeSeats(k1, 1, PALETTE.gold); grid.takeSeats(k2, 1, PALETTE.gold);
      left.fade(0.5 * d + 0.01); right.fade(0.5 * d + 0.01);
      const long = grid.arc(route, PALETTE.gold, { lift: 1.6, duration: 1.3 * d + 0.01, instant });
      long.u.base.value = 0.35;
      bag.label(c.clone().add(new THREE.Vector3(0, 2.2, 0)), 'joins', { cls: 'tag3d gold' });
      if (!(await bag.wait(instant ? 0 : 1.5))) return;
      // The phone call: two messages race from the middle tower to both ends.
      const calls = makeBeads(2, { radius: 0.2, glow: 2.5, color: 0xffffff });
      bag.add(calls.mesh);
      const P = basin.towerTop(p); const Q = basin.towerTop(q);
      const s = { t: 0 };
      ctx.audio.sfx('chirp', c);
      bag.to(s, {
        t: 1, duration: 1.3 * d + 0.01, ease: 'power1.inOut',
        onUpdate: () => { calls.set(0, c.clone().lerp(P, s.t).add(new THREE.Vector3(0, 0.6, 0)), 1); calls.set(1, c.clone().lerp(Q, s.t).add(new THREE.Vector3(0, 0.6, 0)), 1); },
        onComplete: () => {
          calls.hideAll();
          grid.pulse(p, 0xffffff, { ring: false }); grid.pulse(q, 0xffffff, { ring: false });
          ctx.audio.sfx('chirp', P); ctx.audio.sfx('chirp', Q, { delay: 0.05 });
          bag.to(long.u.base, { value: 1.0, duration: 0.6 });
        },
      });
      return;
    }
    // Step 4: grey paint along a long snaking route.
    const shot = ctx.rails.frame([0, 3, 0], 24, 12, 58);
    ctx.rails.fly(shot.pos, shot.look, { duration: 3 * d, lift: 4 });
    const table = ctx.story.fidelity.table;
    const f = Number(ctx.story.num.minFidelityf);
    const F1 = Number(ctx.story.num.linkFidelityF);
    const rows = [];
    const panel = ctx.hud.panel('<div class="readout readout-row" id="paint"></div>');
    const box = panel.querySelector('#paint');
    let arc = null;
    if (!(await bag.wait(instant ? 0 : 1.6))) return;
    for (let L = 1; L < SNAKE.length; L++) {
      if (!current()) return;
      const F = table.find((r) => r.links === L).fidelity;
      const hex = paintColor(F, f, F1);
      const next = grid.arc(SNAKE.slice(0, L + 1), hex, { lift: 1.0, duration: 0.55 * d + 0.01, instant, glow: F < f ? 1.6 : 1.1 });
      if (arc) arc.remove();
      arc = next;
      const middle = L - 1;
      rows.push(`<span class="label">${middle} middle ${middle === 1 ? 'town' : 'towns'}</span><span class="value ${F < f ? 'fail' : 'gold'}" style="font-size:clamp(20px,1.7vw,32px)">${F.toFixed(3)}</span>`);
      box.innerHTML = `${rows.slice(-6).join('')}<span class="caption">quality must stay at or above ${f}</span>`;
      if (L > 1) { grid.pulse(SNAKE[L - 1], hex, { ring: F < f }); basin.join(SNAKE[L - 1]); }
      if (F < f) {
        ctx.audio.sfx('blocked', grid.worldPos(SNAKE[L]));
        grid.emitDust(grid.cities.get(SNAKE[L]).pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 30);
        break;
      }
      ctx.audio.sfx('rise', grid.worldPos(SNAKE[L]), { deg: 8 - L, oct: 4, vel: 0.6 + F * 0.3 });
      if (!(await bag.wait(instant ? 0 : 1.05))) return;
    }
  },

  unmount(ctx) {
    ctx.hud.panel('');
    if (W(ctx).props) W(ctx).props.sender.wave(false);
    W(ctx).grid.reset();
    bag.dispose();
  },
};
