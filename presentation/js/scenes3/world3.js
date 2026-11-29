/**
 * The shared world of the v3 talk, "How we checked it": an indoor night workbench studio. This
 * module builds it once behind the preload screen (and warms every shader up), hands the scenes a
 * set of named pieces through W3(ctx), shows or hides pieces, and names the camera shots.
 */
import * as THREE from 'three/webgpu';
import { loadAssets } from '../world/props.js';
import { PALETTE } from '../world/stage.js';
import { buildRoom, restOn, markShadows } from './studio.js';
import { createModelTable, createTwoRouteMap, createSimRig, createChange } from './stations.js';
import { createStrip, createRunCards } from './strip.js';
import { createBars } from './plates.js';
import { TRAYS, TRAY_Y, LOG_STAND, BARS_AT } from './layout.js';

const PIECES = ['paper', 'model', 'sim', 'change', 'strip', 'cards', 'log'];

/**
 * Keep only the models the studio uses from the shared loader and free the basin's textures.
 * @param {{gltf: object, tex: object}} assets Loaded assets.
 * @returns {{gltf: object}} Only the paper and optical table models.
 */
function keepNeeded(assets) {
  const gltf = {};
  for (const k of ['desk_objects', 'optical_table']) if (assets.gltf[k]) gltf[k] = assets.gltf[k];
  Object.values(assets.tex || {}).forEach((set) => Object.values(set).forEach((t) => t.dispose()));
  return { gltf };
}

/**
 * Build the studio, its pieces and the shader warm-up.
 * @param {object} ctx Talk context.
 * @param {(k:number, label?:string) => void} progress Preload progress.
 * @returns {Promise<void>} Resolves when the studio is ready.
 */
export async function buildStudio(ctx, progress) {
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  let assets = { gltf: {} };
  try { assets = keepNeeded(await loadAssets((k) => progress(0.3 * k, 'Loading the models'))); } catch (e) { console.warn('models not loaded; continuing without them', e); }
  progress(0.35, 'Lighting the studio');
  await nextFrame();
  const room = buildRoom(ctx, assets);
  const S = ctx.keep('studio3', () => assemble(ctx, room));
  markShadows(ctx.scene);
  progress(0.6, 'Warming up the shaders');
  ctx.look.setBaseFog(0.012);
  ctx.stage.scene.fog.density = 0.012;
  ctx.stage.uniforms.saturation.value = 1.0;
  const door = SHOTS3.door(ctx);
  ctx.rails.cut(door.pos, door.look);
  await warmUp(ctx, S, nextFrame);
  show3(ctx, PIECES);
  ctx.rails.setDrift(0.12);
  progress(1, 'Ready');
}

/**
 * Put the pieces together: each tray with what stands on it.
 * @param {object} ctx Talk context. @param {object} room The room (trays, paper, log stand, lamps, optical table).
 * @returns {object} The studio pieces.
 */
function assemble(ctx, room) {
  const group = (...kids) => { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); ctx.scene.add(g); return g; };
  const model = createModelTable(ctx);
  const rig = createSimRig(ctx);
  const map = createTwoRouteMap(ctx);
  const change = createChange(ctx);
  const t = TRAYS.sim;
  room.optical.position.set(t.x - 3.2, 0, t.z - 1.2);
  restOn(room.optical, TRAY_Y);
  const strip = createStrip(ctx);
  const cards = createRunCards(ctx);
  const titleHandles = Object.entries(TRAYS).map(([key, tr]) => {
    const h = ctx.labels.add(new THREE.Vector3(tr.x, TRAY_Y, tr.z + tr.d / 2 + 0.6), tr.title, { cls: 'tag3d v3-tray', anchor: 'center', priority: 2 });
    h.show(false);
    return [key, h];
  });
  return {
    paper: { group: group(room.paper.group) },
    model: Object.assign(model, { group: group(room.trays.model, model.group) }),
    sim: {
      group: group(room.trays.sim, room.optical, rig.group, map.group), rig, map, optical: room.optical,
      /** Show only some parts of the simulator tray. @param {{rig?: boolean, map?: boolean, optical?: boolean}} p Parts to show (a missing key hides that part). */
      parts(p) { rig.group.visible = !!p.rig; map.group.visible = !!p.map; room.optical.visible = !!p.optical; if (!p.rig) rig.labels(false); if (!p.map) map.labels(false); },
    },
    change: Object.assign(change, { group: group(room.trays.change, change.group) }),
    strip: Object.assign(strip, { group: group(strip.group) }),
    cards: Object.assign(cards, { group: group(cards.group) }),
    log: { group: group(room.log.group) },
    lamps: room.lamps,
    titleHandles,
    /** Show the tray titles ("Our model", "The simulator", "Our change"). @param {boolean|string[]} on true for all, false for none, or a list of tray keys (model, sim, change). */
    titles(on) { titleHandles.forEach(([k, h]) => h.show(on === true || (Array.isArray(on) && on.includes(k)))); },
    /** Hide every label that belongs to a piece (numbers, qubit names, window numbers, titles). */
    hideLabels() { model.labels(false); rig.labels(false); map.labels(false); change.labels(false); strip.windowLabels(false); this.titles(false); },
    /** Put every piece back to its start state and hide its labels. */
    resetAll() { model.reset(); rig.reset(); map.reset(); change.reset(); strip.reset(); cards.reset(); this.hideLabels(); this.sim.parts({ rig: true, map: true, optical: true }); },
  };
}

/**
 * Show every piece and every kind of effect once, so each shader compiles before the audience sees it.
 * @param {object} ctx Talk context. @param {object} S Studio pieces. @param {() => Promise<void>} nextFrame Waits one frame.
 * @returns {Promise<void>} Resolves when done.
 */
async function warmUp(ctx, S, nextFrame) {
  show3(ctx, PIECES);
  const { model, sim, change, strip, cards } = S;
  model.arc([1, 2, 3], PALETTE.gold, { instant: true });
  model.lightRoute([1, 4, 7], PALETTE.mp);
  model.showPairs(1, 2, 4, { instant: true });
  sim.rig.showPairs(); sim.rig.sendMessage();
  sim.map.arc([1, 2, 3, 6], PALETTE.mp, { instant: true });
  change.setPairs(0, 3, { instant: true }); change.setLimit(4, { instant: true }); change.setDemand(3);
  strip.lightWindow(1, true); strip.setCursor(5, { instant: true });
  cards.fan(6, { instant: true }); cards.highlight(2);
  const bars = createBars(ctx, { position: BARS_AT, items: [{ label: 'a', value: 0.5, text: '1', color: PALETTE.mp }, { label: 'b', value: 0.8, text: '2', color: PALETTE.sp }] });
  bars.show(0);
  ctx.scene.traverse((o) => { if (o.isMesh || o.isPoints) { o.userData.fc = o.frustumCulled; o.frustumCulled = false; } });
  for (let i = 0; i < 3; i++) { ctx.stage.warm(); await nextFrame(); }
  ctx.scene.traverse((o) => { if (o.userData.fc !== undefined) { o.frustumCulled = o.userData.fc; delete o.userData.fc; } });
  bars.dispose();
  S.resetAll();
}

/**
 * Show only the listed pieces of the studio (the room, the bench and the lamps always stay).
 * @param {object} ctx Talk context. @param {string[]} keep Piece names: paper, model, sim, change, strip, cards, log.
 */
export function show3(ctx, keep) {
  const S = W3(ctx);
  for (const key of PIECES) {
    const p = S[key];
    p.group.visible = keep.includes(key);
    if (p.group.visible) continue;
    if (key === 'model' || key === 'change') p.labels(false);
    if (key === 'sim') { p.rig.labels(false); p.map.labels(false); }
    if (key === 'strip') p.windowLabels(false);
  }
  S.titleHandles.forEach(([k, h]) => { if (!keep.includes(k)) h.show(false); });
}

/**
 * Getters for the studio pieces.
 * @param {object} ctx Talk context.
 * @returns {object} paper, model, sim ({rig, map, optical}), change, strip, cards, log, lamps, titles(on), hideLabels(), resetAll().
 */
export function W3(ctx) { return ctx.world.get('studio3'); }

/**
 * A camera pose that fits a box of half-width and half-height around a centre, at any screen shape
 * (the distance is solved for both the height and the width, so 16:9 and 4:3 both keep the subject).
 * @param {object} ctx Talk context. @param {number[]} c Centre. @param {number} halfW Half width to fit. @param {number} halfH Half height to fit.
 * @param {number} az Azimuth in degrees (0 = in front of the bench; positive moves the camera to the right).
 * @param {number} el Elevation in degrees. @param {number[]} [off] Shift of the look-at point (moves the subject on screen).
 * @returns {{pos: number[], look: number[]}} Pose.
 */
export function fitPose(ctx, c, halfW, halfH, az, el, off = [0, 0, 0]) {
  const cam = ctx.camera;
  const t = Math.tan((cam.fov * Math.PI) / 360);
  const dist = 1.1 * Math.max(halfH / t, halfW / (t * cam.aspect));
  const a = (az * Math.PI) / 180; const e = (el * Math.PI) / 180;
  return {
    pos: [c[0] + Math.sin(a) * Math.cos(e) * dist, c[1] + Math.sin(e) * dist, c[2] + Math.cos(a) * Math.cos(e) * dist],
    look: [c[0] + off[0], c[1] + off[1], c[2] + off[2]],
  };
}

/** Named camera shots: each is (ctx) => {pos, look}, solved for the current screen shape. */
export const SHOTS3 = {
  /** Wide establishing view from the studio entrance (front left): bench, lamps and backdrop. */
  door: (ctx) => fitPose(ctx, [0, 2.0, -1], 15.5, 6, -38, 11),
  /** The whole bench, front three-quarter. */
  bench: (ctx) => fitPose(ctx, [0, 1.9, 0], 14.2, 3.4, 8, 20),
  /** Overhead of the "Our model" tray. */
  modelTop: (ctx) => fitPose(ctx, [TRAYS.model.x, 1.3, TRAYS.model.z], 5.2, 3.4, 0, 68),
  /** Locked front view of the time strip. */
  strip: (ctx) => fitPose(ctx, [0, 2.1, -2.5], 12.3, 1.6, 0, 8),
  /** A calm view of the bench with the left third of the picture left empty for a plate. */
  code: (ctx) => fitPose(ctx, [3.5, 1.7, 0], 11, 3.6, 8, 22, [-3.4, 0, 0]),
  /** "The simulator" tray: optical table, swap rig and two-route map. */
  sim: (ctx) => fitPose(ctx, [TRAYS.sim.x, 1.5, TRAYS.sim.z], 5.0, 2.3, 6, 40),
  /** The two-route map on the simulator tray. */
  simMap: (ctx) => fitPose(ctx, [TRAYS.sim.x + 1.6, 1.4, TRAYS.sim.z - 1.0], 3.9, 1.7, 0, 48),
  /** A second angle on the four-qubit rig, showing B's two qubits. */
  simOrbit: (ctx) => fitPose(ctx, [TRAYS.sim.x + 0.9, 1.5, TRAYS.sim.z + 1.15], 4.2, 2.0, 32, 26),
  /** "Our change" tray. */
  change: (ctx) => fitPose(ctx, [TRAYS.change.x, 1.5, TRAYS.change.z], 3.6, 1.8, -12, 38),
  /** Frontal view for the bar charts (centred on BARS_AT). */
  results: (ctx) => fitPose(ctx, [BARS_AT[0], BARS_AT[1] + 1.4, BARS_AT[2]], 5.6, 2.6, 0, 6),
  /** The front right corner of the bench with the run cards. */
  checks: (ctx) => fitPose(ctx, [9.0, 1.5, 1.4], 6.0, 2.6, -22, 28),
  /** Facing the log stand, to the right of the bench. */
  log: (ctx) => fitPose(ctx, [LOG_STAND.x, LOG_STAND.y, LOG_STAND.z], 3.9, 2.1, 0, 3),
  /** A gentle pullback for the end. */
  final: (ctx) => fitPose(ctx, [0, 1.9, 0], 16.5, 6.2, -10, 15),
};

/**
 * Fly the camera to a named shot, or cut there.
 * @param {object} ctx Talk context. @param {string} name A key of SHOTS3.
 * @param {boolean} instant Cut instead of flying.
 * @param {{duration?: number, lift?: number}} [o] Flight options.
 * @returns {Promise<void>} Resolves when the camera has arrived.
 */
export function goShot(ctx, name, instant, o = {}) {
  const s = SHOTS3[name](ctx);
  if (instant) { ctx.rails.cut(s.pos, s.look); return Promise.resolve(); }
  return ctx.rails.fly(s.pos, s.look, { duration: o.duration ?? 2.4, lift: o.lift ?? 1.2 });
}

export { THREE, PALETTE };
