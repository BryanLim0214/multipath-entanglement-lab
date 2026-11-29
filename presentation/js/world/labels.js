/**
 * HTML labels pinned to 3D points. Text stays sharp on a projector because it is real DOM text.
 * Each label is projected once per frame, then laid out so labels never collide: labels behind
 * the camera hide; a label that would be cut at the screen edge slides inside it; a label that
 * would sit on another label, the caption, the title or the side panel moves a little above or
 * below its point, and if no free place is near, the less important label hides. Importance
 * comes from the label's kind (pins over big tags over tags over town numbers).
 */
import * as THREE from 'three/webgpu';

const ANCHORS = { center: [-0.5, -0.5], left: [0, -0.5], right: [-1, -0.5], above: [-0.5, -1], below: [-0.5, 0], card: [0, -1] };
const HUD = ['#caption', '#scene-head', '#panel > *', '.dial', '.overlay > *'];
/** Places a label may move to when its own spot is taken, nearest first (in label widths, heights). */
const NUDGES = [[0, 0], [0, -1.15], [0, 1.15], [0.6, 0], [-0.6, 0], [0.6, -1.15], [-0.6, -1.15], [0, -2.3], [0, 2.3], [0.6, 1.15], [-0.6, 1.15]];

/** @param {object} a Box. @param {object} b Box. @returns {number} Overlap area. */
const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/**
 * Importance of a label from its classes.
 * @param {string} cls Class list. @returns {number} Priority.
 */
function priorityOf(cls) {
  if (/pinwrap/.test(cls)) return 3;
  if (/town-no/.test(cls)) return 0;
  if (/big/.test(cls)) return 2;
  return 1;
}

/**
 * Create the label layer.
 * @param {object} stage The stage API.
 * @param {HTMLElement} layer The #labels element.
 * @returns {object} Label API.
 */
export function createLabels(stage, layer) {
  const items = new Set();
  const v = new THREE.Vector3();
  let frame = 0;
  let hud = [];
  // The fixed text boxes are measured again the moment they change (a panel appears, a caption
  // is replaced), and every 12 frames while they move, so a label never sits under a new panel.
  let hudDirty = true;
  const hudRoot = document.getElementById('hud');
  if (hudRoot && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => { hudDirty = true; }).observe(hudRoot, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  }

  /** Measure a label (its size changes only when its text does). */
  const measure = (it) => { it.w = it.el.offsetWidth; it.h = it.el.offsetHeight; };

  stage.onTick(() => {
    if (!items.size) return;
    frame++;
    const W = layer.clientWidth;
    const Hh = layer.clientHeight;
    if (hudDirty || frame % 12 === 1) {
      hudDirty = false;
      // The side panel's card is drawn past its element (see show.css), so it gets a wider margin.
      hud = HUD.flatMap((sel) => [...document.querySelectorAll(sel)].map((el) => ({ el, card: sel === '#panel > *' })))
        .filter(({ el }) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && el.textContent.trim())
        .map(({ el, card }) => {
          const r = el.getBoundingClientRect();
          const px = card ? W * 0.018 + 10 : 10; const py = card ? Hh * 0.026 + 10 : 10;
          return { x: r.left - px, y: r.top - py, w: r.width + 2 * px, h: r.height + 2 * py };
        })
        .filter((b) => b.w > 16 && b.h > 16);
    }
    const live = [];
    for (const it of items) {
      it.getWorld(v);
      v.project(stage.camera);
      if (!(v.z < 1 && v.z > -1 && it.visible)) { it.el.style.visibility = 'hidden'; continue; }
      if (!it.w || frame % 60 === 0) measure(it);
      const px = (v.x * 0.5 + 0.5) * W + it.dx;
      const py = (-v.y * 0.5 + 0.5) * Hh + it.dy;
      live.push({ it, x: px + it.ax * it.w, y: py + it.ay * it.h });
    }
    // Most important first; each label takes the nearest free place, or hides.
    live.sort((a, b) => b.it.priority - a.it.priority);
    const placed = [];
    const m = Math.max(W, Hh) * 0.012;
    for (const L of live) {
      const { it } = L;
      // Slide inside the screen when only a little is cut off; hide when the point is far outside.
      let x = L.x; let y = L.y;
      const cx = Math.min(Math.max(x, m), W - m - it.w); const cy = Math.min(Math.max(y, m), Hh - m - it.h);
      if (Math.abs(cx - x) > it.w * 0.6 + 40 || Math.abs(cy - y) > it.h * 0.6 + 40) { it.el.style.visibility = 'hidden'; continue; }
      x = cx; y = cy;
      let spot = null;
      for (const [dx, dy] of NUDGES) {
        const box = { x: x + dx * it.w, y: y + dy * it.h, w: it.w, h: it.h };
        if (box.y < m || box.y + box.h > Hh - m || box.x < m || box.x + box.w > W - m) continue;
        const area = box.w * box.h;
        const hit = placed.some((p) => overlap(box, p) > 0.015 * Math.min(area, p.w * p.h)) || hud.some((hb) => overlap(box, hb) > 0.005 * area);
        if (!hit) { spot = box; break; }
        if (it.priority === 0) break; // town numbers never wander from their towers
      }
      if (!spot) { it.el.style.visibility = 'hidden'; continue; }
      placed.push(spot);
      it.el.style.visibility = 'visible';
      it.el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
    }
  });

  return {
    /**
     * Add a label.
     * @param {THREE.Vector3|THREE.Object3D} at A fixed point or an object to follow.
     * @param {string} html Inner HTML.
     * @param {{cls?: string, dx?: number, dy?: number, anchor?: string, tag?: string, priority?: number}} [o] Options.
     * anchor: "center" (default), "left", "right", "above", "below", "card".
     * @returns {object} Label handle with set(html), show(b), remove(), el.
     */
    add(at, html, o = {}) {
      const el = document.createElement(o.tag || 'div');
      el.className = o.cls || 'tag3d';
      el.innerHTML = html;
      el.style.visibility = 'hidden';
      layer.appendChild(el);
      const [ax, ay] = ANCHORS[o.anchor || 'center'];
      const getWorld = at.isObject3D ? (out) => at.getWorldPosition(out) : (out) => out.copy(at);
      const it = { el, getWorld, dx: o.dx || 0, dy: o.dy || 0, ax, ay, visible: true, priority: o.priority ?? priorityOf(el.className), w: 0, h: 0 };
      items.add(it);
      return {
        el,
        set(newHtml) { el.innerHTML = newHtml; measure(it); },
        show(b) { it.visible = b; if (!b) el.style.visibility = 'hidden'; },
        remove() {
          // Fade out over 250 ms, then drop the element.
          it.priority = -1;
          el.style.transition = 'opacity 250ms ease-out';
          el.style.opacity = '0';
          setTimeout(() => { items.delete(it); el.remove(); }, 260);
        },
      };
    },
    /** Remove every label. */
    clear() { for (const it of items) it.el.remove(); items.clear(); },
  };
}
