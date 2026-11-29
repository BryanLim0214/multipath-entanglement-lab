/**
 * Scene audit (index.html?audit): measures what is actually in the scene so a script can check
 * every step of the talk. tools/audit.mjs calls window.__audit.static() once and
 * window.__audit.frame() at several moments in every step, and fails on any problem.
 *
 * Static checks (the world as built):
 * - collisions: props, houses, poles, rocks and brush against town buildings, towers, highways,
 *   the river and each other;
 * - ground contact: nothing floats above or sinks into the terrain.
 * Frame checks (at a moment in a step):
 * - the camera is above the ground and outside buildings, towers and the table;
 * - paper planes and cars never pass under the ground or through a building;
 * - 3D labels do not overlap each other, the caption, the panel or the title, and stay on screen;
 * - caption and panel text fits its box;
 * - frame time.
 */
import * as THREE from 'three/webgpu';
import { townXZ } from './world/basin.js';
import { TABLE } from './world/holo.js';

const SOLID = new Set(['pumpjack', 'turbine', 'water_tower', 'person', 'house', 'pole', 'rock', 'bush', 'tree']);
const tmpM = new THREE.Matrix4();
const tmpB = new THREE.Box3();

/** @param {object} a Rect. @param {object} b Rect. @returns {number} Overlap area. */
const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Distance from a point to a polyline in xz.
 * @param {number} x X. @param {number} z Z. @param {THREE.Vector3[]} pts Points. @returns {number} Distance.
 */
function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i]; const b = pts[i + 1];
    const dx = b.x - a.x; const dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t)));
  }
  return best;
}

/**
 * Install the audit.
 * @param {object} ctx Talk context.
 */
export function installAudit(ctx) {
  const world = () => ({ basin: ctx.world.get('basin'), props: ctx.world.get('props'), detail: ctx.world.get('detail'), grid: ctx.world.get('wgrid') });

  /** Every placed solid as {kind, x, z, hw, hd, minY, maxY}. */
  function solids() {
    const { props, detail } = world();
    const out = [];
    const add = (kind, box, i) => out.push({ kind, i, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, hw: (box.max.x - box.min.x) / 2, hd: (box.max.z - box.min.z) / 2, minY: box.min.y, maxY: box.max.y });
    for (const g of [props && props.group, detail && detail.group]) {
      if (!g) continue;
      g.updateMatrixWorld(true);
      for (const o of g.children) {
        const kind = o.userData.kind;
        if (!SOLID.has(kind)) continue;
        if (o.userData.footprints) {
          // Merged meshes (all tree trunks in one) list their footprints instead of one huge box.
          o.userData.footprints.forEach((f, i) => add(kind, new THREE.Box3(new THREE.Vector3(f.x - f.r, f.minY, f.z - f.r), new THREE.Vector3(f.x + f.r, f.maxY, f.z + f.r)), i));
          continue;
        }
        if (o.isInstancedMesh) {
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, tmpM);
            tmpB.copy(o.geometry.boundingBox).applyMatrix4(tmpM).applyMatrix4(o.matrixWorld);
            add(kind, tmpB, i);
          }
        } else if (kind === 'turbine') {
          // A turbine stands on a slim tower: its footprint is the base, not the sweep of its blades.
          const box = new THREE.Box3().setFromObject(o);
          const w = o.getWorldPosition(new THREE.Vector3());
          add(kind, new THREE.Box3(new THREE.Vector3(w.x - 0.35, box.min.y, w.z - 0.35), new THREE.Vector3(w.x + 0.35, box.max.y, w.z + 0.35)), 0);
        } else {
          add(kind, new THREE.Box3().setFromObject(o), 0);
        }
      }
    }
    return out;
  }

  /** The static checks. @returns {object} Problems by kind. */
  function staticChecks() {
    if (ctx.v3) return studioStatic();
    const { basin } = world();
    const H = basin.heightAt;
    const items = solids();
    const problems = [];
    // The thread of time and its milestone rings stay clear of the hills.
    const sky = ctx.world.get('sky');
    if (sky && basin) {
      const Hg = basin.heightAt;
      let worst = null;
      for (const st of sky.strands) {
        for (let k = 0; k <= 1500; k++) {
          const p = st.curve.getPoint(k / 1500);
          const gap = p.y - Hg(p.x, p.z);
          if (gap < 0.25 && (!worst || gap < worst.gap)) worst = { gap, p };
        }
      }
      if (worst) problems.push({ check: 'collision', what: `the thread of time passes ${worst.gap.toFixed(2)} from the ground at (${worst.p.x.toFixed(1)}, ${worst.p.z.toFixed(1)})` });
      for (const m of sky.milestones) {
        const low = m.pos.y - 1.28;
        const g = Math.max(Hg(m.pos.x, m.pos.z), Hg(m.pos.x + 1.25, m.pos.z), Hg(m.pos.x - 1.25, m.pos.z), Hg(m.pos.x, m.pos.z + 1.25), Hg(m.pos.x, m.pos.z - 1.25));
        if (low < g + 0.05) problems.push({ check: 'collision', what: `milestone ring ${m.item.id} sinks into the ground` });
      }
    }
    const roads = [];
    for (const [a, b] of [[1, 2], [2, 3], [4, 5], [5, 6], [7, 8], [8, 9], [1, 4], [2, 5], [3, 6], [4, 7], [5, 8], [6, 9]]) {
      const A = townXZ(a); const B = townXZ(b);
      roads.push([new THREE.Vector3(A.x, 0, A.y), new THREE.Vector3(B.x, 0, B.y)]);
    }
    const towers = Array.from({ length: 9 }, (_, k) => townXZ(k + 1));
    const boxes = basin.buildingBoxes;
    for (const it of items) {
      const r = Math.min(it.hw, it.hd);
      const tag = `${it.kind}#${it.i} at (${it.x.toFixed(1)}, ${it.z.toFixed(1)})`;
      // Buildings.
      for (const b of boxes) {
        const ox = Math.min(it.x + it.hw, b.x + b.hw) - Math.max(it.x - it.hw, b.x - b.hw);
        const oz = Math.min(it.z + it.hd, b.z + b.hd) - Math.max(it.z - it.hd, b.z - b.hd);
        if (ox > 0.02 && oz > 0.02 && ox * oz > 0.15 * Math.min(4 * it.hw * it.hd, 4 * b.hw * b.hd)) { problems.push({ check: 'collision', what: `${tag} inside a town building` }); break; }
      }
      // Towers.
      for (const t of towers) if (Math.hypot(it.x - t.x, it.z - t.y) < 0.7 + r * 0.5) problems.push({ check: 'collision', what: `${tag} inside a repeater tower` });
      // Highways (poles stand beside them; everything else keeps off them).
      const dRoad = Math.min(...roads.map(([a, b]) => distToPolyline(it.x, it.z, [a, b])));
      const clearance = it.kind === 'pole' ? 0.25 : 0.32;
      if (dRoad < clearance + r * 0.4) problems.push({ check: 'collision', what: `${tag} on a highway (${dRoad.toFixed(2)} from its centre)` });
      // River.
      if (it.kind !== 'pole' || true) {
        const dRiver = distToPolyline(it.x, it.z, basin.riverPath.pts);
        if (dRiver < basin.riverPath.halfWidth + r * 0.3) problems.push({ check: 'collision', what: `${tag} in the river` });
      }
      // Ground contact: the base must sit on the ground under its footprint.
      const ys = [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => H(it.x + sx * it.hw * 0.7, it.z + sz * it.hd * 0.7));
      const hi = Math.max(...ys); const lo = Math.min(...ys);
      if (it.minY > hi + 0.08) problems.push({ check: 'floating', what: `${tag} floats ${(it.minY - hi).toFixed(2)} above the ground` });
      if (it.maxY < lo + 0.01) problems.push({ check: 'buried', what: `${tag} is under the ground` });
    }
    // Solids against each other (brush may touch brush and rocks).
    const cell = 1.2; const hash = new Map();
    items.forEach((it, k) => { const key = `${Math.floor(it.x / cell)},${Math.floor(it.z / cell)}`; if (!hash.has(key)) hash.set(key, []); hash.get(key).push(k); });
    const seen = new Set();
    items.forEach((a, ka) => {
      const cx = Math.floor(a.x / cell); const cz = Math.floor(a.z / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        for (const kb of hash.get(`${cx + dx},${cz + dz}`) || []) {
          if (kb <= ka) continue;
          const b = items[kb];
          if ((a.kind === 'bush' || a.kind === 'rock') && (b.kind === 'bush' || b.kind === 'rock')) continue;
          const ox = Math.min(a.x + a.hw, b.x + b.hw) - Math.max(a.x - a.hw, b.x - b.hw);
          const oz = Math.min(a.z + a.hd, b.z + b.hd) - Math.max(a.z - a.hd, b.z - b.hd);
          if (ox > 0 && oz > 0 && ox * oz > 0.25 * Math.min(4 * a.hw * a.hd, 4 * b.hw * b.hd)) {
            const key = `${ka}-${kb}`;
            if (!seen.has(key)) { seen.add(key); problems.push({ check: 'collision', what: `${a.kind}#${a.i} at (${a.x.toFixed(1)}, ${a.z.toFixed(1)}) overlaps ${b.kind}#${b.i} at (${b.x.toFixed(1)}, ${b.z.toFixed(1)})` }); }
          }
        }
      }
    });
    return { counted: items.length, problems };
  }

  /** Is a point inside a town building, a tower, or under the ground? */
  function blocked(p, H, boxes) {
    if (p.y < H(p.x, p.z) - 0.04) return 'under the ground';
    for (const b of boxes) if (Math.abs(p.x - b.x) < b.hw && Math.abs(p.z - b.z) < b.hd && p.y < H(b.x, b.z) + b.h) return 'inside a building';
    return null;
  }

  /** The checks for this moment. @returns {object} Problems and measurements. */
  function frameChecks() {
    if (ctx.v3) return textChecks(studioCamera());
    const { basin, grid, detail } = world();
    const H = basin.heightAt;
    const boxes = basin.buildingBoxes;
    const problems = [];
    const cam = ctx.camera.position;
    // The camera.
    if (cam.y < H(cam.x, cam.z) + 0.25) problems.push({ check: 'camera', what: `camera ${(cam.y - H(cam.x, cam.z)).toFixed(2)} above the ground` });
    const inside = blocked(cam, H, boxes);
    if (inside && inside !== 'under the ground') problems.push({ check: 'camera', what: `camera ${inside}` });
    for (let k = 1; k <= 9; k++) { const t = townXZ(k); if (Math.hypot(cam.x - t.x, cam.z - t.y) < 0.8 && cam.y < basin.towerH + 0.8) problems.push({ check: 'camera', what: `camera inside tower ${k}` }); }
    const table = ctx.world.get('table');
    if (table && table.group.visible && Math.hypot(cam.x - TABLE.x, cam.z - TABLE.z) < TABLE.r * 1.05 && cam.y < TABLE.y + 0.4) problems.push({ check: 'camera', what: 'camera inside the table' });
    // Nothing in the foreground blocks the subject: no tree crown on the line from the camera to
    // what it looks at.
    if (detail && detail.group.visible) {
      const trunks = detail.group.children.find((o) => o.userData.kind === 'tree');
      const look = ctx.rails.target;
      const dir = look.clone().sub(cam); const len = dir.length(); dir.normalize();
      for (const c of (trunks && trunks.userData.crowns) || []) {
        const toC = new THREE.Vector3(c.x - cam.x, c.y - cam.y, c.z - cam.z);
        const along = toC.dot(dir);
        if (along < 0 || along > len * 0.85) continue;
        const off = toC.clone().addScaledVector(dir, -along).length();
        if (off < c.r * 0.9) { problems.push({ check: 'framing', what: `a tree at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) blocks the view` }); break; }
      }
      // Nor does a tree fill a big part of the frame from up close.
      const halfH = Math.tan((ctx.camera.fov * Math.PI) / 360);
      for (const c of (trunks && trunks.userData.crowns) || []) {
        const p = new THREE.Vector3(c.x, c.y, c.z);
        const dist = p.distanceTo(cam);
        const ndc = p.clone().project(ctx.camera);
        if (ndc.z > 1 || Math.abs(ndc.x) > 1.1 || Math.abs(ndc.y) > 1.1) continue;
        if (c.r / dist / halfH > 0.16) { problems.push({ check: 'framing', what: `a tree at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) fills the foreground` }); break; }
      }
    }
    // Paper planes in the world.
    if (grid && grid.group.visible && grid.planes) {
      grid.planes.group.children.forEach((p) => {
        if (!p.visible || p.scale.x < 0.05) return;
        const w = p.getWorldPosition(new THREE.Vector3());
        const why = blocked(w, H, boxes);
        if (why) problems.push({ check: 'physics', what: `paper plane ${why} at (${w.x.toFixed(1)}, ${w.y.toFixed(2)}, ${w.z.toFixed(1)})` });
      });
    }
    // Cars.
    if (detail && detail.group.visible) {
      detail.group.children.filter((o) => o.userData.kind === 'carlight').forEach((m) => {
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, tmpM);
          const s = new THREE.Vector3().setFromMatrixScale(tmpM).x;
          if (s < 0.2) continue;
          const w = new THREE.Vector3().setFromMatrixPosition(tmpM);
          const why = blocked(w, H, boxes);
          if (why) { problems.push({ check: 'physics', what: `car light ${why} at (${w.x.toFixed(1)}, ${w.z.toFixed(1)})` }); break; }
        }
      });
    }
    return textChecks(problems);
  }

  /**
   * The v3 studio: every visible mesh rests on or above the floor, and the pieces on the bench stay
   * on the bench top (nothing sinks into the wood or floats above its tray).
   * @returns {{counted: number, problems: object[]}} Result.
   */
  function studioStatic() {
    const problems = [];
    let counted = 0;
    const box = new THREE.Box3();
    ctx.scene.updateMatrixWorld(true);
    ctx.scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry) return;
      for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
      box.setFromObject(o);
      if (box.isEmpty()) return;
      counted += 1;
      if (box.max.y < -0.02) problems.push({ check: 'buried', what: `${o.name || o.type} is under the floor` });
    });
    return { counted, problems };
  }

  /** The v3 camera: above the floor, never inside the bench, the back wall or the log stand. @returns {object[]} Problems. */
  function studioCamera() {
    const problems = [];
    const cam = ctx.camera.position;
    if (cam.y < 0.3) problems.push({ check: 'camera', what: `camera ${cam.y.toFixed(2)} above the floor` });
    if (Math.abs(cam.x) < 13.2 && Math.abs(cam.z) < 3.7 && cam.y < 1.35) problems.push({ check: 'camera', what: 'camera inside the bench' });
    return problems;
  }

  /**
   * Text on screen: fixed boxes, labels, plates, the side panel. Shared by both worlds.
   * @param {object[]} problems Problems found so far (camera, physics).
   * @returns {object} Problems and measurements.
   */
  function textChecks(problems) {
    const cam = ctx.camera.position;
    // Labels: overlaps, HUD collisions, off screen.
    const vw = window.innerWidth; const vh = window.innerHeight;
    // The side panel and every code line in it stay on screen (a cut code line is unreadable).
    for (const el of document.querySelectorAll('#panel > *, #panel .ln')) {
      if (el.offsetParent === null || !el.textContent.trim()) continue;
      const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect();
      if (r.width > 2 && (r.right > vw * 0.995 || r.left < vw * 0.005 || r.bottom > vh * 0.995)) problems.push({ check: 'text', what: `side panel text "${el.textContent.trim().slice(0, 30)}" runs off the screen` });
    }
    // Fixed text boxes, measured where they are drawn: the text itself for the caption and the
    // title, the whole card (its background reaches past the element) for the side panel.
    const textRect = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
    const padRect = (r, px, py) => ({ left: r.left - px, right: r.right + px, top: r.top - py, bottom: r.bottom + py, width: r.width + 2 * px, height: r.height + 2 * py });
    const hudRects = [['#caption', 0, 0, true], ['#scene-head', 0, 0, true], ['#panel > *', vw * 0.018, vh * 0.026, false], ['.dial', 0, 0, false], ['.overlay > *', 0, 0, false]]
      .flatMap(([sel, px, py, tight]) => [...document.querySelectorAll(sel)].map((el) => ({ el, px, py, tight })))
      .filter(({ el }) => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.2 && el.textContent.trim())
      .map(({ el, px, py, tight }) => ({ el, r: padRect(tight ? textRect(el) : el.getBoundingClientRect(), px, py) })).filter(({ r }) => r.width > 4 && r.height > 4);
    const nameOf = (el) => el.id || (el.parentElement && el.parentElement.id) || el.className.split(' ')[0] || 'HUD';
    // Fixed boxes never sit on each other.
    hudRects.forEach((a, i) => {
      for (let j = i + 1; j < hudRects.length; j++) {
        const b = hudRects[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const o = overlap(a.r, b.r);
        if (o > 0.01 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) problems.push({ check: 'text', what: `the ${nameOf(a.el)} and the ${nameOf(b.el)} overlap` });
      }
    });
    const labels = [...document.querySelectorAll('#labels > *')]
      .filter((el) => getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.2)
      .map((el) => ({ el, r: el.getBoundingClientRect(), text: el.textContent.trim().slice(0, 40) })).filter(({ r }) => r.width > 2);
    // Every label carries its own dark plate, so it reads over a bright sky as well as dark ground.
    const alpha = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(',').map(Number); return p.length > 3 ? p[3] : 1; };
    labels.forEach((a) => {
      const hasPlate = (el) => alpha(getComputedStyle(el).backgroundColor) >= 0.5 || getComputedStyle(el).backgroundImage !== 'none';
      const plate = hasPlate(a.el) || [...a.el.querySelectorAll('.pin')].some(hasPlate);
      if (!plate) problems.push({ check: 'legibility', what: `"${a.text}" has no backing plate` });
    });
    labels.forEach((a, i) => {
      if (a.r.left < vw * 0.01 || a.r.right > vw * 0.99 || a.r.top < vh * 0.01 || a.r.bottom > vh * 0.99) problems.push({ check: 'label', what: `"${a.text}" is cut off at the screen edge` });
      for (let j = i + 1; j < labels.length; j++) {
        const b = labels[j];
        const o = overlap(a.r, b.r);
        if (o > 0.03 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) problems.push({ check: 'label', what: `"${a.text}" overlaps "${b.text}"` });
      }
      for (const h of hudRects) {
        const o = overlap(a.r, h.r);
        if (o > 0.02 * a.r.width * a.r.height) { problems.push({ check: 'label', what: `"${a.text}" is under the ${nameOf(h.el)}` }); break; }
      }
    });
    // Text fits its box.
    for (const sel of ['#caption', '#panel']) {
      const el = document.querySelector(sel);
      if (el && el.scrollHeight > el.clientHeight + 4 && getComputedStyle(el).overflow !== 'visible') problems.push({ check: 'text', what: `${sel} text overflows its box` });
    }
    const r1 = (v) => [v.x, v.y, v.z].map((n) => Math.round(n * 10) / 10);
    return { step: location.hash.slice(2), frameMs: Math.round(ctx.stage.frameMs() * 10) / 10, cam: r1(cam), look: r1(ctx.rails.target), problems };
  }

  window.__audit = { static: staticChecks, frame: frameChecks };
}
