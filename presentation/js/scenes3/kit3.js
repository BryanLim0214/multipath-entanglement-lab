/**
 * Small helpers shared by the v3 scenes: filled text from story.json, the side panel (real code,
 * terminal lines, short lists), camera poses that leave room for that panel, and a label that can
 * move. Every number shown comes from story.json; nothing here invents one.
 */
import * as THREE from 'three/webgpu';
import { fill, escapeHtml } from '../text.js';
import { fitPose, W3 } from './world3.js';

/** @param {object} ctx Talk context. @param {string} t Text with {{placeholders}}. @returns {string} Plain filled text. */
export const F = (ctx, t) => fill(t, ctx.story.num);
/** @param {object} ctx Talk context. @param {string} key A story.num key holding a fraction. @returns {string} A whole percent, e.g. "48%". */
export const P = (ctx, key) => fill(`{{pct:${key}}}`, ctx.story.num);
/** @param {object} ctx Talk context. @param {string} key A story.num key. @returns {number} The value as a number. */
export const V = (ctx, key) => Number(ctx.story.num[key]);

/** A real source line as shown: the trailing note for the assumption list ("# A25") is left out. */
const shown = (line) => line.replace(/\s+#\s.*$/, '');

/**
 * The side panel with real code from our repository (lines read from the source by the exporter).
 * @param {object} ctx Talk context. @param {string} key A key of story.v3.snippets. @param {string} title One plain line above the code.
 */
export function showCode(ctx, key, title) {
  const s = ctx.story.v3.snippets[key];
  const lines = s.code.map(shown);
  const chars = Math.max(24, ...lines.map((l) => l.length));
  const body = lines.map((l, i) => `<span class="ln${i === s.highlight ? ' hl' : ''}">${escapeHtml(l) || ' '}</span>`).join('');
  ctx.hud.panel(`<div class="v3-side v3-codeblock" style="--chars:${chars}"><span class="cap">${escapeHtml(title)}</span>${body}<span class="src">${escapeHtml(s.file)}, lines ${s.start} to ${s.end}</span></div>`);
}

/**
 * The side panel as a terminal: lines starting with "> " are commands we typed.
 * @param {object} ctx Talk context. @param {string[]} lines Lines. @param {string} title One plain line above.
 */
export function showTerminal(ctx, lines, title) {
  const chars = Math.max(24, ...lines.map((l) => l.length));
  const body = lines.map((l) => (l.startsWith('> ')
    ? `<span class="ln"><span class="pr">&gt; </span>${escapeHtml(l.slice(2))}</span>`
    : `<span class="ln out">${escapeHtml(l)}</span>`)).join('');
  ctx.hud.panel(`<div class="v3-side v3-codeblock v3-termblock" style="--chars:${chars}"><span class="cap">${escapeHtml(title)}</span>${body}</div>`);
}

/**
 * The side panel as a short list: a title and rows, each with an optional mark (tick, cross, open).
 * @param {object} ctx Talk context. @param {string} title Title.
 * @param {{text: string, mark?: 'ok'|'open'|'dot', cls?: string}[]} rows Rows.
 */
export function showList(ctx, title, rows) {
  // Marks are drawn in CSS (ok: a tick, open: a ring, dot: a dot), so no symbol characters are needed.
  const body = rows.map((r) => `<span class="row ${r.cls || ''}">${r.mark ? `<span class="mk ${r.mark}"></span>` : ''}${escapeHtml(r.text)}</span>`).join('');
  ctx.hud.panel(`<div class="v3-side v3-list"><span class="ttl">${escapeHtml(title)}</span>${body}</div>`);
}

/** @param {object} ctx Talk context. Empty the side panel. */
export function clearPanel(ctx) { ctx.hud.panel(''); }

/**
 * A pose that fits a box into the left part of the picture, so the side panel on the right never covers it.
 * @param {object} ctx Talk context. @param {number[]} c Centre. @param {number} halfW Half width. @param {number} halfH Half height.
 * @param {number} az Azimuth in degrees. @param {number} el Elevation in degrees. @param {number} [share] Part of the width the subject may use.
 * @returns {{pos: number[], look: number[]}} Pose.
 */
export function leftPose(ctx, c, halfW, halfH, az, el, share = 0.55) {
  // On a narrower screen (4:3) the side panel takes a larger part of the width, so the subject gets less.
  const wide = halfW / (ctx.camera.aspect < 1.5 ? share * 0.84 : share);
  const p = fitPose(ctx, c, wide, halfH, az, el);
  const a = (az * Math.PI) / 180;
  const d = wide - halfW;
  const rx = Math.cos(a) * d; const rz = -Math.sin(a) * d;
  return { pos: [p.pos[0] + rx, p.pos[1], p.pos[2] + rz], look: [c[0] + rx, c[1], c[2] + rz] };
}

/**
 * Fly to a pose, or cut there.
 * @param {object} ctx Talk context. @param {{pos: number[], look: number[]}} pose Pose. @param {boolean} instant Cut.
 * @param {{duration?: number, lift?: number}} [o] Flight options.
 * @returns {Promise<void>} Resolves on arrival.
 */
export function fly(ctx, pose, instant, o = {}) {
  if (instant) { ctx.rails.cut(pose.pos, pose.look); return Promise.resolve(); }
  return ctx.rails.fly(pose.pos, pose.look, { duration: o.duration ?? 2.4, lift: o.lift ?? 0.8 });
}

/**
 * A point in the studio that a label can follow; move it to move the label.
 * @param {object} bag Scene bag (the point is removed with the step). @param {number[]|THREE.Vector3} at Start position.
 * @returns {THREE.Object3D} The point.
 */
export function anchor(bag, at) {
  const o = new THREE.Object3D();
  if (Array.isArray(at)) o.position.set(...at); else o.position.copy(at);
  return bag.add(o);
}

/** A small tag on a plate (one line), for station or window notes. */
export function tag(bag, at, text, cls = '') {
  const p = Array.isArray(at) ? new THREE.Vector3(...at) : at;
  return bag.label(p, escapeHtml(text), { cls: `v3-plate v3-tag ${cls}`, anchor: 'above', priority: 4 });
}

/**
 * A two-line card: a name and one plain job line.
 * @param {object} bag Scene bag. @param {number[]|THREE.Vector3} at World point. @param {string} name Name. @param {string} job Job line.
 * @param {{cls?: string, anchor?: string}} [o] Colour class and label anchor.
 * @returns {object} Label handle.
 */
export function card(bag, at, name, job, o = {}) {
  return bag.label(Array.isArray(at) ? new THREE.Vector3(...at) : at, `<span class="nm">${escapeHtml(name)}</span>${job ? `<span class="jb">${escapeHtml(job)}</span>` : ''}`, { cls: `v3-plate v3-tool ${o.cls || ''}`, anchor: o.anchor || 'above', priority: 5 });
}

/**
 * Start a step from a clean frame: no side panel, the default look, no leftover labels on the pieces.
 * @param {object} ctx Talk context. @param {boolean} instant Set the look at once.
 */
export function begin(ctx, instant) {
  clearPanel(ctx);
  ctx.look.set({ exposure: 1.12 }, { instant });
  W3(ctx).hideLabels();
}
