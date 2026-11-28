/**
 * HTML labels pinned to 3D points. Text stays sharp on a projector because it is real DOM text.
 * Each label is projected once per frame; labels behind the camera or outside the view hide.
 */
import * as THREE from 'three/webgpu';

/**
 * Create the label layer.
 * @param {object} stage The stage API.
 * @param {HTMLElement} layer The #labels element.
 * @returns {object} Label API.
 */
export function createLabels(stage, layer) {
  const items = new Set();
  const v = new THREE.Vector3();

  stage.onTick(() => {
    if (!items.size) return;
    const w = layer.clientWidth;
    const h = layer.clientHeight;
    for (const it of items) {
      it.getWorld(v);
      v.project(stage.camera);
      const visible = v.z < 1 && v.z > -1 && it.visible;
      if (!visible) { it.el.style.visibility = 'hidden'; continue; }
      const x = (v.x * 0.5 + 0.5) * w + it.dx;
      const y = (-v.y * 0.5 + 0.5) * h + it.dy;
      it.el.style.visibility = 'visible';
      it.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${it.ax}, ${it.ay})`;
    }
  });

  return {
    /**
     * Add a label.
     * @param {THREE.Vector3|THREE.Object3D} at A fixed point or an object to follow.
     * @param {string} html Inner HTML.
     * @param {{cls?: string, dx?: number, dy?: number, anchor?: string, tag?: string}} [o] Options.
     * anchor: "center" (default), "left", "right", "above", "below", "card".
     * @returns {object} Label handle with set(html), show(b), remove(), el.
     */
    add(at, html, o = {}) {
      const el = document.createElement(o.tag || 'div');
      el.className = o.cls || 'tag3d';
      el.innerHTML = html;
      el.style.visibility = 'hidden';
      layer.appendChild(el);
      const anchors = { center: ['-50%', '-50%'], left: ['0%', '-50%'], right: ['-100%', '-50%'], above: ['-50%', '-100%'], below: ['-50%', '0%'], card: ['0%', '-100%'] };
      const [ax, ay] = anchors[o.anchor || 'center'];
      const getWorld = at.isObject3D ? (out) => at.getWorldPosition(out) : (out) => out.copy(at);
      const it = { el, getWorld, dx: o.dx || 0, dy: o.dy || 0, ax, ay, visible: true };
      items.add(it);
      return {
        el,
        set(newHtml) { el.innerHTML = newHtml; },
        show(b) { it.visible = b; if (!b) el.style.visibility = 'hidden'; },
        remove() {
          // Fade out over 250 ms, then drop the element.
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
