/**
 * Shared pieces for the v2 talk ("One request's night"): the basin, the world grid on its towers
 * and highways, the hologram table with our models, the thread of time across the sky, and the
 * hero request's markers. Built once behind the preload screen and warmed up so no shader compiles
 * in front of the audience.
 */
import * as THREE from 'three/webgpu';
import { gsap } from 'gsap';
import { createBasin, townXZ } from '../world/basin.js';
import { createGrid } from '../world/grid.js';
import { createTable, TABLE } from '../world/holo.js';
import { createThread } from '../world/thread.js';
import { createLandscape } from '../world/landscape.js';
import { createGraph } from '../world/graph.js';
import { makeBeads, strandMaterial, PALETTE } from '../world/kit.js';
import { glowMRT } from '../world/stage.js';
import { loadAssets, createProps } from '../world/props.js';
import { createDetail } from '../world/detail.js';

export const HERO_GOLD = 0xffc35a;
const PIECES = ['basin', 'props', 'detail', 'wgrid', 'table', 'twins', 'pbgrid', 'sky', 'landscape', 'fig1', 'branch', 'hero'];
const FIG1_POS = { 7: [-5, -0.5], 1: [-3.5, 2.2], 2: [-0.5, 2.8], 4: [3, 2.8], 6: [5.5, 0.3], 3: [-1.2, 0.2], 5: [2.3, 0.3], 8: [0, -2.4], 9: [3.6, -2.4] };
const BRANCH_NODES = { 1: [-6, 0], 2: [-2, 2.4], 3: [2, 2.4], 4: [-2, -2.4], 5: [2, -2.4], 6: [6, 0] };
const BRANCH_LINKS = [{ a: 1, b: 2 }, { a: 2, b: 3 }, { a: 3, b: 6 }, { a: 1, b: 4 }, { a: 4, b: 5 }, { a: 5, b: 6 }];
/** The thread of time arcs across the sky from the west and lands on the hologram table. */
const SKY_SPINE = [[-150, 30, -150], [-95, 36, -110], [-45, 34, -70], [-5, 30, -40], [28, 24, -10], [34, 15, 14], [16, 7, 28], [TABLE.x, TABLE.y + 2.5, TABLE.z]];

/**
 * The hero's markers: a gold column of light rising from its start town and a gold ring at its
 * end town, so the hero never relies on color alone.
 * @param {object} ctx Talk context.
 * @param {object} basin Basin.
 * @returns {object} Hero markers.
 */
function createHero(ctx, basin) {
  const h = ctx.story.hero;
  const group = new THREE.Group();
  group.name = 'hero';
  const from = basin.townPos(h.from); const to = basin.townPos(h.to);
  const colGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 12, 1, true);
  colGeo.translate(0, 0.5, 0);
  const col = strandMaterial(HERO_GOLD, { glow: 1.4, base: 1.0, flow: 0, density: 0 });
  const column = new THREE.Mesh(colGeo, col.material);
  column.position.copy(from);
  column.scale.set(1, 0.001, 1);
  group.add(column);
  const ringMat = strandMaterial(HERO_GOLD, { glow: 1.2, base: 1.0, flow: 0, density: 0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 64), ringMat.material);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(to).add(new THREE.Vector3(0, 0.3, 0));
  ringMat.u.alpha.value = 0;
  group.add(ring);
  const fromRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 64), col.material);
  fromRing.rotation.x = -Math.PI / 2;
  fromRing.position.copy(from).add(new THREE.Vector3(0, 0.3, 0));
  group.add(fromRing);
  group.visible = false;
  ctx.scene.add(group);
  return {
    group, column, col: col.u, ring: ringMat.u, from, to,
    /**
     * Raise the hero's column of light.
     * @param {number} d Seconds (0 = now).
     */
    raise(d = 1.6) {
      group.visible = true;
      if (!d) { column.scale.y = 8; ringMat.u.alpha.value = 1; return; }
      gsap.fromTo(column.scale, { y: 0.001 }, { y: 8, duration: d, ease: 'expo.out' });
      gsap.fromTo(ringMat.u.alpha, { value: 0 }, { value: 1, duration: d, delay: d * 0.5 });
    },
  };
}

/**
 * Build every persistent piece and warm the shaders up.
 * @param {object} ctx Talk context.
 * @param {(k:number, label?:string) => void} progress Preload progress.
 * @returns {Promise<void>} Resolves when ready.
 */
export async function buildWorld(ctx, progress) {
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  // Models and textures first (the terrain uses the PBR sets); the talk still runs without them.
  try { ctx.assets = await loadAssets((k) => progress(0.25 * k, 'Loading the models')); } catch (e) { console.warn('assets not loaded; continuing without them', e); ctx.assets = null; }
  // Lines of sight recorded by the scene audit; trees keep out of them (optional file).
  try { ctx.sightlines = (await (await fetch('data/sightlines.json')).json()).lines; } catch (e) { ctx.sightlines = []; }
  const basin = ctx.keep('basin', () => createBasin(ctx));
  if (ctx.assets) ctx.keep('props', () => createProps(ctx, basin, ctx.assets));
  ctx.keep('detail', () => createDetail(ctx, basin, ctx.world.get('props')));
  progress(0.3, 'Lighting the towns');
  await nextFrame();
  ctx.keep('wgrid', () => createGrid(ctx, { skin: 'world', basin }));
  const table = ctx.keep('table', () => createTable(ctx));
  ctx.keep('twins', () => ({
    sp: createGrid(ctx, { origin: [TABLE.x - 4.9, TABLE.y + 0.25, TABLE.z], spacing: 2.9, skin: 'holo' }),
    mp: createGrid(ctx, { origin: [TABLE.x + 4.9, TABLE.y + 0.25, TABLE.z], spacing: 2.9, skin: 'holo' }),
  }));
  ctx.keep('pbgrid', () => createGrid(ctx, { origin: [TABLE.x, TABLE.y + 0.25, TABLE.z], spacing: 3.6, skin: 'holo' }));
  progress(0.55, 'Spinning the thread of time');
  await nextFrame();
  ctx.keep('sky', () => createThread(ctx, {
    spine: SKY_SPINE, items: ctx.story.timeline, turns: 44, ground: basin.heightAt,
    uFn: (i, n) => 0.05 + 0.9 * (i / (n - 1)),
  }));
  ctx.keep('landscape', () => createLandscape(ctx, { origin: [TABLE.x, TABLE.y + 0.3, TABLE.z - 0.5] }));
  ctx.keep('fig1', () => createGraph(ctx, { nodes: FIG1_POS, links: ctx.story.fig1.links, origin: [TABLE.x, TABLE.y + 0.35, TABLE.z], scale: 1.05 }));
  ctx.keep('branch', () => createGraph(ctx, { nodes: BRANCH_NODES, links: BRANCH_LINKS, origin: [TABLE.x, TABLE.y + 0.35, TABLE.z], scale: 1.05 }));
  ctx.keep('hero', () => createHero(ctx, basin));
  table.setVisible(true);
  progress(0.75, 'Warming up the shaders');
  // Real warm-up: every piece visible once, through every pipeline.
  show(ctx, PIECES);
  ctx.scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } });
  ctx.stage.ground.visible = false;
  for (let i = 0; i < 3; i++) { ctx.stage.warm(); await nextFrame(); }
  ctx.scene.traverse((o) => { if (o.userData.fc !== undefined) { o.frustumCulled = o.userData.fc; delete o.userData.fc; } });
  table.group.scale.setScalar(0.001);
  table.reveal.value = 0;
  show(ctx, ['basin']);
  // Dusk lighting: the stage's studio lights give way to the basin's sun, sky and moon, and the
  // grade lifts colour a little so the projector does not wash it out.
  const L = ctx.stage.lights;
  L.hemi.intensity = 0.0; L.key.intensity = 0.0; L.rim.intensity = 0.0;
  ctx.stage.uniforms.saturation.value = 1.12;
  ctx.look.setBaseFog(0.005);
  ctx.stage.scene.fog.density = 0.005;
  // Behind the gate: a slow, high view of the basin.
  ctx.rails.cut([46, 30, 58], [0, 0, 4]);
  ctx.rails.setDrift(0.6);
  progress(1, 'Ready');
}

/**
 * Show only the listed pieces.
 * @param {object} ctx Talk context.
 * @param {string[]} keep Piece names.
 */
export function show(ctx, keep) {
  // The props (people, pumpjacks, turbines, houses) belong to the basin.
  if (keep.includes('basin')) keep = [...keep, 'props', 'detail'];
  for (const key of PIECES) {
    const p = ctx.world.get(key);
    if (!p) continue;
    const groups = p.group ? [p.group] : [p.sp.group, p.mp.group];
    groups.forEach((g) => { g.visible = keep.includes(key); });
  }
}

/**
 * Getters for the shared pieces.
 * @param {object} ctx Talk context.
 * @returns {object} The pieces.
 */
export function W(ctx) {
  const g = (k) => ctx.world.get(k);
  return { basin: g('basin'), props: g('props'), grid: g('wgrid'), table: g('table'), twins: g('twins'), pbgrid: g('pbgrid'), sky: g('sky'), land: g('landscape'), fig1: g('fig1'), branch: g('branch'), hero: g('hero') };
}

/** Named camera shots in the world (positions are solved per screen shape where it matters). */
export const SHOTS = {
  establish: (ctx) => ctx.rails.frame([0, 1, 2], 21, 32, 27),
  heroTowns: (ctx) => {
    const h = ctx.story.hero; const a = townXZ(h.from); const b = townXZ(h.to);
    const c = [(a.x + b.x) / 2, 2.5, (a.y + b.y) / 2];
    return ctx.rails.frame(c, 13, 140, 26);
  },
  table: (ctx, r = 11) => ctx.rails.frame([TABLE.x, TABLE.y + 1.6, TABLE.z], r, 0, 30),
  tableLow: (ctx, r = 10) => ctx.rails.frame([TABLE.x, TABLE.y + 1.4, TABLE.z], r, 0, 16),
};

/**
 * A pose looking at a route's middle town from the side away from the route's ends.
 * @param {object} ctx Talk context.
 * @param {number[]} route Town ids (at least three).
 * @param {number} dist Horizontal distance. @param {number} height Height above the tower top.
 * @returns {{pos: number[], look: number[], angle: number, center: THREE.Vector3}} Pose.
 */
export function awayPose(ctx, route, dist, height) {
  const basin = ctx.world.get('basin');
  const m = basin.towerTop(route[Math.floor(route.length / 2)]);
  const ends = basin.towerTop(route[0]).add(basin.towerTop(route[route.length - 1])).multiplyScalar(0.5);
  const dir = new THREE.Vector3(m.x - ends.x, 0, m.z - ends.z);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
  dir.normalize();
  // Turn a little off the axis so the arc is seen at three-quarters, not edge-on.
  dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5);
  const pos = m.clone().addScaledVector(dir, dist).add(new THREE.Vector3(0, height, 0));
  return { pos: pos.toArray(), look: [m.x, m.y + 0.8, m.z], angle: Math.atan2(dir.x, dir.z), center: m };
}

/**
 * The hero's routes as town lists, from the data.
 * @param {object} ctx Talk context.
 * @returns {{split: number[][], noRule: number[], bestOne: number[]}} Routes.
 */
export function heroRoutes(ctx) {
  const f = ctx.story.hero.fate;
  return {
    split: f['MP-Heu'].paths.map((p) => p.nodes),
    noRule: f['MP-Heu-d1'].paths[0].nodes,
    bestOne: f['SP-ILP'].paths[0].nodes,
  };
}

export { THREE, gsap, makeBeads, PALETTE, glowMRT, TABLE, townXZ };
