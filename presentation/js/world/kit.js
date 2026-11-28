/**
 * Building blocks for every scene: porcelain cities, filament roads, glowing pair strands with
 * light flowing along them, seats, paper planes, rings and dust. Each block exposes uniforms that
 * GSAP tweens, so a scene is a timeline of state changes rather than a pile of per-frame code.
 */
import * as THREE from 'three/webgpu';
import { uniform, uv, sin, pow, float, step, vec3, mix, smoothstep, attribute, positionLocal, Fn } from 'three/tsl';
import { glowMRT, PALETTE, uTime } from './stage.js';

const SPHERE = new THREE.SphereGeometry(1, 48, 32);
const SMALL = new THREE.SphereGeometry(1, 20, 14);

/**
 * A glowing strand material: light pulses travel along the tube (uv.x), and `progress` reveals it.
 * @param {number} hex Color.
 * @param {{glow?: number, flow?: number, density?: number, additive?: boolean, base?: number}} [o] Options.
 * @returns {{material: THREE.Material, u: object}} Material and its uniforms.
 */
export function strandMaterial(hex, o = {}) {
  const u = {
    progress: uniform(1),
    alpha: uniform(1),
    glow: uniform(o.glow ?? 1),
    color: uniform(new THREE.Color(hex)),
    flow: uniform(o.flow ?? 0.25),
    density: uniform(o.density ?? 5),
    base: uniform(o.base ?? 0.8),
    head: uniform(0),
  };
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  if (o.additive !== false) m.blending = THREE.AdditiveBlending;
  const x = uv().x;
  const wave = sin(x.mul(u.density).sub(uTime.mul(u.flow).mul(6.2832))).mul(0.5).add(0.5);
  const pulse = pow(wave, float(10)).mul(1.2);
  const shown = step(x, u.progress);
  // A bright head rides the reveal edge while a strand is drawing itself.
  const headGlow = smoothstep(u.progress.sub(0.06), u.progress, x).mul(u.head).mul(2.5);
  m.colorNode = u.color.mul(u.base.add(pulse).add(headGlow));
  m.opacityNode = shown.mul(u.alpha);
  glowMRT(m, u.glow.mul(u.alpha).mul(shown));
  return { material: m, u };
}

/**
 * Matte porcelain with an emissive pulse used when something happens at a city.
 * @param {number} [hex] Base color.
 * @returns {{material: THREE.Material, u: object}} Material and uniforms (emit, emitColor, alpha).
 */
export function porcelainMaterial(hex = PALETTE.porcelain) {
  const u = { emit: uniform(0), emitColor: uniform(new THREE.Color(PALETTE.gold)), alpha: uniform(1) };
  const m = new THREE.MeshStandardNodeMaterial({ color: hex, roughness: 0.42, metalness: 0.0, transparent: true });
  m.emissiveNode = u.emitColor.mul(u.emit);
  m.opacityNode = u.alpha;
  glowMRT(m, u.emit.mul(0.8));
  return { material: m, u };
}

/**
 * A city: a porcelain sphere with a soft dark footprint.
 * @param {THREE.Vector3} pos Position.
 * @param {number} [r] Radius.
 * @returns {{group: THREE.Group, mesh: THREE.Mesh, u: object}} City handle.
 */
export function makeCity(pos, r = 0.55) {
  const { material, u } = porcelainMaterial();
  const mesh = new THREE.Mesh(SPHERE, material);
  mesh.scale.setScalar(r);
  const group = new THREE.Group();
  group.position.copy(pos);
  group.add(mesh);
  return { group, mesh, u };
}

/**
 * A straight road between two points, as a thin filament that can draw itself.
 * @param {THREE.Vector3} a Start.
 * @param {THREE.Vector3} b End.
 * @param {{radius?: number, color?: number, glow?: number}} [o] Options.
 * @returns {{mesh: THREE.Mesh, u: object}} Road handle.
 */
export function makeRoad(a, b, o = {}) {
  const curve = new THREE.LineCurve3(a, b);
  const geo = new THREE.TubeGeometry(curve, 8, o.radius ?? 0.035, 8, false);
  const { material, u } = strandMaterial(o.color ?? PALETTE.filament, { glow: o.glow ?? 0, base: 1, flow: 0, density: 0, additive: false });
  return { mesh: new THREE.Mesh(geo, material), u };
}

/**
 * An arc of light through a list of points, lifted so it reads as a pair hovering over roads.
 * @param {THREE.Vector3[]} pts Points the arc passes over (city positions).
 * @param {number} hex Color.
 * @param {{lift?: number, radius?: number, glow?: number, flow?: number, segments?: number}} [o] Options.
 * @returns {{mesh: THREE.Mesh, u: object, curve: THREE.Curve}} Arc handle.
 */
export function makeArc(pts, hex, o = {}) {
  const lift = o.lift ?? 0.9;
  const ctrl = [];
  pts.forEach((p, i) => {
    if (i > 0) {
      const m = p.clone().lerp(pts[i - 1], 0.5);
      m.y += lift;
      ctrl.push(m);
    }
    ctrl.push(p.clone().add(new THREE.Vector3(0, i === 0 || i === pts.length - 1 ? 0.25 : lift * 0.55, 0)));
  });
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const geo = new THREE.TubeGeometry(curve, o.segments ?? Math.max(40, pts.length * 32), o.radius ?? 0.06, 10, false);
  const { material, u } = strandMaterial(hex, { glow: o.glow ?? 1, flow: o.flow ?? 0.3, density: 3 * pts.length });
  return { mesh: new THREE.Mesh(geo, material), u, curve };
}

/**
 * Many small beads in one draw call; each bead can be moved, scaled and recolored.
 * @param {number} count Capacity.
 * @param {{radius?: number, glow?: number, color?: number}} [o] Options.
 * @returns {object} Beads handle with set(i, pos, scale, color?) and hideAll().
 */
export function makeBeads(count, o = {}) {
  const m = new THREE.MeshBasicNodeMaterial({ color: 0xffffff });
  const glow = uniform(o.glow ?? 1);
  glowMRT(m, glow);
  const mesh = new THREE.InstancedMesh(SMALL, m, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const tmp = new THREE.Object3D();
  const c = new THREE.Color(o.color ?? PALETTE.gold);
  for (let i = 0; i < count; i++) {
    tmp.scale.setScalar(0);
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
    mesh.setColorAt(i, c);
  }
  mesh.frustumCulled = false;
  const r = o.radius ?? 0.12;
  return {
    mesh, glow,
    /**
     * Place one bead.
     * @param {number} i Index.
     * @param {THREE.Vector3} pos Position.
     * @param {number} s Scale (0 hides).
     * @param {number} [hex] Color.
     */
    set(i, pos, s, hex) {
      tmp.position.copy(pos);
      tmp.scale.setScalar(s * r);
      tmp.updateMatrix();
      mesh.setMatrixAt(i, tmp.matrix);
      if (hex !== undefined) { c.set(hex); mesh.setColorAt(i, c); mesh.instanceColor.needsUpdate = true; }
      mesh.instanceMatrix.needsUpdate = true;
    },
    hideAll() {
      for (let i = 0; i < count; i++) { tmp.scale.setScalar(0); tmp.updateMatrix(); mesh.setMatrixAt(i, tmp.matrix); }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** @returns {THREE.BufferGeometry} A folded paper plane, nose along +x. */
function planeGeometry() {
  const v = [
    0.42, 0, 0, -0.3, 0.02, 0.22, -0.22, 0, 0,
    0.42, 0, 0, -0.22, 0, 0, -0.3, 0.02, -0.22,
    0.42, 0, 0, -0.22, 0, 0, -0.3, -0.09, 0,
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
const PLANE_GEO = planeGeometry();

/**
 * A pool of paper planes sharing one material.
 * @param {number} count Pool size.
 * @returns {{group: THREE.Group, take: ()=>THREE.Mesh|null, give: (m:THREE.Mesh)=>void}} Pool.
 */
export function makePlanePool(count) {
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xf6f1e8, roughness: 0.55, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const free = [];
  for (let i = 0; i < count; i++) {
    const p = new THREE.Mesh(PLANE_GEO, mat);
    p.visible = false;
    group.add(p);
    free.push(p);
  }
  return {
    group,
    take() { const p = free.pop() || null; if (p) { p.visible = true; p.scale.setScalar(1.1); } return p; },
    give(p) { p.visible = false; free.push(p); },
  };
}

/**
 * A flat ring that expands and fades: marks an event at a point.
 * @param {number} hex Color.
 * @returns {{mesh: THREE.Mesh, u: object}} Ring handle (u.alpha, mesh.scale).
 */
export function makeRing(hex) {
  const geo = new THREE.RingGeometry(0.92, 1, 64);
  const { material, u } = strandMaterial(hex, { glow: 1.2, flow: 0, density: 0, base: 1 });
  const mesh = new THREE.Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  u.alpha.value = 0;
  return { mesh, u };
}

/**
 * A cloud of glowing points whose positions are driven from JS (dust, sparks, photon trails).
 * @param {number} count Number of points.
 * @param {number} hex Color.
 * @param {{size?: number, glow?: number}} [o] Options.
 * @returns {{points: THREE.Points, pos: Float32Array, alpha: Float32Array, commit: ()=>void, u: object}} Cloud.
 */
export function makeDust(count, hex, o = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const alpha = new Float32Array(count);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  const u = { color: uniform(new THREE.Color(hex)), size: uniform(o.size ?? 3), glow: uniform(o.glow ?? 1) };
  const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
  const a = attribute('aAlpha', 'float');
  m.colorNode = u.color;
  m.opacityNode = a;
  m.sizeNode = u.size;
  glowMRT(m, u.glow.mul(a));
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  return {
    points, pos, alpha, u,
    commit() { geo.attributes.position.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true; },
  };
}

/**
 * Dispose a mesh's geometry and material.
 * @param {THREE.Object3D} obj Object to free.
 */
export function disposeDeep(obj) {
  obj.traverse((o) => {
    if (o.geometry && o.geometry !== SPHERE && o.geometry !== SMALL && o.geometry !== PLANE_GEO) o.geometry.dispose();
    if (o.material && o.material.dispose && !o.userData.sharedMaterial) o.material.dispose();
  });
}

export { THREE, PALETTE, mix, vec3, positionLocal, Fn };
