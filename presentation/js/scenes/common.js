/**
 * Shared helpers for scene modules. A Bag owns everything a scene creates (3D objects, labels,
 * DOM, tweens, timers). Things made while mounting last for the whole scene; things made while
 * playing a step are removed when the next step starts. Leaving a scene, even mid-animation,
 * cleans up fully.
 */
import { gsap } from 'gsap';
import { disposeDeep } from '../world/kit.js';
import { fillHtml } from '../text.js';

const PIECES = ['thread', 'grid', 'twins', 'landscape', 'fig1', 'branch'];

/**
 * Create a bag for one scene visit.
 * @param {object} ctx Talk context.
 * @returns {object} Bag API.
 */
export function makeBag(ctx) {
  const sets = { objs: new Set(), labels: new Set(), els: new Set(), tweens: new Set(), ticks: new Set() };
  const timers = new Set();
  const keepers = new Set();
  let phase = 'mount';

  /** @param {string} kind Collection. @param {any} item Thing to own. @returns {any} item */
  const own = (kind, item) => { sets[kind].add({ item, step: phase === 'play' }); return item; };

  /**
   * Remove owned things.
   * @param {boolean} stepOnly Only the ones made by the current step.
   */
  function clear(stepOnly) {
    for (const [kind, set] of Object.entries(sets)) {
      for (const entry of [...set]) {
        if (stepOnly && !entry.step) continue;
        const it = entry.item;
        if (kind === 'tweens') it.kill();
        else if (kind === 'ticks') it();
        else if (kind === 'labels') it.remove();
        else if (kind === 'els') it.remove();
        else if (kind === 'objs') { if (it.parent) it.parent.remove(it); disposeDeep(it); }
        set.delete(entry);
      }
    }
  }

  const bag = {
    alive: true,
    /** @param {object} o 3D object to add to the scene and dispose later. @returns {object} o */
    add(o) { ctx.scene.add(o); return own('objs', o); },
    /** @param {object} o Persistent 3D object to show (hidden again on leave). @returns {object} o */
    show(o) { o.visible = true; if (!o.parent) ctx.scene.add(o); keepers.add(o); return o; },
    /** Label helper. @returns {object} handle */
    label(at, html, o) { return own('labels', ctx.labels.add(at, html, o)); },
    /** @param {{remove: Function}} el Element (or anything with remove()). @returns {object} el */
    el(el) { return own('els', el); },
    /** @param {object} t A GSAP tween or timeline. @returns {object} t */
    tw(t) { return own('tweens', t); },
    /** gsap.to owned by the bag. @returns {object} tween */
    to(target, vars) { return bag.tw(gsap.to(target, vars)); },
    /** gsap.fromTo owned by the bag. @returns {object} tween */
    fromTo(target, a, b) { return bag.tw(gsap.fromTo(target, a, b)); },
    /** @returns {object} A GSAP timeline owned by the bag. */
    timeline(vars) { return bag.tw(gsap.timeline(vars)); },
    /** @param {(dt:number,t:number)=>void} fn Per-frame callback. @returns {()=>void} Remover. */
    tick(fn) { return own('ticks', ctx.stage.onTick(fn)); },
    /**
     * Wait, unless the scene is left or a new step starts first.
     * @param {number} s Seconds.
     * @returns {Promise<boolean>} true if still in the scene and on the same step.
     */
    wait(s) {
      const serial = ctx.stepSerial;
      return new Promise((resolve) => {
        // Reduced motion removes movement, not time: every beat keeps its length.
        const id = setTimeout(() => { timers.delete(id); resolve(bag.alive && ctx.stepSerial === serial); }, s * 1000);
        timers.add(id);
      });
    },
    /**
     * A check that stays true only while this scene and this step are current. Use it after
     * awaiting anything that is not bag.wait (a camera flight, a round of planes).
     * @returns {() => boolean} Checker.
     */
    token() { const serial = ctx.stepSerial; return () => bag.alive && ctx.stepSerial === serial; },
    /** Called by the director before each step: clears what the previous step made. */
    stepReset() { clear(true); phase = 'play'; },
    /** Remove everything the scene created. */
    dispose() {
      bag.alive = false;
      clear(false);
      for (const id of timers) clearTimeout(id);
      timers.clear();
      for (const o of keepers) o.visible = false;
      keepers.clear();
      if (ctx.currentBag === bag) ctx.currentBag = null;
    },
  };
  ctx.currentBag = bag;
  return bag;
}

/**
 * Show only the listed persistent set pieces (others hide), so distant pieces never clutter a shot.
 * @param {object} ctx Talk context.
 * @param {string[]} keep Piece names to show.
 */
export function pieces(ctx, keep) {
  for (const key of PIECES) {
    const p = ctx.world.get(key);
    if (!p) continue;
    const groups = p.group ? [p.group] : [p.sp.group, p.mp.group];
    groups.forEach((g) => { g.visible = keep.includes(key); });
  }
}

/**
 * A full-screen typographic layer (titles, big numbers) owned by a bag.
 * @param {object} bag The scene bag.
 * @param {string} html Content.
 * @param {string} [cls] Extra classes.
 * @returns {HTMLElement} The layer.
 */
export function overlay(bag, html, cls = '') {
  const el = document.createElement('div');
  el.className = `overlay ${cls}`;
  el.innerHTML = html;
  document.getElementById('hud').appendChild(el);
  return bag.el(el);
}

/**
 * Build a readout block (label and value rows) for the side panel.
 * @param {{label: string, value: string, cls?: string, key?: string}[]} rows Rows.
 * @param {string} [caption] Small caption under the rows.
 * @returns {string} HTML.
 */
export function readout(rows, caption) {
  return `<div class="readout readout-row">${rows.map((r) => `<span class="label">${r.label}</span><span class="value ${r.cls || ''}" data-key="${r.key || ''}">${r.value}</span>`).join('')}${caption ? `<span class="caption">${caption}</span>` : ''}</div>`;
}

/**
 * A big number pinned above a 3D point (used instead of full-screen overlays, so numbers sit
 * next to the thing they describe).
 * @param {object} bag Scene bag.
 * @param {object} at World position.
 * @param {{who: string, value: string, unit: string, cls: string, id?: string}} o Content.
 * @returns {object} Label handle.
 */
export function pinNumber(bag, at, o) {
  return bag.label(at, `<div class="pin"><p class="who ${o.cls}">${o.who}</p><p class="bignum ${o.cls}" ${o.id ? `id="${o.id}"` : ''}>${o.value}</p><p class="unit">${o.unit}</p></div>`, { cls: 'pinwrap', anchor: 'above' });
}

/**
 * Fill a template with story numbers (HTML with colored spans).
 * @param {object} ctx Talk context.
 * @param {string} t Template.
 * @returns {string} HTML.
 */
export function T(ctx, t) { return fillHtml(t, ctx.story.num); }

/**
 * A story number as a JS number.
 * @param {object} ctx Talk context.
 * @param {string} key Story key.
 * @returns {number} Value.
 */
export function N(ctx, key) {
  if (!(key in ctx.story.num)) throw new Error(`story.json has no key "${key}"`);
  return Number(ctx.story.num[key]);
}

/**
 * Count a DOM number from one value to another.
 * @param {object} bag Scene bag.
 * @param {HTMLElement} el Target element.
 * @param {number} from Start.
 * @param {number} to End.
 * @param {{duration?: number, fmt?: (v:number)=>string}} [o] Options.
 */
export function countTo(bag, el, from, to, o = {}) {
  const s = { v: from };
  const fmt = o.fmt || ((v) => `${Math.round(v)}`);
  el.textContent = fmt(from);
  bag.to(s, { v: to, duration: o.duration ?? 1.4, ease: 'power2.out', onUpdate: () => { el.textContent = fmt(s.v); } });
}

/** Percent formatter used by counters. @param {number} v Fraction. @returns {string} Text. */
export const pct = (v) => `${Math.round(v * 100)}%`;
