/**
 * The thread of time: two strands of light twisted around one spine, an entangled pair running
 * from 1935 to 2026 and ending above the study's grid. Milestones sit on the spine as rings the
 * strands pass through. Built once and kept for the whole talk.
 */
import * as THREE from 'three/webgpu';
import { strandMaterial, makeBeads, PALETTE } from './kit.js';

const SPINE_POINTS = [
  [-150, 34, -250], [-118, 30, -205], [-82, 33, -160], [-52, 27, -112],
  [-28, 24, -68], [-10, 20, -32], [0, 15, -10], [0, 7.5, 0],
];
const TURNS = 64;

/** A strand of the double helix around a spine curve. */
class HelixStrand extends THREE.Curve {
  /**
   * @param {THREE.Curve} spine Center curve.
   * @param {number} phase Angle offset (0 or PI).
   * @param {(u:number)=>number} radius Radius along the spine.
   */
  constructor(spine, phase, radius, turns = TURNS) {
    super();
    this.spine = spine;
    this.turns = turns;
    this.phase = phase;
    this.radius = radius;
    this.up = new THREE.Vector3(0, 1, 0);
    this.t = new THREE.Vector3();
    this.side = new THREE.Vector3();
    this.lift = new THREE.Vector3();
  }

  /** @param {number} u 0..1. @param {THREE.Vector3} [out] Target. @returns {THREE.Vector3} Point. */
  getPoint(u, out = new THREE.Vector3()) {
    this.spine.getPointAt(u, out);
    this.spine.getTangentAt(u, this.t);
    this.side.crossVectors(this.t, this.up).normalize();
    this.lift.crossVectors(this.side, this.t).normalize();
    const a = u * this.turns * Math.PI * 2 + this.phase;
    const r = this.radius(u);
    return out.addScaledVector(this.side, Math.cos(a) * r).addScaledVector(this.lift, Math.sin(a) * r);
  }
}

/**
 * Map a milestone to a position along the thread: half by order, half by real time.
 * @param {number} idx Index in the list.
 * @param {number} n Count.
 * @param {number} year Year.
 * @returns {number} u in 0..1.
 */
export function milestoneU(idx, n, year) {
  return 0.07 + 0.86 * (0.5 * idx / (n - 1) + 0.5 * (year - 1935) / (2026 - 1935));
}

/**
 * Build the thread and its milestones.
 * @param {object} ctx Talk context.
 * @param {{spine?: number[][], items?: object[], turns?: number, uFn?: Function}} [o] Path, stops and spacing.
 * @returns {object} Thread API.
 */
export function createThread(ctx, o = {}) {
  let spine = new THREE.CatmullRomCurve3((o.spine || SPINE_POINTS).map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  // Keep the whole thread, its helix and its milestone rings, clear of the hills: resample the
  // path, lift every point that comes too close to the ground, smooth the lift, rebuild the curve.
  if (o.ground) {
    const CLEAR = 1.9;
    const pts = spine.getSpacedPoints(240);
    const lift = pts.map((p) => {
      let g = -Infinity;
      for (const [dx, dz] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) g = Math.max(g, o.ground(p.x + dx, p.z + dz));
      return Math.max(0, g + CLEAR - p.y);
    });
    const smooth = lift.map((_, i) => { let m = 0; for (let k = -10; k <= 10; k++) m = Math.max(m, (lift[i + k] || 0) * (1 - Math.abs(k) / 11)); return m; });
    if (smooth.some((v) => v > 0)) spine = new THREE.CatmullRomCurve3(pts.map((p, i) => p.clone().add(new THREE.Vector3(0, smooth[i], 0))), false, 'centripetal');
  }
  const turns = o.turns ?? TURNS;
  const radius = (u) => 0.62 * Math.min(1, u / 0.012) * Math.min(1, (1 - u) / 0.05 + 0.15);
  const group = new THREE.Group();
  const strands = [0, Math.PI].map((phase, k) => {
    const curve = new HelixStrand(spine, phase, radius, turns);
    const geo = new THREE.TubeGeometry(curve, 5200, 0.05, 6, false);
    const { material, u } = strandMaterial(k ? 0xffd08a : PALETTE.gold, { glow: 0.55, flow: 0.012, density: 260, base: 0.62 });
    u.progress.value = 0;
    u.head.value = 1;
    const mesh = new THREE.Mesh(geo, material);
    group.add(mesh);
    return { curve, mesh, u };
  });

  const history = o.items || ctx.story.history;
  const ringGeo = new THREE.TorusGeometry(1.25, 0.03, 8, 96);
  const milestones = history.map((item, i) => {
    const u = o.uFn ? o.uFn(i, history.length, item) : milestoneU(i, history.length, item.year);
    const pos = spine.getPointAt(u);
    const tan = spine.getTangentAt(u);
    const { material, u: mu } = strandMaterial(PALETTE.gold, { glow: 0.0, flow: 0, density: 0, base: 0.35 });
    const ring = new THREE.Mesh(ringGeo, material);
    ring.position.copy(pos);
    ring.lookAt(pos.clone().add(tan));
    group.add(ring);
    const stemTop = pos.clone().add(new THREE.Vector3(0, 2.6, 0));
    const stemGeo = new THREE.TubeGeometry(new THREE.LineCurve3(pos.clone().add(new THREE.Vector3(0, 1.3, 0)), stemTop), 2, 0.012, 4, false);
    const stem = strandMaterial(PALETTE.goldDeep, { glow: 0.3, flow: 0, density: 0, base: 1 });
    stem.u.alpha.value = 0;
    const stemMesh = new THREE.Mesh(stemGeo, stem.material);
    group.add(stemMesh);
    return { item, u, pos, tan, ring, mu, stem: stem.u, stemTop };
  });

  // The two bright points of the cold open: one pair being born, then splitting.
  const beads = makeBeads(2, { radius: 0.16, glow: 3, color: 0xfff1d6 });
  group.add(beads.mesh);

  group.visible = false;
  ctx.scene.add(group);

  const tmp = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  return {
    group, spine, strands, milestones, beads,
    /**
     * A camera pose beside the thread at u.
     * @param {number} u Position along the thread.
     * @param {{side?: number, height?: number, back?: number, ahead?: number}} [o] Offsets.
     * @returns {{pos: number[], look: number[]}} Pose.
     */
    pose(u, o = {}) {
      const p = spine.getPointAt(Math.min(0.999, Math.max(0, u)));
      const t = spine.getTangentAt(Math.min(0.999, Math.max(0, u)));
      const side = tmp.crossVectors(t, up).normalize().clone();
      const pos = p.clone().addScaledVector(side, -(o.side ?? 9)).add(new THREE.Vector3(0, o.height ?? 2.2, 0)).addScaledVector(t, -(o.back ?? 5));
      const look = p.clone().addScaledVector(t, o.ahead ?? 4).add(new THREE.Vector3(0, o.lookUp ?? 0.8, 0));
      return { pos: pos.toArray(), look: look.toArray() };
    },
    /** @param {number} u Point on the spine. @returns {THREE.Vector3} Position. */
    at(u) { return spine.getPointAt(u); },
  };
}
