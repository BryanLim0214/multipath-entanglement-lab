/**
 * A small free-form network (the paper's Figure 1 graph, the Part B two-route map): porcelain
 * cities at given positions, filament roads, optional seat-count tags, and arcs for pairs.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { makeCity, makeRoad, makeArc, makeRing, PALETTE, disposeDeep } from './kit.js';

/**
 * Build a graph.
 * @param {object} ctx Talk context.
 * @param {{nodes: Record<string, number[]>, links: {a:number, b:number, seats?:number}[], origin?: number[], scale?: number}} spec Layout.
 * @returns {object} Graph API.
 */
export function createGraph(ctx, spec) {
  const scale = spec.scale ?? 1.4;
  const group = new THREE.Group();
  group.position.set(...(spec.origin || [0, 0, 0]));
  ctx.scene.add(group);
  const cities = new Map();
  for (const [id, [x, z]] of Object.entries(spec.nodes)) {
    const pos = new THREE.Vector3(x * scale, 0, -z * scale);
    const city = makeCity(pos, 0.5);
    group.add(city.group);
    cities.set(Number(id), { id: Number(id), pos, ...city });
  }
  const roads = new Map();
  for (const l of spec.links) {
    const a = cities.get(l.a).pos; const b = cities.get(l.b).pos;
    const road = makeRoad(a, b);
    group.add(road.mesh);
    roads.set(`${Math.min(l.a, l.b)}-${Math.max(l.a, l.b)}`, { ...l, ...road, mid: a.clone().lerp(b, 0.5) });
  }
  const arcs = new Set();
  const api = {
    group, cities, roads,
    /** @param {number} id City. @returns {THREE.Vector3} World position. */
    worldPos(id) { return cities.get(id).group.getWorldPosition(new THREE.Vector3()); },
    /** @param {number} a City. @param {number} b City. @returns {THREE.Vector3} World midpoint of the road. */
    roadMid(a, b) { const r = roads.get(`${Math.min(a, b)}-${Math.max(a, b)}`); return group.localToWorld(r.mid.clone()); },
    /** @param {number} a City. @param {number} b City. @returns {object} Road. */
    road(a, b) { return roads.get(`${Math.min(a, b)}-${Math.max(a, b)}`); },
    /**
     * Draw an arc over a path.
     * @param {number[]} nodes City ids.
     * @param {number} hex Color.
     * @param {{lift?: number, duration?: number, instant?: boolean, radius?: number}} [o] Options.
     * @returns {object} Arc handle.
     */
    arc(nodes, hex, o = {}) {
      const arc = makeArc(nodes.map((id) => cities.get(id).pos), hex, { lift: o.lift ?? 1.0, radius: o.radius ?? 0.07, glow: 1.2 });
      group.add(arc.mesh);
      arcs.add(arc);
      if (o.instant) arc.u.progress.value = 1;
      else { arc.u.progress.value = 0; arc.u.head.value = 1; gsap.to(arc.u.progress, { value: 1, duration: o.duration ?? 1.2, ease: 'power2.inOut' }); }
      arc.remove = () => { group.remove(arc.mesh); disposeDeep(arc.mesh); arcs.delete(arc); };
      arc.fade = (d = 0.5) => gsap.to(arc.u.alpha, { value: 0, duration: d, onComplete: () => arc.remove() });
      return arc;
    },
    /**
     * Light a road (the walker is looking at it) or dim it.
     * @param {number} a City. @param {number} b City.
     * @param {number} hex Color. @param {number} glow Glow amount (0 = plain filament).
     */
    lightRoad(a, b, hex, glow) {
      const r = api.road(a, b);
      if (!r) return;
      r.u.color.value.set(hex);
      gsap.to(r.u.glow, { value: glow, duration: 0.4 });
    },
    /** Reset every road to plain filament. */
    plainRoads() { for (const r of roads.values()) { r.u.color.value.set(PALETTE.filament); r.u.glow.value = 0; } },
    /**
     * Flash a city.
     * @param {number} id City. @param {number} hex Color.
     */
    pulse(id, hex) {
      const c = cities.get(id);
      c.u.emitColor.value.set(hex);
      gsap.fromTo(c.u.emit, { value: 1.4 }, { value: 0, duration: 1.1 });
      const ring = makeRing(hex);
      ring.mesh.position.copy(c.pos);
      group.add(ring.mesh);
      ring.u.alpha.value = 1;
      gsap.fromTo(ring.mesh.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 1.8, y: 1.8, z: 1.8, duration: 1 });
      gsap.to(ring.u.alpha, { value: 0, duration: 1, onComplete: () => { group.remove(ring.mesh); disposeDeep(ring.mesh); } });
    },
    clearArcs() { for (const a of [...arcs]) a.remove(); },
    /** @param {boolean} b Visibility. */
    setVisible(b) { group.visible = b; },
    dispose() { api.clearArcs(); ctx.scene.remove(group); disposeDeep(group); },
  };
  return api;
}
