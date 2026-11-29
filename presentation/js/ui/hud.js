/**
 * The HUD: scene title, the kid and student caption lines, the expert layer, the side panel and
 * the progress rail. Captions reveal word by word with SplitText; titles set in Fraunces.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText.js';
import { fillHtml } from '../text.js';

gsap.registerPlugin(SplitText);

/**
 * Create the HUD controller.
 * @param {object} story story.json.
 * @param {object} script script.json.
 * @param {{reduced: boolean}} opts Motion preference.
 * @returns {object} HUD API.
 */
export function createHud(story, script, opts) {
  const $ = (id) => document.getElementById(id);
  const el = {
    index: $('scene-index'), title: $('scene-title'), kid: $('kid'), student: $('student'),
    expert: $('expert'), expertText: $('expert-text'), expertSource: $('expert-source'),
    panel: $('panel'), ticks: $('progress-ticks'),
  };
  let splits = [];

  // One tick per scene, sized by its time budget.
  script.scenes.forEach((s) => {
    const li = document.createElement('li');
    li.style.setProperty('--w', String(s.budget_s));
    li.innerHTML = '<span class="fill"></span>';
    el.ticks.appendChild(li);
  });

  /**
   * Reveal a block of text word by word.
   * @param {HTMLElement} node Target.
   * @param {string} html New content.
   * @param {number} delay Seconds before starting.
   */
  function reveal(node, html, delay) {
    node.innerHTML = html;
    if (opts.reduced || !html) return;
    const split = new SplitText(node, { type: 'words', wordsClass: 'word' });
    splits.push(split);
    gsap.fromTo(split.words, { y: '0.5em', opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', stagger: 0.035, delay });
  }

  return {
    /**
     * Show a scene's title.
     * @param {object} scene Script scene.
     * @param {number} sceneNo Index from 0.
     */
    setScene(scene, sceneNo) {
      const chapters = script.scenes.filter((sc) => sc.question).length || script.scenes.length - 1;
      el.index.innerHTML = `${String(sceneNo).padStart(2, '0')} / ${String(chapters).padStart(2, '0')}${scene.part ? `<span class="part">${scene.part}</span>` : ''}`;
      const title = scene.title.replace(/(or one\?)$/, '<em>$1</em>');
      el.title.innerHTML = title;
      if (!opts.reduced) {
        gsap.fromTo(el.title, { opacity: 0, y: 24, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'power3.out' });
        gsap.fromTo(el.index, { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.2 });
      }
      [...el.ticks.children].forEach((li, i) => li.classList.toggle('done', i < sceneNo));
    },
    /**
     * Show the caption for a step.
     * @param {object} step Script step.
     */
    setStep(step, o = {}) {
      splits.forEach((s) => s.revert());
      splits = [];
      const d = o.delay ?? 0.15;
      // v3 steps carry one "screen" line: it takes the place of the kid line, and the student and expert lines stay empty.
      if (step.screen !== undefined) {
        reveal(el.kid, fillHtml(step.screen, story.num), d);
        el.student.innerHTML = '';
        el.expertText.innerHTML = '';
        el.expertSource.textContent = '';
        return;
      }
      reveal(el.kid, fillHtml(step.kid, story.num), d);
      reveal(el.student, fillHtml(step.student, story.num), d + 0.4);
      el.expertText.innerHTML = fillHtml(step.expert, story.num);
      el.expertSource.textContent = `step ${step.id}. Every number here is generated from results/ into presentation/data/story.json.`;
    },
    /** @param {boolean} [force] Toggle or set the expert layer. */
    toggleExpert(force) {
      const show = force ?? el.expert.hidden;
      el.expert.hidden = !show;
      // The small detail line under each caption shows only with the expert layer (E).
      el.student.classList.toggle('shown', show);
      if (show && !opts.reduced) gsap.fromTo(el.expert, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
    },
    /**
     * Put HTML in the right-hand panel (readouts, lists). Pass "" to clear.
     * @param {string} html Content.
     * @returns {HTMLElement} The panel.
     */
    panel(html) {
      el.panel.innerHTML = html;
      if (html && !opts.reduced) gsap.fromTo(el.panel.children, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' });
      return el.panel;
    },
    /** @param {boolean} b Hide captions (used by scenes with full-screen typography). */
    hideCaption(b) { document.getElementById('caption').style.visibility = b ? 'hidden' : 'visible'; },
    /** @param {boolean} b Hide the scene title. */
    hideTitle(b) { document.getElementById('scene-head').style.visibility = b ? 'hidden' : 'visible'; },
    el,
  };
}
