/**
 * Prologue (s0): night over the sleeping basin. A point of light is born high above town 5 and
 * splits in two; the two halves fly to two far-apart towers and stay linked by a faint thread.
 * Then the title rises over the horizon glow while the camera cranes down toward the towns.
 */
import { makeBag, overlay } from '../scenes/common.js';
import { makeArc } from '../world/kit.js';
import { show, W, THREE, makeBeads, HERO_GOLD } from './world2.js';

let bag = null;
const HIGH = [[20, 62, 96], [0, 2, 2]];

/**
 * The pair: two beads and the thread between their landing places.
 * @param {object} ctx Talk context.
 * @returns {object} Pair pieces.
 */
function makePair(ctx) {
  const { basin, hero } = W(ctx);
  const born = basin.towerTop(5).add(new THREE.Vector3(0, 10, 0));
  const ends = [hero.from.clone().setY(basin.towerH + 1.2), hero.to.clone().setY(basin.towerH + 1.2)];
  const beads = makeBeads(2, { radius: 0.32, glow: 3, color: 0xfff1d6 });
  bag.add(beads.mesh);
  const link = makeArc([ends[0], ends[1]], HERO_GOLD, { lift: 6, radius: 0.035, glow: 0.8 });
  link.u.progress.value = 0;
  link.u.base.value = 0.4;
  bag.add(link.mesh);
  return { born, ends, beads, link };
}

export default {
  async mount(ctx, { instant }) {
    bag = makeBag(ctx);
    show(ctx, ['basin']);
    ctx.hud.hideTitle(true);
    ctx.audio.night(true);
    if (!instant) ctx.stage.uniforms.fadeToBlack.value = 1;
    ctx.rails.cut(...HIGH);
  },

  async play(ctx, step, { instant }) {
    const d = instant ? 0 : 1;
    const pair = makePair(ctx);
    const curve = (k) => new THREE.QuadraticBezierCurve3(pair.born, pair.born.clone().lerp(pair.ends[k], 0.5).add(new THREE.Vector3(0, 5, 0)), pair.ends[k]);
    const paths = [curve(0), curve(1)];
    if (step === 0) {
      bag.to(ctx.stage.uniforms.fadeToBlack, { value: 0, duration: 3.2 * d, ease: 'power2.inOut' });
      ctx.rails.cut(...HIGH);
      ctx.rails.fly([12, 40, 70], [0, 5, 0], { duration: 16 * d, lift: 0, ease: 'power1.inOut', drift: 0.3 });
      if (instant) {
        pair.beads.set(0, pair.ends[0], 1); pair.beads.set(1, pair.ends[1], 1);
        pair.link.u.progress.value = 1;
        return;
      }
      if (!(await bag.wait(2.2))) return;
      const s = { r: 0 };
      ctx.audio.sfx('pairBorn', pair.born);
      bag.to(s, { r: 1, duration: 1.8, ease: 'settle', onUpdate: () => pair.beads.set(0, pair.born, s.r * 1.6) });
      if (!(await bag.wait(3.4))) return;
      ctx.audio.sfx('pairSplit', pair.born);
      const t = { u: 0 };
      bag.to(t, {
        u: 1, duration: 4.6, ease: 'power2.inOut',
        onUpdate: () => { pair.beads.set(0, paths[0].getPoint(t.u), 1.2); pair.beads.set(1, paths[1].getPoint(t.u), 1.2); },
        onComplete: () => {
          W(ctx).basin.join(ctx.story.hero.from); W(ctx).basin.join(ctx.story.hero.to);
          bag.to(pair.link.u.progress, { value: 1, duration: 2.4, ease: 'power2.inOut' });
        },
      });
      return;
    }
    // Step 1: the title, and a crane down toward the towns.
    pair.beads.set(0, pair.ends[0], 1); pair.beads.set(1, pair.ends[1], 1);
    pair.link.u.progress.value = 1;
    ctx.stage.uniforms.fadeToBlack.value = 0;
    ctx.rails.fly([30, 15, 44], [0, 4, 0], { duration: 10 * d, lift: 2, ease: 'power1.inOut', drift: 0.25 });
    overlay(bag, `<div><h1 class="hero">Many roads <em>or one?</em></h1><p class="hero-sub">${ctx.script.subtitle}</p><p class="hero-names">${ctx.script.authors} &middot; ${ctx.script.school}</p></div>`, 'center title-card');
    if (!instant) {
      const el = document.querySelector('.title-card > div');
      bag.fromTo(el.children, { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.8, stagger: 0.3, ease: 'power3.out', delay: 0.6 });
      ctx.audio.sfx('titleHit');
    }
  },

  unmount(ctx) {
    ctx.hud.hideTitle(false);
    ctx.stage.uniforms.fadeToBlack.value = 0;
    bag.dispose();
  },
};
