/**
 * Two instanced props of the v3 studio: the time strip (100 slot tiles in 10 windows of 10,
 * floating behind the trays on a thin rail) and the run cards (30 thin cards that sit in a pile
 * at the front right of the bench and can fan out). Each is one draw call.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { smoothstep, max, instanceColor } from 'three/tsl';
import { glowMRT, PALETTE } from '../world/stage.js';
import { BENCH, STRIP, CARDS } from './layout.js';

const UNLIT = new THREE.Color(0x2e3b5c);
const PORCELAIN = new THREE.Color(0xe9e2d6);
const GOLD = new THREE.Color(PALETTE.gold);
const PORCELAIN_DARK = new THREE.Color(0xbfb7a8);
const secs = (ctx, s) => (ctx.reduced ? 0 : s);

/**
 * The time strip.
 * @param {object} ctx Talk context.
 * @returns {object} Strip API: slotPos, windowCenter, lightWindow, markSlot, setCursor, windowLabels, reset.
 */
export function createStrip(ctx) {
  const S = STRIP;
  const count = S.windows * S.perWindow;
  const windowW = (S.perWindow - 1) * S.pitch + S.tileW;
  const total = S.windows * windowW + (S.windows - 1) * S.gap;
  const x0 = -total / 2;
  const group = new THREE.Group();
  group.name = 'strip';

  const material = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.1 });
  // Tiles glow only when their colour is bright (lit windows, marked slots); a dim tile stays matte.
  const lit = smoothstep(0.45, 0.8, max(instanceColor.r, max(instanceColor.g, instanceColor.b)));
  material.emissiveNode = instanceColor.mul(lit);
  glowMRT(material, lit.mul(0.9));
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(S.tileW, S.tileH, 0.06), material, count);
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const tmp = new THREE.Object3D();
  const slotX = (i) => x0 + Math.floor((i - 1) / S.perWindow) * (windowW + S.gap) + ((i - 1) % S.perWindow) * S.pitch + S.tileW / 2;
  for (let i = 1; i <= count; i++) {
    tmp.position.set(slotX(i), S.y, S.z);
    tmp.updateMatrix();
    mesh.setMatrixAt(i - 1, tmp.matrix);
    mesh.setColorAt(i - 1, UNLIT);
  }
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);

  // A slim rail behind the tiles, held by two posts that stand on the bench.
  const dark = new THREE.MeshStandardNodeMaterial({ color: 0x10162a, roughness: 0.6, metalness: 0.2 });
  const rail = new THREE.Mesh(new THREE.BoxGeometry(total + 0.7, S.tileH + 0.22, 0.05), dark);
  rail.position.set(0, S.y, S.z - 0.06);
  const posts = [-1, 1].map((sx) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.07, S.y + 0.35 - BENCH.top, 0.07), dark);
    p.position.set(sx * (total / 2 + 0.3), (S.y + 0.35 + BENCH.top) / 2, S.z - 0.06);
    return p;
  });
  group.add(rail, ...posts);

  const cursor = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), glowMRT(new THREE.MeshBasicNodeMaterial({ color: PALETTE.gold }), 1.4));
  cursor.visible = false;
  group.add(cursor);

  const live = new Set();
  const labelHandles = [];
  const color = new THREE.Color();
  const setColor = (i, hex) => { mesh.setColorAt(i - 1, hex === null ? UNLIT : color.set(hex)); mesh.instanceColor.needsUpdate = true; };
  for (let w = 1; w <= S.windows; w++) {
    const c = new THREE.Vector3(x0 + (w - 1) * (windowW + S.gap) + windowW / 2, S.y + S.tileH / 2 + 0.38, S.z);
    const h = ctx.labels.add(c, String(w), { cls: 'tag3d small', anchor: 'above' });
    h.show(false);
    labelHandles.push(h);
  }

  const api = {
    group,
    /** @param {number} i Slot 1..100. @returns {THREE.Vector3} World position of that tile's centre. */
    slotPos(i) { return new THREE.Vector3(slotX(i), S.y, S.z); },
    /** @param {number} w Window 1..10. @returns {THREE.Vector3} World position of that window's centre. */
    windowCenter(w) { return new THREE.Vector3(x0 + (w - 1) * (windowW + S.gap) + windowW / 2, S.y, S.z); },
    /**
     * Light or dim the ten tiles of a window.
     * @param {number} w Window 1..10. @param {boolean} on Lit (true) or dim (false).
     * @param {{hex?: number, stagger?: number}} [o] Colour, and seconds between tiles (0 = all at once).
     */
    lightWindow(w, on, o = {}) {
      const first = (w - 1) * S.perWindow + 1;
      for (let k = 0; k < S.perWindow; k++) {
        const paint = () => setColor(first + k, on ? (o.hex ?? PALETTE.gold) : null);
        const d = secs(ctx, (o.stagger ?? 0) * k);
        if (d > 0) live.add(gsap.delayedCall(d, paint)); else paint();
      }
    },
    /** @param {number} i Slot 1..100. @param {number|null} hex Colour (null puts the tile back to dim). */
    markSlot(i, hex) { setColor(i, hex); },
    /**
     * Move the cursor (a small gold marker under the tiles) to a slot.
     * @param {number|null} slot Slot 1..100, or null to hide it. @param {{instant?: boolean}} [o] Skip the slide.
     */
    setCursor(slot, o = {}) {
      if (slot == null) { cursor.visible = false; return; }
      const x = slotX(slot); const y = S.y - S.tileH / 2 - 0.2;
      if (!cursor.visible || o.instant || ctx.reduced) { cursor.position.set(x, y, S.z); cursor.visible = true; return; }
      live.add(gsap.to(cursor.position, { x, y, z: S.z, duration: 0.35, ease: 'power2.out' }));
    },
    /** @param {boolean} on Show or hide the window numbers 1..10 above the strip. */
    windowLabels(on) { labelHandles.forEach((h) => h.show(on)); },
    /** All tiles dim, cursor hidden, window numbers hidden. */
    reset() {
      live.forEach((t) => t.kill()); live.clear();
      for (let i = 1; i <= count; i++) mesh.setColorAt(i - 1, UNLIT);
      mesh.instanceColor.needsUpdate = true;
      cursor.visible = false;
      api.windowLabels(false);
    },
  };
  return api;
}

/**
 * The run cards: 30 thin cards in a pile that can fan out in a row.
 * @param {object} ctx Talk context.
 * @returns {object} Cards API: stack, fan, highlight, reset.
 */
export function createRunCards(ctx) {
  const C = CARDS;
  const group = new THREE.Group();
  group.name = 'cards';
  const material = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.6 });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(C.w, C.h, 0.03), material, C.count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh);
  const st = Array.from({ length: C.count }, () => ({ p: 0, lift: 0 }));
  const live = new Set();
  const o = new THREE.Object3D();
  let fanN = 0; let hl = null;
  const spacing = () => Math.min(0.5, 7.5 / Math.max(1, fanN));

  /** Write every card's matrix from its pile slot, its fan slot and how far it has travelled between them. */
  const apply = () => {
    for (let i = 0; i < C.count; i++) {
      const s = st[i];
      // Card 0 is on top of the pile, so the cards that leave first never leave a gap below them.
      const pile = new THREE.Vector3(C.x + ((i * 7) % 5 - 2) * 0.012, BENCH.top + 0.02 + (C.count - 1 - i) * 0.034, C.z);
      const fan = new THREE.Vector3(C.x - 0.95 - i * spacing(), BENCH.top + 0.02 + (C.h / 2) * Math.cos(0.3), C.z);
      o.position.lerpVectors(pile, fan, s.p);
      o.position.y += Math.sin(s.p * Math.PI) * 0.5 + s.lift;
      o.rotation.order = 'YXZ';
      o.rotation.set(-Math.PI / 2 + (Math.PI / 2 - 0.3) * s.p - s.lift * 0.2, (1 - s.p) * (((i * 5) % 7) - 3) * 0.03 + s.p * (i - (fanN - 1) / 2) * 0.025, 0);
      o.scale.setScalar(1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, i === hl ? GOLD : i % 2 ? PORCELAIN_DARK : PORCELAIN);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  };

  /** Tween the cards' travel to the given fan size. @param {number} n Cards fanned. @param {number} d Seconds. */
  const goto = (n, d) => {
    live.forEach((t) => t.kill()); live.clear();
    fanN = n;
    st.forEach((s, i) => {
      const to = i < n ? 1 : 0;
      if (d <= 0) { s.p = to; return; }
      live.add(gsap.to(s, { p: to, duration: d, delay: i < n ? i * 0.025 : 0, ease: 'power2.inOut', onUpdate: apply }));
    });
    apply();
  };

  const api = {
    group,
    /** Put all 30 cards in the pile. @param {{instant?: boolean}} [opt] Skip the motion. */
    stack(opt = {}) { hl = null; st.forEach((s) => { s.lift = 0; }); goto(0, opt.instant ? 0 : secs(ctx, 0.6)); },
    /** Spread the first n cards in a row to the left of the pile. @param {number} n Cards (1..30). @param {{instant?: boolean}} [opt] Skip the motion. */
    fan(n, opt = {}) { goto(Math.max(0, Math.min(C.count, n)), opt.instant ? 0 : secs(ctx, 0.9)); },
    /** @param {number|null} i Card index 0..29 to lift and turn gold; null clears. */
    highlight(i) {
      hl = i;
      st.forEach((s, k) => { live.add(gsap.to(s, { lift: k === i ? 0.3 : 0, duration: secs(ctx, 0.3), onUpdate: apply })); });
      apply();
    },
    /** @param {number} i Card 0..29. @returns {THREE.Vector3} World position of that card's centre. */
    cardPos(i) { const s = st[i]; return new THREE.Vector3().fromArray(mesh.instanceMatrix.array, i * 16 + 12).setY(BENCH.top + 0.4 + s.lift); },
    /** Back to the pile. */
    reset() { live.forEach((t) => t.kill()); live.clear(); st.forEach((s) => { gsap.killTweensOf(s); }); hl = null; fanN = 0; st.forEach((s) => { s.p = 0; s.lift = 0; }); apply(); },
  };
  apply();
  return api;
}
