/**
 * The study's network: a 3 by 3 grid of porcelain cities joined by filament roads, with six seat
 * slots on every road. Paper planes fly over each road; the ones that land fill seats. Pairs are
 * arcs of light over the roads they use. City ids follow the data: 1 2 3 / 4 5 6 / 7 8 9.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { makeCity, makeRoad, makeArc, makeBeads, makePlanePool, makeRing, makeDust, strandMaterial, PALETTE, disposeDeep } from './kit.js';

export const SLOTS = 6;

/**
 * Seeded random numbers (mulberry32) so a rehearsal and the talk look the same.
 * @param {number} seed Seed.
 * @returns {() => number} Generator in [0, 1).
 */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a grid.
 * @param {object} ctx Talk context.
 * @param {{origin?: number[], spacing?: number, rows?: number, cols?: number, skin?: string, basin?: object}} [o] Options.
 * skin "classic" (porcelain spheres), "world" (anchored to a basin's towers and highways) or
 * "holo" (glowing nodes and light lines on a model table).
 * @returns {object} Grid API.
 */
export function createGrid(ctx, o = {}) {
  const skin = o.skin || 'classic';
  const basin = o.basin;
  const S = o.spacing ?? 5;
  const rows = o.rows ?? 3;
  const cols = o.cols ?? 3;
  const group = new THREE.Group();
  group.position.set(...(o.origin || [0, 0, 0]));
  ctx.scene.add(group);

  const cities = new Map();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = r * cols + c + 1;
      let pos = new THREE.Vector3((c - (cols - 1) / 2) * S, 0, (r - (rows - 1) / 2) * S);
      let ground = pos.clone();
      let city;
      if (skin === 'world') {
        // In the world, a town's pairs anchor at the top of its repeater tower.
        pos = basin.towerTop(id); ground = basin.townPos(id);
        city = makeCity(pos, 0.24);
      } else if (skin === 'holo') {
        city = makeCity(pos, 0.3);
        city.u.emitColor.value.set(0x9fd8ff);
        city.u.emit.value = 0.6;
      } else {
        city = makeCity(pos);
      }
      group.add(city.group);
      cities.set(id, { id, pos, ground, ...city });
    }
  }
  const roads = new Map();
  const keys = [];
  for (const [id, a] of cities) {
    for (const nb of [id + 1, id + cols]) {
      const b = cities.get(nb);
      if (!b) continue;
      if (nb === id + 1 && (id % cols) === 0) continue;
      const key = `${id}-${nb}`;
      let road;
      const slots = [];
      if (skin === 'world') {
        // A highway of light that follows the ground, with six seat slots on its middle stretch.
        const curve = basin.roadCurve(id, nb);
        const mat = strandMaterial(0xc9b89c, { glow: 0.16, base: 0.14, flow: 0.04, density: 70 });
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.05, 6, false), mat.material);
        road = { mesh, u: mat.u, curve };
        for (let k = 0; k < SLOTS; k++) slots.push(curve.getPointAt(0.33 + k * (0.34 / (SLOTS - 1))).add(new THREE.Vector3(0, 0.22, 0)));
      } else if (skin === 'holo') {
        const mat = strandMaterial(0x9fd8ff, { glow: 0.45, base: 0.45, flow: 0.15, density: 8 });
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a.pos, b.pos), 8, 0.025, 6, false), mat.material);
        road = { mesh, u: mat.u };
        for (let k = 0; k < SLOTS; k++) slots.push(a.pos.clone().lerp(b.pos, 0.24 + k * (0.52 / (SLOTS - 1))).add(new THREE.Vector3(0, 0.12, 0)));
      } else {
        road = makeRoad(a.pos, b.pos);
        for (let k = 0; k < SLOTS; k++) slots.push(a.pos.clone().lerp(b.pos, 0.24 + k * (0.52 / (SLOTS - 1))).add(new THREE.Vector3(0, 0.14, 0)));
      }
      group.add(road.mesh);
      roads.set(key, { key, a: id, b: nb, ...road, slots, seats: 0, index: keys.length });
      keys.push(key);
    }
  }
  const big = skin === 'world' ? 1.6 : 1;
  const empty = makeBeads(keys.length * SLOTS, { radius: 0.07 * big, glow: 0, color: skin === 'classic' ? 0x4a4038 : 0x2a3552 });
  const seats = makeBeads(keys.length * SLOTS, { radius: 0.12 * big, glow: 1.6, color: PALETTE.gold });
  group.add(empty.mesh, seats.mesh);
  const planes = makePlanePool(keys.length * SLOTS);
  group.add(planes.group);
  const dust = makeDust(400, PALETTE.gold, { size: 2.5, glow: 1.2 });
  group.add(dust.points);
  const dustState = [];
  const arcs = new Set();
  const live = new Set();
  const tmp = new THREE.Vector3();

  // Dust particles drift up and fade; the per-frame update runs only while any are alive.
  const offTick = ctx.stage.onTick((dt) => {
    if (!dustState.length) return;
    for (let i = dustState.length - 1; i >= 0; i--) {
      const d = dustState[i];
      d.life -= dt;
      d.v.y += dt * 0.6;
      d.p.addScaledVector(d.v, dt);
      const j = d.slot;
      dust.pos[j * 3] = d.p.x; dust.pos[j * 3 + 1] = d.p.y; dust.pos[j * 3 + 2] = d.p.z;
      dust.alpha[j] = Math.max(0, d.life / d.max) * 0.9;
      if (d.life <= 0) { dust.alpha[j] = 0; dustState.splice(i, 1); }
    }
    dust.commit();
  });
  let dustNext = 0;

  /**
   * Emit dust at a point.
   * @param {THREE.Vector3} at Local position.
   * @param {number} n Particles.
   */
  function emitDust(at, n) {
    for (let k = 0; k < n; k++) {
      const slot = dustNext; dustNext = (dustNext + 1) % 400;
      const v = new THREE.Vector3((Math.random() - 0.5) * 0.8, Math.random() * 0.8 + 0.2, (Math.random() - 0.5) * 0.8);
      const life = 1.2 + Math.random() * 1.2;
      dustState.push({ slot, p: at.clone(), v, life, max: life });
    }
  }

  /**
   * Show the seats on one road.
   * @param {object} road Road.
   * @param {number} n Seats filled.
   * @param {number} [hex] Seat color.
   */
  function paintSeats(road, n, hex = PALETTE.gold) {
    road.seats = n;
    for (let k = 0; k < SLOTS; k++) seats.set(road.index * SLOTS + k, road.slots[k], k < n ? 1 : 0, hex);
  }

  const api = {
    group, cities, roads, keys, S, planes, skin,
    /** @param {number} id City id. @returns {THREE.Vector3} World position. */
    worldPos(id) { return cities.get(id).group.getWorldPosition(new THREE.Vector3()); },
    /** @param {string} key Road key. @returns {object} Road. */
    road(key) { return roads.get(key) || roads.get(key.split('-').reverse().join('-')); },
    /**
     * Pop the cities in and draw the roads.
     * @param {boolean} instant Skip motion.
     * @param {boolean} [sound] Play taps.
     * @returns {Promise<void>} Resolves when built.
     */
    build(instant, sound = true) {
      group.visible = true;
      const anchor = skin === 'classic' ? 0.55 : skin === 'world' ? 0.24 : 0.3;
      for (const c of cities.values()) c.mesh.scale.setScalar(instant ? anchor : 0.0001);
      for (const r of roads.values()) r.u.progress.value = instant ? 1 : 0;
      empty.hideAll();
      if (instant) { api.showSlots(true); return Promise.resolve(); }
      const tl = gsap.timeline();
      [...cities.values()].forEach((c, i) => {
        tl.to(c.mesh.scale, { x: anchor, y: anchor, z: anchor, duration: 0.7, ease: 'power3.out', onStart: () => sound && ctx.audio.sfx('cityTap', api.worldPos(c.id), { deg: i }) }, i * 0.11);
      });
      [...roads.values()].forEach((r, i) => tl.to(r.u.progress, { value: 1, duration: 0.8, ease: 'power2.inOut' }, 0.9 + i * 0.05));
      tl.call(() => api.showSlots(true), null, 1.8);
      live.add(tl);
      return new Promise((resolve) => tl.eventCallback('onComplete', resolve));
    },
    /** @param {boolean} b Show the six empty slot marks on every road. */
    showSlots(b) {
      for (const r of roads.values()) for (let k = 0; k < SLOTS; k++) empty.set(r.index * SLOTS + k, r.slots[k], b ? 1 : 0);
    },
    /**
     * Set seat counts from a capacity table such as {"1-2": 4}.
     * @param {Record<string, number>} cap Seats per road key.
     * @param {{hex?: number}} [o2] Seat color.
     */
    setSeats(cap, o2 = {}) {
      for (const r of roads.values()) paintSeats(r, Math.min(SLOTS, cap[r.key] ?? cap[`${r.b}-${r.a}`] ?? 0), o2.hex);
    },
    /**
     * Use up seats on a road (they turn the path color, then vanish).
     * @param {string} key Road key.
     * @param {number} n Seats taken.
     * @param {number} hex Color of the request using them.
     */
    takeSeats(key, n, hex) {
      const r = api.road(key);
      if (!r) return;
      const left = Math.max(0, r.seats - n);
      for (let k = left; k < r.seats; k++) seats.set(r.index * SLOTS + k, r.slots[k], 0.8, hex);
      r.seats = left;
    },
    /** Every seat vanishes (the round's buzzer), with dust. @param {{dust?: boolean}} [o2] */
    clearSeats(o2 = {}) {
      for (const r of roads.values()) {
        for (let k = 0; k < SLOTS; k++) {
          const i = r.index * SLOTS + k;
          const m = new THREE.Matrix4();
          seats.mesh.getMatrixAt(i, m);
          const s = new THREE.Vector3().setFromMatrixScale(m).x;
          if (s > 0.001 && o2.dust !== false) emitDust(r.slots[k], 5);
          seats.set(i, r.slots[k], 0);
        }
        r.seats = 0;
      }
    },
    /**
     * One round of planes: every road throws six; each lands with chance q.
     * @param {number} q Chance a plane lands.
     * @param {() => number} rand Random source.
     * @param {{speed?: number, sound?: boolean}} [o2] Options.
     * @returns {Promise<Record<string, number>>} Seats per road.
     */
    throwRound(q, rand, o2 = {}) {
      const speed = o2.speed ?? 1;
      const out = {};
      const promises = [];
      let roadNo = 0;
      for (const r of roads.values()) {
        const a = skin === 'world' ? cities.get(r.a).ground.clone().add(new THREE.Vector3(0, 0.6, 0)) : cities.get(r.a).pos;
        let landed = 0;
        const delayRoad = roadNo * 0.07 / speed;
        if (o2.sound !== false) ctx.audio.sfx('launch', api.worldPos(r.a), { delay: delayRoad });
        for (let k = 0; k < SLOTS; k++) {
          const ok = rand() < q;
          const slotIdx = ok ? landed++ : -1;
          const p = planes.take();
          if (!p) continue;
          const jit = skin === 'world' ? 0.35 : 1.2;
          const target = ok ? r.slots[slotIdx] : r.slots[k].clone().add(new THREE.Vector3((rand() - 0.5) * jit, 0, (rand() - 0.5) * jit));
          const sj = skin === 'world' ? 0.15 : 0.5;
          const start = a.clone().add(new THREE.Vector3((rand() - 0.5) * sj, 0.45, (rand() - 0.5) * sj));
          // Until it launches, the plane waits at its start point, hidden.
          p.position.copy(start); p.visible = false;
          const peak = start.clone().lerp(target, 0.5).add(new THREE.Vector3(0, 1.6 + rand() * 0.6, 0));
          const curve = new THREE.QuadraticBezierCurve3(start, peak, target);
          const st = { t: 0 };
          const dur = (1.1 + rand() * 0.4) / speed;
          const delay = delayRoad + k * 0.09 / speed;
          promises.push(new Promise((resolve) => {
            const tl = gsap.timeline({ delay, onStart: () => { p.visible = true; }, onComplete: () => { planes.give(p); resolve(); } });
            tl.to(st, {
              t: 1, duration: dur, ease: 'power1.inOut',
              onUpdate: () => { curve.getPoint(st.t, p.position); curve.getPoint(Math.min(1, st.t + 0.02), tmp); p.lookAt(tmp); p.rotateY(-Math.PI / 2); },
            });
            if (ok) {
              tl.call(() => {
                seats.set(r.index * SLOTS + slotIdx, r.slots[slotIdx], 1, PALETTE.gold);
                r.seats = Math.max(r.seats, slotIdx + 1);
                if (o2.sound !== false) ctx.audio.sfx('land', api.worldPos(r.a), { deg: slotIdx + roadNo });
              });
              tl.to(p.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.15 });
            } else {
              const fallTo = target.clone().add(new THREE.Vector3(0, -6, 0));
              if (skin === 'world') {
                // A missed plane glides down and comes to rest on the ground, then fades: it never
                // passes through the terrain.
                fallTo.set(target.x + (rand() - 0.5) * 0.25, 0, target.z + (rand() - 0.5) * 0.25);
                fallTo.y = basin.heightAt(fallTo.x, fallTo.z) + 0.03;
              }
              tl.to(p.position, { x: fallTo.x, y: fallTo.y, z: fallTo.z, duration: 1.2 / speed, ease: 'power2.in', onStart: () => { if (o2.sound !== false && k % 3 === 0) ctx.audio.sfx('miss', api.worldPos(r.a)); } });
              tl.to(p.rotation, skin === 'world' ? { x: 0, z: Math.PI * (rand() < 0.5 ? 1 : 0), y: '+=1.2', duration: 1.2 / speed } : { x: '+=4', z: '+=2', duration: 1.2 / speed }, '<');
              tl.to(p.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.4 }, skin === 'world' ? '+=0.5' : '-=0.4');
            }
            live.add(tl);
          }));
        }
        out[r.key] = landed;
        roadNo++;
      }
      return Promise.all(promises).then(() => out);
    },
    /**
     * Draw a pair as an arc of light over a path of city ids.
     * @param {number[]} nodes City ids in order.
     * @param {number} hex Color.
     * @param {{lift?: number, radius?: number, duration?: number, instant?: boolean, glow?: number}} [o2] Options.
     * @returns {object} Arc handle with remove().
     */
    arc(nodes, hex, o2 = {}) {
      const pts = nodes.map((id) => cities.get(id).pos);
      const scale = skin === 'world' ? 1.8 : 1;
      const arc = makeArc(pts, hex, { lift: (o2.lift ?? 1.1) * scale, radius: (o2.radius ?? 0.07) * (skin === 'world' ? 1.5 : 1), glow: o2.glow ?? 1.2 });
      group.add(arc.mesh);
      arcs.add(arc);
      if (o2.instant) arc.u.progress.value = 1;
      else {
        arc.u.progress.value = 0;
        arc.u.head.value = 1;
        const t = gsap.to(arc.u.progress, { value: 1, duration: o2.duration ?? 1.1, ease: 'power2.inOut', onComplete: () => gsap.to(arc.u.head, { value: 0, duration: 0.6 }) });
        live.add(t);
      }
      arc.remove = () => { group.remove(arc.mesh); disposeDeep(arc.mesh); arcs.delete(arc); };
      arc.fade = (d = 0.6) => new Promise((resolve) => gsap.to(arc.u.alpha, { value: 0, duration: d, onComplete: () => { arc.remove(); resolve(); } }));
      return arc;
    },
    /** Remove every arc. */
    clearArcs() { for (const a of [...arcs]) a.remove(); },
    /**
     * Flash a city (an event happened there).
     * @param {number} id City id.
     * @param {number} hex Color.
     * @param {{ring?: boolean}} [o2] Also expand a ring on the ground.
     */
    pulse(id, hex, o2 = {}) {
      const c = cities.get(id);
      c.u.emitColor.value.set(hex);
      gsap.fromTo(c.u.emit, { value: 1.4 }, { value: 0, duration: 1.1, ease: 'power2.out' });
      if (o2.ring !== false) {
        const ring = makeRing(hex);
        ring.mesh.position.copy(c.pos).add(new THREE.Vector3(0, 0.02, 0));
        group.add(ring.mesh);
        ring.u.alpha.value = 1;
        gsap.fromTo(ring.mesh.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 2.2, y: 2.2, z: 2.2, duration: 1.1, ease: 'power2.out' });
        gsap.to(ring.u.alpha, { value: 0, duration: 1.1, ease: 'power2.out', onComplete: () => { group.remove(ring.mesh); disposeDeep(ring.mesh); } });
      }
    },
    emitDust,
    /** Reset to an empty built grid (no seats, arcs or planes). */
    reset() {
      for (const t of live) t.kill();
      live.clear();
      api.clearArcs();
      seats.hideAll();
      for (const r of roads.values()) r.seats = 0;
      planes.group.children.forEach((p) => { if (p.visible) planes.give(p); });
    },
    /** @param {boolean} b Visibility. */
    setVisible(b) { group.visible = b; },
    dispose() { api.reset(); offTick(); ctx.scene.remove(group); disposeDeep(group); },
  };
  group.visible = false;
  return api;
}
