/**
 * The table-top networks of the v3 studio: the 3 by 3 model on its tray, a small reusable network
 * (the two-route map and the change route), the four-qubit swap rig and the change tray with its
 * pairs and limit gauge. Each piece is built once, hidden or shown by the studio, and driven by
 * the scene modules through the small APIs returned here.
 */
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gsap } from 'gsap';
import { createGrid, SLOTS } from '../world/grid.js';
import { makeCity, makeRoad, makeArc, makeBeads, strandMaterial, porcelainMaterial, PALETTE, disposeDeep } from '../world/kit.js';
import { glowMRT } from '../world/stage.js';
import { TRAY_Y, TRAYS } from './layout.js';

const ROAD_DIM = 0x8b8170;
const QUBIT = new THREE.SphereGeometry(1, 28, 20);
const WHITE_WARM = 0xfff1d6;

/** @param {object} ctx Talk context. @param {number} s Seconds. @returns {number} s, or 0 with reduced motion. */
const secs = (ctx, s) => (ctx.reduced ? 0 : s);

/**
 * Add a persistent label (owned by the studio, not by a scene step) and remember it.
 * @param {object} ctx Talk context. @param {THREE.Vector3|THREE.Object3D} at Point or object.
 * @param {string} html Text. @param {object} o Label options. @param {object[]} into List that owns the handle.
 * @returns {object} Label handle, hidden to start with.
 */
function addLabel(ctx, at, html, o, into) {
  const h = ctx.labels.add(at, html, o);
  h.show(false);
  into.push(h);
  return h;
}

/**
 * The 3 by 3 model: porcelain stations on the tray, numbered 1..9 row-major (1 top-left from the front).
 * @param {object} ctx Talk context.
 * @returns {object} Model API (see the report for the list).
 */
export function createModelTable(ctx) {
  const t = TRAYS.model;
  const R = 0.34;
  const N = 8; // pair slots drawn on each link
  const grid = createGrid(ctx, { origin: [t.x, TRAY_Y + R, t.z], spacing: 1.8, skin: 'classic' });
  ctx.scene.remove(grid.group);
  const group = new THREE.Group();
  group.name = 'model';
  group.add(grid.group);
  grid.group.visible = true;
  // The grid's own seats, slot marks, paper planes and dust are not used on the tray; dropping them saves draw calls and triangles.
  [...grid.group.children].forEach((c) => { if ((c.isInstancedMesh && c.count === grid.keys.length * SLOTS) || c.isPoints) grid.group.remove(c); });
  grid.group.remove(grid.planes.group);
  for (const c of grid.cities.values()) c.mesh.scale.setScalar(R);
  for (const r of grid.roads.values()) r.u.color.value.set(ROAD_DIM);
  const pairs = makeBeads(grid.keys.length * N, { radius: 0.085, glow: 1.4, color: PALETTE.gold });
  const tries = makeBeads(32, { radius: 0.095, glow: 1.8, color: 0xffffff });
  grid.group.add(pairs.mesh, tries.mesh);
  const live = new Set();
  const track = (tw) => { live.add(tw); return tw; };
  const counts = new Map();
  let nextTry = 0;
  const labelHandles = [];
  for (const c of grid.cities.values()) addLabel(ctx, grid.worldPos(c.id).add(new THREE.Vector3(0, R + 0.28, 0)), String(c.id), { cls: 'tag3d town-no', anchor: 'above' }, labelHandles);

  const link = (a, b) => grid.road(`${a}-${b}`);
  const slotLocal = (road, k) => grid.cities.get(road.a).pos.clone().lerp(grid.cities.get(road.b).pos, 0.18 + (0.64 * k) / (N - 1)).add(new THREE.Vector3(0, 0.17, 0));
  const paint = (road, n, hex = PALETTE.gold, scales = null) => {
    for (let k = 0; k < N; k++) pairs.set(road.index * N + k, slotLocal(road, k), k < n ? (scales ? scales[k] : 1) : 0, hex);
    counts.set(road.key, n);
  };

  const api = {
    group, grid,
    /** @param {number} id Station 1..9. @returns {THREE.Vector3} Its world position (the sphere's centre). */
    station(id) { return grid.worldPos(id); },
    /** @param {number} a Station. @param {number} b Station. @returns {{from: THREE.Vector3, to: THREE.Vector3, mid: THREE.Vector3, slot: (k:number)=>THREE.Vector3}} The link between two neighbours, in world space. */
    link(a, b) {
      const r = link(a, b);
      const w = (v) => grid.group.localToWorld(v.clone());
      return { from: api.station(a), to: api.station(b), mid: api.station(a).lerp(api.station(b), 0.5), slot: (k) => w(slotLocal(r, k)) };
    },
    /**
     * Light a route's links in a colour (the others stay plain).
     * @param {number[]} ids Station ids in order. @param {number} hex Colour. @param {number} [glow] Glow amount.
     */
    lightRoute(ids, hex, glow = 1.3) {
      for (let i = 0; i + 1 < ids.length; i++) {
        const r = link(ids[i], ids[i + 1]);
        r.u.color.value.set(hex);
        track(gsap.to(r.u.glow, { value: glow, duration: secs(ctx, 0.4) }));
      }
    },
    /** Put every link back to plain. */
    dimRoutes() { for (const r of grid.roads.values()) { r.u.color.value.set(ROAD_DIM); r.u.glow.value = 0; } },
    /**
     * Show n short pairs (gold beads) on a link. A27: n pairs per window; every bead is one pair on that link.
     * @param {number} a Station. @param {number} b Station. @param {number} n Pairs (0..8).
     * @param {{hex?: number, instant?: boolean}} [o] Colour, and skip the pop-in.
     */
    showPairs(a, b, n, o = {}) {
      const r = link(a, b);
      const m = Math.min(N, n);
      if (o.instant || ctx.reduced) { paint(r, m, o.hex); return; }
      const s = { k: 0 };
      track(gsap.to(s, { k: m, duration: 0.12 * m + 0.2, ease: 'none', onUpdate: () => paint(r, Math.floor(s.k + 0.001), o.hex) , onComplete: () => paint(r, m, o.hex) }));
    },
    /**
     * Fly try-markers over a link, one per outcome. A success lands as a gold pair, a failure turns red and falls.
     * @param {number} a Station the tries start from. @param {number} b Station they head for.
     * @param {boolean[]} outcomes One entry per try (true = the pair was made).
     * @param {{gap?: number, speed?: number, hex?: number}} [o] Seconds between tries, speed factor, pair colour.
     * @returns {Promise<number>} Resolves with the number of successes when every marker has landed or fallen.
     */
    flyTries(a, b, outcomes, o = {}) {
      const r = link(a, b);
      const speed = o.speed ?? 1; const gap = o.gap ?? 0.28;
      const pa = grid.cities.get(a).pos; const pb = grid.cities.get(b).pos;
      let landed = counts.get(r.key) || 0;
      const jobs = outcomes.map((ok, i) => new Promise((resolve) => {
        const id = nextTry++ % 32;
        const target = ok ? slotLocal(r, landed++) : pa.clone().lerp(pb, 0.3 + 0.4 * ((i * 0.37) % 1)).add(new THREE.Vector3(0, 0.17, 0));
        const start = pa.clone().add(new THREE.Vector3(0, 0.2, 0));
        const peak = start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 0.75, 0));
        const curve = new THREE.QuadraticBezierCurve3(start, peak, target);
        const st = { t: 0 };
        const tmp = new THREE.Vector3();
        const tl = track(gsap.timeline({ delay: secs(ctx, i * gap / speed), onComplete: resolve }));
        tl.to(st, { t: 1, duration: secs(ctx, 0.9 / speed), ease: 'power1.inOut', onUpdate: () => tries.set(id, curve.getPoint(st.t, tmp), 1, 0xffffff) });
        if (ok) {
          const n = landed;
          tl.call(() => { tries.set(id, target, 0); paint(r, n, o.hex); });
        } else {
          const drop = { y: 0 };
          tl.call(() => tries.set(id, target, 1, PALETTE.fail));
          tl.to(drop, { y: -(R + 0.15), duration: secs(ctx, 0.5), ease: 'power2.in', onUpdate: () => tries.set(id, target.clone().add(new THREE.Vector3(0, drop.y, 0)), 1, PALETTE.fail) });
          tl.to(drop, { y: drop.y, duration: secs(ctx, 0.3), onComplete: () => tries.set(id, target, 0) });
        }
      }));
      return Promise.all(jobs).then(() => outcomes.filter(Boolean).length);
    },
    /**
     * Draw an endpoint-pair arc along a route.
     * @param {number[]} ids Station ids. @param {number} hex Colour. @param {object} [o] Options of grid.arc (lift, instant, duration, radius).
     * @returns {object} Arc handle with remove() and fade().
     */
    arc(ids, hex, o = {}) { return grid.arc(ids, hex, { radius: 0.05, lift: 0.7, ...o }); },
    /** @param {number} id Station. @param {number} hex Colour. Flash a station. */
    pulse(id, hex) { grid.pulse(id, hex, { ring: false }); },
    /** @param {boolean} on Show or hide the station numbers 1..9. */
    labels(on) { labelHandles.forEach((h) => h.show(on)); },
    /** Back to the plain model: no arcs, pairs, tries or lit routes. */
    reset() {
      live.forEach((tw) => tw.kill());
      live.clear();
      grid.reset();
      pairs.hideAll(); tries.hideAll();
      counts.clear(); nextTry = 0;
      api.dimRoutes();
      for (const c of grid.cities.values()) { c.u.emit.value = 0; gsap.killTweensOf(c.u.emit); }
    },
  };
  return api;
}

/**
 * A small free-form network on a tray (the two-route map, the change route).
 * @param {object} ctx Talk context.
 * @param {{origin: number[], nodes: Record<string, number[]>, links: number[][], r?: number}} spec World origin, node positions [x, z] (z grows toward the audience), links as pairs of ids, station radius.
 * @returns {object} Network API.
 */
export function createMiniNet(ctx, spec) {
  const r = spec.r ?? 0.2;
  const group = new THREE.Group();
  group.position.set(...spec.origin);
  const cities = new Map();
  for (const [id, [x, z]] of Object.entries(spec.nodes)) {
    const pos = new THREE.Vector3(x, 0, z);
    const city = makeCity(pos, r);
    group.add(city.group);
    cities.set(Number(id), { id: Number(id), pos, ...city });
  }
  const roads = new Map();
  const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
  for (const [a, b] of spec.links) {
    const road = makeRoad(cities.get(a).pos, cities.get(b).pos, { radius: 0.04, color: ROAD_DIM });
    group.add(road.mesh);
    roads.set(key(a, b), { a, b, ...road });
  }
  const arcs = new Set();
  const live = new Set();
  const counters = new Map();
  const idLabels = [];
  const world = (v) => group.localToWorld(v.clone());
  for (const c of cities.values()) addLabel(ctx, world(c.pos).add(new THREE.Vector3(0, r + 0.26, 0)), String(c.id), { cls: 'tag3d town-no', anchor: 'above' }, idLabels);

  const api = {
    group, cities, roads,
    /** @param {number} id Station. @returns {THREE.Vector3} World position of the station's centre. */
    pos(id) { return world(cities.get(id).pos); },
    /** @param {number} a Station. @param {number} b Station. @returns {THREE.Vector3} World midpoint of the link. */
    mid(a, b) { return api.pos(a).lerp(api.pos(b), 0.5); },
    /** Light the links of a route in a colour. @param {number[]} ids Stations. @param {number} hex Colour. @param {number} [glow] Glow. */
    lightRoute(ids, hex, glow = 1.3) {
      for (let i = 0; i + 1 < ids.length; i++) {
        const rd = roads.get(key(ids[i], ids[i + 1]));
        rd.u.color.value.set(hex);
        live.add(gsap.to(rd.u.glow, { value: glow, duration: secs(ctx, 0.4) }));
      }
    },
    /** Every link back to plain. */
    dimRoutes() { for (const rd of roads.values()) { rd.u.color.value.set(ROAD_DIM); rd.u.glow.value = 0; } },
    /**
     * Draw an arc over a route.
     * @param {number[]} ids Stations. @param {number} hex Colour.
     * @param {{lift?: number, radius?: number, duration?: number, instant?: boolean}} [o] Options.
     * @returns {object} Arc handle with remove() and fade().
     */
    arc(ids, hex, o = {}) {
      const arc = makeArc(ids.map((id) => cities.get(id).pos), hex, { lift: o.lift ?? 0.8, radius: o.radius ?? 0.05, glow: 1.2 });
      group.add(arc.mesh);
      arcs.add(arc);
      if (o.instant || ctx.reduced) arc.u.progress.value = 1;
      else {
        arc.u.progress.value = 0; arc.u.head.value = 1;
        live.add(gsap.to(arc.u.progress, { value: 1, duration: o.duration ?? 1.0, ease: 'power2.inOut', onComplete: () => gsap.to(arc.u.head, { value: 0, duration: 0.5 }) }));
      }
      arc.remove = () => { group.remove(arc.mesh); disposeDeep(arc.mesh); arcs.delete(arc); };
      arc.fade = (d = 0.5) => new Promise((resolve) => live.add(gsap.to(arc.u.alpha, { value: 0, duration: secs(ctx, d), onComplete: () => { arc.remove(); resolve(); } })));
      return arc;
    },
    /** @param {number} id Station. @param {number} hex Colour. Flash a station. */
    pulse(id, hex) {
      const c = cities.get(id);
      c.u.emitColor.value.set(hex);
      live.add(gsap.fromTo(c.u.emit, { value: 1.4 }, { value: 0, duration: secs(ctx, 1.0), ease: 'power2.out' }));
    },
    /**
     * Put a short text (a try counter) above a link.
     * @param {number} a Station. @param {number} b Station. @param {string} html Text, given by the caller.
     * @param {string} [cls] Extra class for the colour (sp, mp, gold).
     */
    setTries(a, b, html, cls = '') {
      const k = key(a, b);
      if (counters.has(k)) { counters.get(k).set(html); return; }
      const h = ctx.labels.add(api.mid(a, b).add(new THREE.Vector3(0, 0.3, 0)), html, { cls: `tag3d small ${cls}`, anchor: 'above' });
      counters.set(k, h);
    },
    /** Remove every try counter. */
    clearTries() { counters.forEach((h) => h.remove()); counters.clear(); },
    /** @param {boolean} on Show or hide the station numbers. */
    labels(on) { idLabels.forEach((h) => h.show(on)); },
    clearArcs() { for (const a of [...arcs]) a.remove(); },
    /** Back to plain stations and links, no arcs, no counters. */
    reset() {
      live.forEach((tw) => tw.kill()); live.clear();
      api.clearArcs(); api.clearTries(); api.dimRoutes();
      for (const c of cities.values()) c.u.emit.value = 0;
    },
  };
  return api;
}

/**
 * The two-route map of Part B: stations 1..6, two separate three-link routes (the same shape as BRANCH_NODES in world2.js).
 * @param {object} ctx Talk context.
 * @returns {object} A mini network.
 */
export function createTwoRouteMap(ctx) {
  const t = TRAYS.sim;
  return createMiniNet(ctx, {
    origin: [t.x + 1.6, TRAY_Y + 0.2, t.z - 1.0],
    nodes: { 1: [-2.5, 0], 2: [-0.85, -0.75], 3: [0.85, -0.75], 4: [-0.85, 0.75], 5: [0.85, 0.75], 6: [2.5, 0] },
    links: [[1, 2], [2, 3], [3, 6], [1, 4], [4, 5], [5, 6]],
  });
}

/**
 * The four-qubit swap rig: stations A, B, C in a row; A1 at A, B1 and B2 at B, C1 at C.
 * @param {object} ctx Talk context.
 * @returns {object} Rig API: showPairs, measureB, sendMessage, correctC, longPair, reset, labels.
 */
export function createSimRig(ctx) {
  const t = TRAYS.sim;
  const group = new THREE.Group();
  group.name = 'rig';
  group.position.set(t.x, TRAY_Y, t.z);
  const STATION = { A: [-1.5, 1.15], B: [0.9, 1.15], C: [3.3, 1.15] };
  const Y = 0.55;
  const QPOS = { A1: [-1.5, Y, 1.15], B1: [0.6, Y, 1.15], B2: [1.2, Y, 1.15], C1: [3.3, Y, 1.15] };
  const padMat = new THREE.MeshStandardNodeMaterial({ color: 0x9c7d4a, roughness: 0.4, metalness: 0.5 });
  group.add(new THREE.Mesh(mergeGeometries(Object.values(STATION).map(([x, z]) => new THREE.CylinderGeometry(0.62, 0.66, 0.06, 40).translate(x, 0.03, z))), padMat));
  const qubits = {};
  for (const [name, p] of Object.entries(QPOS)) {
    const { material, u } = porcelainMaterial(0xe9eef8);
    const mesh = new THREE.Mesh(QUBIT, material);
    mesh.position.set(...p);
    group.add(mesh);
    qubits[name] = { name, mesh, u, local: new THREE.Vector3(...p) };
  }
  const live = new Set();
  const track = (tw) => { live.add(tw); return tw; };
  const arcs = new Set();
  const labelHandles = [];
  const world = (v) => group.localToWorld(v.clone());
  const rest = () => {
    for (const q of Object.values(qubits)) {
      q.mesh.scale.setScalar(0.2);
      q.u.emitColor.value.set(0x9fd8ff); q.u.emit.value = 0.8; q.u.alpha.value = 1;
    }
  };
  rest();
  for (const q of Object.values(qubits)) addLabel(ctx, world(q.local).add(new THREE.Vector3(0, 0.42, 0)), q.name, { cls: 'tag3d', anchor: 'above' }, labelHandles);
  for (const [name, [x, z]] of Object.entries(STATION)) addLabel(ctx, world(new THREE.Vector3(x, 0.06, z + 0.72)), name, { cls: 'tag3d small', anchor: 'below' }, labelHandles);

  /** Seconds for one rig move: none when reduced motion is on or the step is a jump back. */
  const sc = (o, s) => (ctx.reduced || o.instant ? 0 : s);
  /** Draw an arc between two qubits (progress 0 to 1 over d seconds). */
  const link = (a, b, hex, lift, d) => {
    const arc = makeArc([qubits[a].local, qubits[b].local], hex, { lift, radius: 0.045, glow: 1.3 });
    group.add(arc.mesh);
    arcs.add(arc);
    arc.u.progress.value = 0; arc.u.head.value = 1;
    arc.remove = () => { group.remove(arc.mesh); disposeDeep(arc.mesh); arcs.delete(arc); };
    return new Promise((resolve) => {
      if (ctx.reduced || !d) { arc.u.progress.value = 1; arc.u.head.value = 0; resolve(arc); return; }
      track(gsap.to(arc.u.progress, { value: 1, duration: d, ease: 'power2.inOut', onComplete: () => { gsap.to(arc.u.head, { value: 0, duration: 0.4 }); resolve(arc); } }));
    });
  };
  let shortArcs = [];
  let longArc = null;
  let msg = null;

  const api = {
    group, qubits,
    /** @param {string} name A1, B1, B2 or C1. @returns {THREE.Vector3} World position of that qubit. */
    qubit(name) { return world(qubits[name].local); },
    /** Draw the two short pairs A1-B1 and B2-C1. @param {{instant?: boolean}} [o] Skip the motion. @returns {Promise<void>} Resolves when both are drawn. */
    showPairs(o = {}) {
      return Promise.all([link('A1', 'B1', PALETTE.gold, 0.45, sc(o, 1.0)), link('B2', 'C1', PALETTE.gold, 0.45, sc(o, 1.0))]).then((a) => { shortArcs = a; });
    },
    /** B measures both its qubits: they flash and dim, and the two short links dissolve. @param {{instant?: boolean}} [o] Skip the motion. @returns {Promise<void>} Resolves when done. */
    measureB(o = {}) {
      return new Promise((resolve) => {
        const tl = track(gsap.timeline({ onComplete: resolve }));
        for (const n of ['B1', 'B2']) {
          const q = qubits[n];
          tl.call(() => q.u.emitColor.value.set(0xffffff), null, 0);
          tl.to(q.u.emit, { value: 2.6, duration: sc(o, 0.25), ease: 'power2.out' }, 0);
          tl.to(q.mesh.scale, { x: 0.27, y: 0.27, z: 0.27, duration: sc(o, 0.25) }, 0);
          tl.to(q.u.emit, { value: 0.04, duration: sc(o, 0.7), ease: 'power2.in' }, sc(o, 0.3));
          tl.to(q.mesh.scale, { x: 0.15, y: 0.15, z: 0.15, duration: sc(o, 0.7) }, sc(o, 0.3));
          tl.call(() => q.u.emitColor.value.set(0x59627d), null, sc(o, 0.9));
        }
        shortArcs.forEach((a) => tl.to(a.u.alpha, { value: 0, duration: sc(o, 0.7), ease: 'power1.in', onComplete: () => a.remove() }, sc(o, 0.3)));
        tl.to({}, { duration: sc(o, 0.1) });
      }).then(() => { shortArcs = []; });
    },
    /** B tells C what it saw: a small bright pulse crosses from B to C along a thin white line. @param {{instant?: boolean}} [o] Skip the motion. @returns {Promise<void>} Resolves when it arrives. */
    sendMessage(o = {}) {
      const from = new THREE.Vector3(0.9, 1.0, 1.15); const to = new THREE.Vector3(3.3, 1.0, 1.15);
      const line = makeArc([from, to], 0xffffff, { lift: 0.02, radius: 0.018, glow: 0.7, flow: 0 });
      line.u.progress.value = 0;
      const bead = makeBeads(1, { radius: 0.11, glow: 2.6, color: 0xffffff });
      group.add(line.mesh, bead.mesh);
      msg = { line, bead };
      return new Promise((resolve) => {
        const s = { t: 0 };
        const tmp = new THREE.Vector3();
        track(gsap.to(s, { t: 1, duration: sc(o, 1.0), ease: 'power1.inOut', onUpdate: () => { line.u.progress.value = s.t; bead.set(0, tmp.copy(from).lerp(to, s.t), 1); }, onComplete: () => { bead.set(0, to, 0); track(gsap.to(line.u.alpha, { value: 0, duration: sc(o, 0.5) })); resolve(); } }));
      });
    },
    /** C applies the fix and its qubit lights up. @param {{instant?: boolean}} [o] Skip the motion. @returns {Promise<void>} Resolves when C1 has lit. */
    correctC(o = {}) {
      const q = qubits.C1;
      return new Promise((resolve) => {
        q.u.emitColor.value.set(PALETTE.gold);
        const tl = track(gsap.timeline({ onComplete: resolve }));
        tl.to(q.u.emit, { value: 2.0, duration: sc(o, 0.35), ease: 'power2.out' }, 0);
        tl.to(q.mesh.scale, { x: 0.27, y: 0.27, z: 0.27, duration: sc(o, 0.35) }, 0);
        tl.to(q.u.emit, { value: 1.2, duration: sc(o, 0.4) });
      });
    },
    /** The long pair A1-C1 appears as a high arc. @param {{instant?: boolean}} [o] Skip the motion. @returns {Promise<void>} Resolves when it is drawn. */
    longPair(o = {}) {
      return link('A1', 'C1', WHITE_WARM, 1.5, sc(o, 1.4)).then((a) => { longArc = a; });
    },
    /** @param {boolean} on Show or hide the qubit and station labels. */
    labels(on) { labelHandles.forEach((h) => h.show(on)); },
    /** Back to the start: four glowing qubits, no links, no message. */
    reset() {
      live.forEach((tw) => tw.kill()); live.clear();
      [...arcs].forEach((a) => a.remove());
      shortArcs = []; longArc = null;
      if (msg) { group.remove(msg.line.mesh, msg.bead.mesh); disposeDeep(msg.line.mesh); msg = null; }
      rest();
    },
  };
  return api;
}

/**
 * The change tray: one route of three stations and two links. Each link shows its short pairs as
 * beads and a translucent "limit" bar over the first slots it allows.
 * @param {object} ctx Talk context.
 * @returns {object} Change API: setPairs, setLimit, setDemand, labels, reset, net.
 */
export function createChange(ctx) {
  const t = TRAYS.change;
  const N = 8;
  const net = createMiniNet(ctx, { origin: [t.x, TRAY_Y + 0.24, t.z], nodes: { 1: [-2.1, 0], 2: [0, 0], 3: [2.1, 0] }, links: [[1, 2], [2, 3]], r: 0.24 });
  const slots = [];
  const pairs = makeBeads(2 * N, { radius: 0.085, glow: 1.4, color: PALETTE.gold });
  const demand = makeBeads(2 * N, { radius: 0.06, glow: 1.2, color: 0xffffff });
  const ghosts = makeBeads(2 * N, { radius: 0.045, glow: 0, color: 0x3a4766 });
  net.group.add(ghosts.mesh, pairs.mesh, demand.mesh);
  const live = new Set();
  const labelHandles = [];
  const ends = [[1, 2], [2, 3]];
  const slotPos = (li, k) => net.cities.get(ends[li][0]).pos.clone().lerp(net.cities.get(ends[li][1]).pos, 0.2 + (0.6 * k) / (N - 1));
  const pitch = (0.6 * 2.1) / (N - 1);
  ends.forEach((_, li) => { for (let k = 0; k < N; k++) { slots.push(slotPos(li, k)); ghosts.set(li * N + k, slotPos(li, k), 1); } });

  const bars = ends.map((_, li) => {
    const m = new THREE.MeshBasicNodeMaterial({ color: PALETTE.gold, transparent: true, depthWrite: false, opacity: 0.28 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, 0.34), m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.5), glowMRT(new THREE.MeshBasicNodeMaterial({ color: PALETTE.gold }), 1.2));
    bar.visible = false; cap.visible = false;
    net.group.add(bar, cap);
    return { bar, cap, w: 0 };
  });
  const limitLabel = addLabel(ctx, bars[0].cap, 'limit', { cls: 'tag3d gold', anchor: 'above', dy: -6 }, labelHandles);
  let labelsOn = false;

  /** Place link li's bar so it covers its first `w` slots (w can be fractional while tweening). */
  const placeBar = (li, w) => {
    const b = bars[li]; b.w = w;
    const on = w > 0.001;
    b.bar.visible = on; b.cap.visible = on;
    if (li === 0) limitLabel.show(labelsOn && on);
    if (!on) return;
    const start = slotPos(li, 0);
    const dirv = slotPos(li, N - 1).sub(start).normalize();
    const len = w * pitch;
    const first = start.clone().addScaledVector(dirv, -pitch / 2);
    b.bar.scale.set(len, 1, 1);
    b.bar.position.copy(first).addScaledVector(dirv, len / 2);
    b.cap.position.copy(first).addScaledVector(dirv, len);
  };

  const api = {
    group: net.group, net,
    /** @param {number} id Station 1..3. @returns {THREE.Vector3} World position. */
    pos(id) { return net.pos(id); },
    /** @param {number} li Link 0 or 1. @param {number} k Slot 0..7. @returns {THREE.Vector3} World position of that pair slot. */
    slot(li, k) { return net.group.localToWorld(slots[li * N + k].clone()); },
    /**
     * Show n short pairs on a link. A8: one seat per pair per link.
     * @param {number} link Link 0 (stations 1-2) or 1 (2-3). @param {number} n Pairs (0..8).
     * @param {{hex?: number, instant?: boolean}} [o] Colour, skip the pop-in.
     */
    setPairs(link, n, o = {}) {
      const m = Math.min(N, n);
      const paint = (c) => { for (let k = 0; k < N; k++) pairs.set(link * N + k, slotPos(link, k), k < c ? 1 : 0, o.hex ?? PALETTE.gold); };
      if (o.instant || ctx.reduced) { paint(m); return; }
      const s = { c: 0 };
      live.add(gsap.to(s, { c: m, duration: 0.1 * m + 0.2, ease: 'none', onUpdate: () => paint(Math.floor(s.c + 0.001)), onComplete: () => paint(m) }));
    },
    /**
     * Set the limit gauge on both links. A8: delta caps one request's share of a link.
     * @param {number} allowed Pairs one request may take (0..8); null hides the gauge.
     * @param {{instant?: boolean}} [o] Skip the slide.
     */
    setLimit(allowed, o = {}) {
      const w = allowed == null ? 0 : Math.min(N, allowed);
      bars.forEach((b, li) => {
        if (o.instant || ctx.reduced) { placeBar(li, w); return; }
        const s = { w: b.w };
        live.add(gsap.to(s, { w, duration: 0.6, ease: 'power2.inOut', onUpdate: () => placeBar(li, s.w) }));
      });
    },
    /** Show how many pairs a request wants: small white markers above the pair row on both links. @param {number} n Pairs wanted (0..8). */
    setDemand(n) {
      for (let li = 0; li < 2; li++) for (let k = 0; k < N; k++) demand.set(li * N + k, slotPos(li, k).add(new THREE.Vector3(0, 0.36, 0)), k < Math.min(N, n) ? 1 : 0);
    },
    /** @param {boolean} on Show or hide the station numbers and the "limit" label. */
    labels(on) { labelsOn = on; net.labels(on); limitLabel.show(on && bars[0].w > 0.001); },
    /** Back to an empty route: no pairs, no gauge, no demand. */
    reset() {
      live.forEach((tw) => tw.kill()); live.clear();
      pairs.hideAll(); demand.hideAll();
      bars.forEach((_, li) => placeBar(li, 0));
      labelsOn = false; limitLabel.show(false);
      net.reset();
    },
  };
  return api;
}
export { strandMaterial };
