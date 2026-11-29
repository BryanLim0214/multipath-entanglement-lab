/**
 * Camera-facing plates for the v3 talk and the frontal bar chart. The plates are DOM labels pinned
 * to a point in the studio (so text stays sharp and has a solid dark plate behind it); their look
 * comes from css/v3.css. The bar chart stands on the bench: bars in 3D, every number a DOM plate
 * whose text the caller supplies.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { escapeHtml } from '../text.js';
import { disposeDeep } from '../world/kit.js';

const MAX_CODE_LINES = 6;
const PLATE_PRIORITY = 5; // plates win over small tags when labels compete for room

/** @param {THREE.Vector3|number[]} at A point or [x, y, z]. @returns {THREE.Vector3} A vector. */
const vec = (at) => (Array.isArray(at) ? new THREE.Vector3(...at) : at);

/**
 * A code plate: up to six lines of monospace text, one line with an amber bar, and a file:line tag.
 * @param {object} bag The scene bag that owns the plate. @param {THREE.Vector3|number[]} at World point the plate hangs from.
 * @param {{lines: string[], highlight?: number, source?: string, anchor?: string}} o Lines, 0-based index of the highlighted line, the "file:line" source, and the label anchor.
 * @returns {object} The label handle.
 */
export function codePlate(bag, at, o) {
  const lines = o.lines.slice(0, MAX_CODE_LINES);
  const body = lines.map((l, i) => `<span class="ln${i === o.highlight ? ' hl' : ''}">${escapeHtml(l) || ' '}</span>`).join('');
  const src = o.source ? `<span class="src">${escapeHtml(o.source)}</span>` : '';
  return bag.label(vec(at), `${body}${src}`, { cls: 'v3-plate v3-code', anchor: o.anchor || 'left', priority: PLATE_PRIORITY });
}

/**
 * A terminal plate: lines that start with "> " are commands (the prompt is gold), the others are output.
 * @param {object} bag The scene bag. @param {THREE.Vector3|number[]} at World point.
 * @param {{lines: string[], anchor?: string}} o Up to six lines.
 * @returns {object} The label handle.
 */
export function terminalPlate(bag, at, o) {
  const body = o.lines.slice(0, MAX_CODE_LINES).map((l) => (l.startsWith('> ')
    ? `<span class="ln"><span class="pr">&gt; </span>${escapeHtml(l.slice(2))}</span>`
    : `<span class="ln out">${escapeHtml(l) || ' '}</span>`)).join('');
  return bag.label(vec(at), body, { cls: 'v3-plate v3-term', anchor: o.anchor || 'left', priority: PLATE_PRIORITY });
}

/**
 * A card plate: a title and one to three short lines.
 * @param {object} bag The scene bag. @param {THREE.Vector3|number[]} at World point.
 * @param {{title: string, lines?: string[], anchor?: string}} o Content.
 * @returns {object} The label handle.
 */
export function cardPlate(bag, at, o) {
  const lines = (o.lines || []).slice(0, 3).map((l) => `<span class="cl">${escapeHtml(l)}</span>`).join('');
  return bag.label(vec(at), `<span class="ct">${escapeHtml(o.title)}</span>${lines}`, { cls: 'v3-plate v3-card', anchor: o.anchor || 'left', priority: PLATE_PRIORITY });
}

/**
 * A frontal bar chart standing on the bench.
 * @param {object} ctx Talk context.
 * @param {{position: THREE.Vector3|number[], items: {label: string, value: number, text: string, color: number, cls?: string}[], height?: number, spacing?: number}} o
 * position is the centre of the chart's base; value runs 0..1 (a share of the full height); text is the value as the caller wants it printed; cls colours the value (sp, mp, ext, gold).
 * @returns {{group: THREE.Group, show: (d?: number) => void, hide: (d?: number) => void, dispose: () => void, remove: () => void}} Chart handle (register it with bag.el(bars)).
 */
export function createBars(ctx, o) {
  const height = o.height ?? 2.4;
  const gap = o.spacing ?? 1.35;
  const n = o.items.length;
  const width = n * gap + 0.5;
  const group = new THREE.Group();
  group.name = 'bars';
  group.position.copy(vec(o.position));
  group.visible = false;
  const dark = new THREE.MeshStandardNodeMaterial({ color: 0x10162a, roughness: 0.7 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, height + 0.5, 0.06), dark);
  board.position.set(0, (height + 0.5) / 2 + 0.06, -0.62);
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 1.3), new THREE.MeshStandardNodeMaterial({ color: 0x9c7d4a, roughness: 0.4, metalness: 0.5 }));
  base.position.y = 0.03;
  group.add(board, base);
  const geo = new THREE.BoxGeometry(0.85, 1, 0.85);
  geo.translate(0, 0.5, 0);
  const bars = o.items.map((it, i) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ color: it.color, roughness: 0.45 }));
    mesh.position.set((i - (n - 1) / 2) * gap, 0.06, 0);
    mesh.scale.y = 0.001;
    mesh.castShadow = true;
    const top = new THREE.Object3D();
    top.position.copy(mesh.position);
    group.add(mesh, top);
    const val = ctx.labels.add(top, escapeHtml(it.text), { cls: `v3-plate v3-barval ${it.cls || ''}`, anchor: 'above', priority: 4 });
    const foot = new THREE.Vector3(group.position.x + mesh.position.x, group.position.y + 0.06, group.position.z + 0.7);
    const name = ctx.labels.add(foot, escapeHtml(it.label), { cls: 'v3-plate v3-barname', anchor: 'below', priority: 4 });
    val.show(false); name.show(false);
    return { mesh, top, val, name, target: Math.max(0.001, it.value * height) };
  });
  ctx.scene.add(group);
  const live = new Set();
  const kill = () => { live.forEach((t) => t.kill()); live.clear(); };

  const api = {
    group,
    /** Grow the bars from the base, then show their value plates. @param {number} [d] Seconds for the growth (0 = at once). */
    show(d = 1) {
      kill();
      group.visible = true;
      const dur = ctx.reduced ? 0 : d;
      bars.forEach((b, i) => {
        const set = () => { b.top.position.y = 0.06 + b.mesh.scale.y; };
        live.add(gsap.to(b.mesh.scale, { y: b.target, duration: dur, delay: dur ? i * 0.12 : 0, ease: 'power2.out', onUpdate: set, onComplete: () => { set(); b.val.show(true); b.name.show(true); } }));
        b.name.show(true);
      });
    },
    /** Shrink the bars away and hide their plates. @param {number} [d] Seconds. */
    hide(d = 0.5) {
      kill();
      bars.forEach((b) => { b.val.show(false); b.name.show(false); });
      const dur = ctx.reduced ? 0 : d;
      live.add(gsap.to(bars.map((b) => b.mesh.scale), { y: 0.001, duration: dur, onComplete: () => { group.visible = false; } }));
    },
    /** Remove the chart, its plates and its geometry for good. */
    dispose() {
      kill();
      bars.forEach((b) => { b.val.remove(); b.name.remove(); });
      ctx.scene.remove(group);
      disposeDeep(group);
    },
  };
  // A scene bag takes anything with remove(): bag.el(bars) frees the chart and its plates when the step or scene ends.
  api.remove = api.dispose;
  return api;
}
