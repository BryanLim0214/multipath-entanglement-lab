/**
 * Scene 2, the world of the study: the grid appears; planes fill seats and the buzzer empties
 * them; a middle city joins two pairs and phones both ends; grey paint limits a route's length.
 */
import { makeBag, readout, pieces } from './common.js';
import { createGrid, rng } from '../world/grid.js';
import { makeBeads, PALETTE } from '../world/kit.js';

let bag = null;
const SNAKE = [1, 2, 3, 6, 5, 4, 7, 8, 9];

/** @param {object} ctx Talk context. @returns {object} The persistent grid. */
export function mainGrid(ctx) {
  return ctx.keep('grid', () => createGrid(ctx, { origin: [0, 0, 0] }));
}

/**
 * Color for a pair of a given quality: gold when fresh, grey at the limit, red below it.
 * @param {object} THREE three.
 * @param {number} F Fidelity.
 * @param {number} f Minimum required.
 * @param {number} F1 Link fidelity.
 * @returns {number} Hex color.
 */
function paintColor(THREE, F, f, F1) {
  if (F < f) return PALETTE.fail;
  const k = Math.min(1, Math.max(0, (F1 - F) / (F1 - f)));
  return new THREE.Color(PALETTE.gold).lerp(new THREE.Color(0x8c857b), k).getHex();
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    const grid = mainGrid(ctx);
    grid.reset();
    pieces(ctx, ['thread', 'grid']);
    if (instant) ctx.rails.cut([11, 15, 21], [0, 0, 0.5]);
  },

  async play(ctx, step, { instant }) {
    const grid = mainGrid(ctx);
    const d = instant ? 0 : 1;
    const THREE = ctx.THREE;
    grid.reset();
    const current = bag.token();
    if (step === 0) {
      ctx.rails.fly([11, 15, 21], [0, 0, 0.5], { duration: 3 * d, lift: 2 });
      await grid.build(instant);
      if (!current()) return;
      bag.label(grid.worldPos(1).add(new THREE.Vector3(0, 1.2, 0)), 'city', { cls: 'tag3d gold' });
      const r = grid.road('1-2');
      bag.label(grid.group.localToWorld(r.slots[2].clone()).add(new THREE.Vector3(0, 0.7, 0)), 'road', { cls: 'tag3d gold' });
      return;
    }
    grid.build(true);
    if (step === 1) {
      ctx.rails.fly([9.5, 11.5, 16], [0, 0, 0.6], { duration: 2.4 * d, lift: 1.5 });
      const panel = ctx.hud.panel(readout([
        { label: 'chance a plane lands, q', value: '0.7', cls: 'gold' },
        { label: 'seats this round', value: '0', cls: 'gold', key: 'seats' },
      ], `planes per road per round: ${ctx.story.num.attemptsM}`));
      const seatsEl = panel.querySelector('[data-key="seats"]');
      const rand = rng(7);
      const M = Number(ctx.story.num.attemptsM);
      for (let round = 0; round < (instant ? 1 : 3); round++) {
        if (!current()) return;
        seatsEl.textContent = '0';
        const got = await grid.throwRound(0.7, rand, { speed: instant ? 50 : 1 });
        if (!current()) return;
        const total = Object.values(got).reduce((a, b) => a + b, 0);
        seatsEl.textContent = `${total} of ${grid.keys.length * M}`;
        if (!(await bag.wait(instant ? 0 : 2.2))) return;
        if (instant) return;
        ctx.audio.sfx('buzzer');
        grid.clearSeats();
        if (!(await bag.wait(1.6))) return;
      }
      return;
    }
    if (step === 2) {
      ctx.rails.fly([0, 6.5, 9.5], [0, 0.4, 0], { duration: 2.4 * d, lift: 1.5 });
      ctx.hud.panel('');
      grid.setSeats({ '4-5': 1, '5-6': 1 });
      const left = grid.arc([4, 5], PALETTE.gold, { lift: 0.9, duration: 0.8 * d + 0.01, instant });
      const right = grid.arc([5, 6], PALETTE.gold, { lift: 0.9, duration: 0.8 * d + 0.01, instant });
      if (!(await bag.wait(instant ? 0 : 1.6))) return;
      grid.pulse(5, PALETTE.gold);
      ctx.audio.sfx('join', grid.worldPos(5));
      grid.takeSeats('4-5', 1, PALETTE.gold);
      grid.takeSeats('5-6', 1, PALETTE.gold);
      left.fade(0.5 * d + 0.01); right.fade(0.5 * d + 0.01);
      const long = grid.arc([4, 5, 6], PALETTE.gold, { lift: 1.6, duration: 1.2 * d + 0.01, instant });
      long.u.base.value = 0.35;
      if (!(await bag.wait(instant ? 0 : 1.4))) return;
      // The phone call: two classical messages travel from the middle city to both ends.
      const calls = makeBeads(2, { radius: 0.11, glow: 2.5, color: 0xffffff });
      bag.add(calls.mesh);
      const p5 = grid.worldPos(5); const p4 = grid.worldPos(4); const p6 = grid.worldPos(6);
      const s = { t: 0 };
      ctx.audio.sfx('chirp', p5);
      bag.to(s, {
        t: 1, duration: 1.1 * d + 0.01, ease: 'power1.inOut',
        onUpdate: () => {
          calls.set(0, p5.clone().lerp(p4, s.t).add(new THREE.Vector3(0, 0.3, 0)), 1);
          calls.set(1, p5.clone().lerp(p6, s.t).add(new THREE.Vector3(0, 0.3, 0)), 1);
        },
        onComplete: () => {
          calls.hideAll();
          grid.pulse(4, 0xffffff, { ring: false }); grid.pulse(6, 0xffffff, { ring: false });
          ctx.audio.sfx('chirp', p4); ctx.audio.sfx('chirp', p6, { delay: 0.05 });
          bag.to(long.u.base, { value: 1.0, duration: 0.6 });
        },
      });
      bag.label(p5.clone().add(new THREE.Vector3(0, 1.3, 0)), 'joins', { cls: 'tag3d gold' });
      return;
    }
    if (step === 3) {
      ctx.rails.fly([2.5, 13.5, 14.5], [0, 0, 0.5], { duration: 2.4 * d, lift: 2 });
      const table = ctx.story.fidelity.table;
      const f = Number(ctx.story.num.minFidelityf);
      const F1 = Number(ctx.story.num.linkFidelityF);
      const rows = [];
      const panel = ctx.hud.panel(`<div class="readout readout-row" id="paint"></div>`);
      const box = panel.querySelector('#paint');
      let arc = null;
      for (let L = 1; L < SNAKE.length; L++) {
        if (!bag.alive) return;
        const F = table.find((r) => r.links === L).fidelity;
        const hex = paintColor(THREE, F, f, F1);
        const next = grid.arc(SNAKE.slice(0, L + 1), hex, { lift: 1.0, duration: 0.5 * d + 0.01, instant, glow: F < f ? 1.6 : 1.1 });
        if (arc) arc.remove();
        arc = next;
        const middle = L - 1;
        rows.push(`<span class="label">${middle} middle ${middle === 1 ? 'city' : 'cities'}</span><span class="value ${F < f ? 'fail' : 'gold'}" style="font-size:clamp(20px,1.7vw,32px)">${F.toFixed(3)}</span>`);
        box.innerHTML = rows.slice(-6).join('') + `<span class="caption">quality must stay at or above ${f}</span>`;
        if (L > 1) grid.pulse(SNAKE[L - 1], hex, { ring: F < f });
        if (F < f) {
          ctx.audio.sfx('blocked', grid.worldPos(SNAKE[L]));
          grid.emitDust(grid.cities.get(SNAKE[L]).pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 30);
          break;
        }
        ctx.audio.sfx('rise', grid.worldPos(SNAKE[L]), { deg: 8 - L, oct: 4, vel: 0.6 + F * 0.3 });
        if (!(await bag.wait(instant ? 0 : 1.05))) return;
      }
    }
  },

  unmount(ctx) {
    ctx.hud.panel('');
    mainGrid(ctx).reset();
    bag.dispose();
  },
};
