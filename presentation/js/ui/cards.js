/**
 * Chapter cards: every chapter opens with its number, its Part, its title and the question it
 * answers. The card wipes in with a clip-path, the lines rise out of masks, it holds, then it
 * clears to the scene. A click during the card simply clears it. The same markup and timeline are
 * used by the HyperFrames compositions in hyperframes/chapter-cards/, so the rendered video cards
 * match the live ones.
 */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText.js';
import { escapeHtml } from '../text.js';

gsap.registerPlugin(SplitText);

/**
 * Build the markup of one card (also used by HyperFrames).
 * @param {object} scene Script scene (part, title, question).
 * @param {number} no Chapter number.
 * @param {number} total Number of chapters.
 * @returns {string} HTML.
 */
export function cardHtml(scene, no, total) {
  const q = scene.question ? `<p class="card-q"><span class="card-q-label">The question</span>${escapeHtml(scene.question)}</p>` : '';
  return `<div class="card-inner">
    <p class="card-meta"><span class="card-no">${String(no).padStart(2, '0')}</span><span class="card-sep"></span><span class="card-part">${escapeHtml(scene.part || '')}</span></p>
    <h1 class="card-title">${escapeHtml(scene.title)}</h1>
    ${q}
  </div>`;
}

/**
 * The card's animation, given its root element (shared with HyperFrames).
 * @param {HTMLElement} root Card root.
 * @param {{hold?: number}} [o] Seconds to hold before clearing.
 * @returns {object} A GSAP timeline.
 */
export function cardTimeline(root, o = {}) {
  const hold = o.hold ?? 1.8;
  const title = root.querySelector('.card-title');
  const q = root.querySelector('.card-q');
  const split = new SplitText(title, { type: 'lines,words', mask: 'lines' });
  const tl = gsap.timeline();
  tl.set(root, { autoAlpha: 1 })
    .fromTo(root, { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' })
    .from(root.querySelectorAll('.card-meta > *'), { yPercent: 120, autoAlpha: 0, stagger: 0.06, duration: 0.6, ease: 'expo.out' }, '-=0.25')
    .fromTo(root.querySelector('.card-sep'), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'expo.inOut' }, '<')
    .from(split.lines, { yPercent: 110, stagger: 0.08, duration: 0.95, ease: 'expo.out' }, '-=0.45');
  if (q) tl.from(q, { y: 18, autoAlpha: 0, duration: 0.8, ease: 'power3.out' }, '-=0.5');
  tl.to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: 'expo.inOut' }, `+=${hold}`)
    .set(root, { autoAlpha: 0 });
  return tl;
}

/**
 * Create the live card controller.
 * @param {object} script The script.
 * @param {{reduced: boolean}} opts Motion preference.
 * @returns {object} Cards API.
 */
export function createCards(script, opts) {
  const root = document.getElementById('card');
  let tl = null;
  let onClear = null;
  // Chapters are the scenes that ask a question (the prologue and epilogue have no card).
  const total = script.scenes.filter((sc) => sc.question).length;
  return {
    /**
     * Play the card for a scene.
     * @param {object} scene Script scene.
     * @param {number} no Chapter number.
     * @param {{onHit?: Function}} [o] Called as the card lands (for the sound hit).
     * @returns {number} Seconds until the card clears.
     */
    show(scene, no, o = {}) {
      if (tl) tl.kill();
      onClear = o.onClear || null;
      root.innerHTML = cardHtml(scene, no, total);
      if (opts.reduced) { gsap.set(root, { autoAlpha: 1, clipPath: 'none' }); tl = gsap.timeline().to(root, { autoAlpha: 0, duration: 0.3, delay: 2.4 }); return 2.7; }
      tl = cardTimeline(root);
      if (o.onHit) tl.call(o.onHit, null, 0.35);
      return tl.duration();
    },
    /** Clear the card now (a click during the card). */
    clear() {
      if (tl) { tl.kill(); tl = null; }
      gsap.to(root, { autoAlpha: 0, duration: 0.25 });
      if (onClear) { const f = onClear; onClear = null; f(); }
    },
    /** @returns {boolean} Whether a card is on screen. */
    active: () => !!tl && tl.isActive(),
  };
}
