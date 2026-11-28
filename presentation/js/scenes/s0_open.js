/**
 * Scene 0, cold open. Darkness, one point of light, a pair is born and splits; the two strands
 * start the thread of time. Then the title.
 */
import { makeBag, overlay } from './common.js';
import { createThread } from '../world/thread.js';

let bag = null;

export default {
  async mount(ctx) {
    bag = makeBag(ctx);
    const thread = ctx.keep('thread', () => createThread(ctx));
    bag.show(thread.group);
    ctx.hud.hideTitle(true);
    const p = thread.at(0.0015);
    ctx.rails.cut([p.x - 5.5, p.y + 0.6, p.z + 3.2], [p.x + 0.6, p.y, p.z]);
    ctx.stage.uniforms.fadeToBlack.value = 1;
    thread.strands.forEach((s) => { s.u.progress.value = 0; });
    thread.beads.hideAll();
  },

  async play(ctx, step, { instant }) {
    const thread = ctx.world.get('thread');
    const born = thread.at(0.0015);
    if (step === 0) {
      bag.to(ctx.stage.uniforms.fadeToBlack, { value: 0, duration: instant ? 0 : 2.4, ease: 'power2.inOut' });
      const s = { r: 0 };
      bag.to(s, {
        r: 1, duration: instant ? 0 : 1.6, delay: instant ? 0 : 1.0, ease: 'settle',
        onStart: () => ctx.audio.sfx('pairBorn', born),
        onUpdate: () => { thread.beads.set(0, born, s.r * 1.4); },
      });
      if (!(await bag.wait(instant ? 0 : 3.2))) return;
      // Split: two points fly apart along the two strands, which draw behind them.
      ctx.audio.sfx('pairSplit', born);
      const prog = { u: 0.0015 };
      bag.to(prog, {
        u: 0.022, duration: instant ? 0 : 5, ease: 'power2.inOut',
        onUpdate: () => {
          thread.strands.forEach((st, k) => {
            st.u.progress.value = prog.u;
            thread.beads.set(k, st.curve.getPoint(prog.u), 1.1);
          });
        },
      });
      const end = thread.at(0.02);
      ctx.rails.fly([end.x - 9, end.y + 2.2, end.z + 6.5], [end.x, end.y, end.z], { duration: instant ? 0 : 6, lift: 1.5 });
    } else {
      overlay(bag, `<div><h1 class="hero">Many roads <em>or one?</em></h1><p class="hero-sub">${ctx.script.subtitle}</p><p class="hero-names">${ctx.script.authors} &middot; ${ctx.script.school}</p></div>`, 'center title-card');
      if (!instant) {
        const el = document.querySelector('.title-card > div');
        bag.fromTo(el.children, { opacity: 0, y: 30, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.6, stagger: 0.25, ease: 'power3.out' });
      }
      ctx.audio.sfx('titleHit');
      thread.strands.forEach((st) => { bag.to(st.u.progress, { value: 0.07, duration: instant ? 0 : 7, ease: 'power1.inOut' }); });
      thread.beads.hideAll();
      const far = thread.at(0.05);
      ctx.rails.fly([far.x - 26, far.y + 6, far.z + 22], [far.x + 4, far.y + 5.5, far.z - 8], { duration: instant ? 0 : 7, lift: 4 });
    }
  },

  unmount(ctx) {
    ctx.hud.hideTitle(false);
    ctx.stage.uniforms.fadeToBlack.value = 0;
    bag.dispose();
    // The thread stays in the world for the next scene.
    ctx.world.get('thread').group.visible = true;
  },
};
